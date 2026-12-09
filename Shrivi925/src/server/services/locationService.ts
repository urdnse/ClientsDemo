/**
 * SHRIVI Location & Postal Intelligence Service
 *
 * Server-side India Post PIN code lookup and configurable reverse geocoding
 * (OpenStreetMap Nominatim by default, or LocationIQ / Geoapify / Google server-side).
 *
 * Nominatim Usage Policy Compliance & Security:
 * - Enforces an application-wide <= 1 req/sec shared gate backed by PostgreSQL
 *   (`RateLimitBucket`) across all Vercel serverless instances when using Nominatim.
 * - Fails closed if shared Nominatim coordination is unavailable (never fires
 *   unthrottled bursts to public OSM servers).
 * - Deduplicates concurrent identical lookups, caches coarse street/locality data
 *   under non-reversible SHA-256 tile keys, and never persists or logs GPS coordinates.
 * - Never includes building/house numbers in cross-customer shared cache so one
 *   customer's personal address detail cannot leak to another.
 * - Returns dynamic provider attribution (e.g. "© OpenStreetMap contributors").
 * - Treats all lookup outputs strictly as editable suggestions; checkout & address routes
 *   still enforce `validateShippingAddress` server-side before persistence.
 */

import crypto from "crypto";
import { prisma } from "../db/prisma";
import { buildScopedRateLimitKey, PersistentRateLimiter } from "../security/rateLimiter";

export type GeocoderProvider = "nominatim" | "locationiq" | "geoapify" | "google";

export interface GeocoderAttribution {
  provider: GeocoderProvider;
  label: string;
  url?: string;
}

export interface PincodePostOfficeSuggestion {
  name: string;
  branchType: string;
  deliveryStatus: string;
  circle: string;
  district: string;
  division: string;
  region: string;
  block: string;
  state: string;
  localityLabel: string;
}

export interface PincodeLookupResult {
  pincode: string;
  city: string;
  district: string;
  state: string;
  country: string;
  postOffices: PincodePostOfficeSuggestion[];
}

export interface ReverseGeocodeSuggestion {
  streetSuggestion: string;
  locality: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  country: string;
  formattedSummary: string;
  attribution: GeocoderAttribution;
}

export class LocationServiceError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly retryAfterSeconds?: number;

  constructor(code: string, message: string, status = 400, retryAfterSeconds?: number) {
    super(message);
    this.name = "LocationServiceError";
    this.code = code;
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export interface SharedSlotResult {
  allowed: boolean;
  waitMs: number;
  retryAfterSeconds: number;
  unavailable?: boolean;
}

export interface SharedNominatimCoordinator {
  acquireSlot(minSpacingMs?: number, maxQueueWaitMs?: number): Promise<SharedSlotResult>;
  pushBackCooldown(cooldownMs: number): Promise<void>;
}

const INDIAN_PINCODE_RE = /^[1-9][0-9]{5}$/;
const PIN_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const REV_CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_SIZE = 500;
const NOMINATIM_MIN_INTERVAL_MS = 1200;
const NOMINATIM_MAX_QUEUE_WAIT_MS = 3800;
const NOMINATIM_DB_TIMEOUT_MS = 4500;
const NOMINATIM_GLOBAL_SLOT_KEY = "geocoder:nominatim:global-slot";
const REQUEST_TIMEOUT_MS = 6000;

const pincodeCache = new Map<string, { expiresAt: number; data: PincodeLookupResult }>();
const reverseCache = new Map<string, { expiresAt: number; data: ReverseGeocodeSuggestion }>();
const inFlightReverseLookups = new Map<string, Promise<ReverseGeocodeSuggestion>>();
const inMemoryPincodeBuckets = new Map<string, { count: number; resetAt: number }>();

const locationIpRateLimiter = new PersistentRateLimiter();

export function clearLocationCachesForTests(): void {
  pincodeCache.clear();
  reverseCache.clear();
  inFlightReverseLookups.clear();
  inMemoryPincodeBuckets.clear();
}

function defaultSleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Quantizes coordinates to 4 decimal places (~11m street-level tile) using exact
 * integer arithmetic and hashes into an irreversible SHA-256 key so raw coordinates
 * never sit even in in-memory cache maps.
 */
function buildReverseGeocodeCacheKey(
  provider: GeocoderProvider,
  latitude: number,
  longitude: number
): string {
  const latTile = Math.round(latitude * 10_000);
  const lonTile = Math.round(longitude * 10_000);
  return crypto
    .createHash("sha256")
    .update(`shrivi-geo-v2:${provider}:${latTile}:${lonTile}`)
    .digest("hex")
    .slice(0, 32);
}

/**
 * Shared PostgreSQL IP rate limiter via `RateLimitBucket`.
 * - For `reverse` (protects external geocoding quota): fails closed (503) if DB is unavailable.
 * - For `pincode` (read-only India Post lookup): falls back cleanly to local memory window
 *   only when DB connectivity is absent in local/test harnesses.
 */
export async function checkLocationIpRateLimit(
  ip: string,
  bucket: "pincode" | "reverse",
  limit = 45,
  windowMs = 60_000
): Promise<{ allowed: boolean; retryAfterSeconds: number; unavailable?: boolean }> {
  const safeIp = ip && ip.trim() ? ip.trim() : "unknown";
  const key = buildScopedRateLimitKey(`loc_${bucket}`, ["ip", safeIp]);
  const dbCheck = await locationIpRateLimiter.check(key, limit, windowMs);

  if (!dbCheck.unavailable) {
    return {
      allowed: dbCheck.allowed,
      retryAfterSeconds: dbCheck.retryAfterSeconds,
    };
  }

  if (bucket === "reverse") {
    return {
      allowed: false,
      retryAfterSeconds: dbCheck.retryAfterSeconds,
      unavailable: true,
    };
  }

  // PIN lookup local graceful fallback only if DB unavailable
  const now = Date.now();
  if (inMemoryPincodeBuckets.size > 1000) {
    for (const [k, v] of inMemoryPincodeBuckets.entries()) {
      if (v.resetAt <= now) inMemoryPincodeBuckets.delete(k);
    }
  }
  const existing = inMemoryPincodeBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    inMemoryPincodeBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (existing.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Atomic PostgreSQL slot reservation (`RateLimitBucket`) that serializes public
 * Nominatim calls across all Vercel serverless instances at >= 1100ms intervals.
 */
export const postgresNominatimCoordinator: SharedNominatimCoordinator = {
  async acquireSlot(
    minSpacingMs = NOMINATIM_MIN_INTERVAL_MS,
    maxQueueWaitMs = NOMINATIM_MAX_QUEUE_WAIT_MS
  ): Promise<SharedSlotResult> {
    const safeSpacing = Math.max(NOMINATIM_MIN_INTERVAL_MS, Math.floor(minSpacingMs));
    const safeMaxWait = Math.max(0, Math.floor(maxQueueWaitMs));

    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    try {
      const dbPromise = prisma.$queryRaw<
        Array<{ slotEpoch: number | string; nowEpoch: number | string }>
      >`
        INSERT INTO "RateLimitBucket" ("key", "count", "resetAt", "updatedAt")
        VALUES (
          ${NOMINATIM_GLOBAL_SLOT_KEY},
          1,
          (clock_timestamp() AT TIME ZONE 'UTC'),
          (clock_timestamp() AT TIME ZONE 'UTC')
        )
        ON CONFLICT ("key") DO UPDATE
        SET
          "count" = "RateLimitBucket"."count" + 1,
          "resetAt" = CASE
            WHEN "RateLimitBucket"."resetAt" + (${safeSpacing} * INTERVAL '1 millisecond') <= (clock_timestamp() AT TIME ZONE 'UTC')
              THEN (clock_timestamp() AT TIME ZONE 'UTC')
            ELSE "RateLimitBucket"."resetAt" + (${safeSpacing} * INTERVAL '1 millisecond')
          END,
          "updatedAt" = (clock_timestamp() AT TIME ZONE 'UTC')
        WHERE
          "RateLimitBucket"."resetAt" + (${safeSpacing} * INTERVAL '1 millisecond')
            <= (clock_timestamp() AT TIME ZONE 'UTC') + (${safeMaxWait} * INTERVAL '1 millisecond')
        RETURNING
          EXTRACT(EPOCH FROM "resetAt") AS "slotEpoch",
          EXTRACT(EPOCH FROM (clock_timestamp() AT TIME ZONE 'UTC')) AS "nowEpoch"
      `;

      const rows = await Promise.race([
        dbPromise,
        new Promise<never>((_resolve, reject) => {
          timeoutHandle = setTimeout(() => {
            reject(new Error("Nominatim slot query timeout"));
          }, NOMINATIM_DB_TIMEOUT_MS);
          timeoutHandle.unref?.();
        }),
      ]);

      if (!rows || rows.length === 0) {
        // Queue saturated or upstream 429 cooldown active
        const peekRows = await prisma.$queryRaw<
          Array<{ resetAtEpoch: number | string; nowEpoch: number | string }>
        >`
          SELECT
            EXTRACT(EPOCH FROM "resetAt") AS "resetAtEpoch",
            EXTRACT(EPOCH FROM (clock_timestamp() AT TIME ZONE 'UTC')) AS "nowEpoch"
          FROM "RateLimitBucket"
          WHERE "key" = ${NOMINATIM_GLOBAL_SLOT_KEY}
          LIMIT 1
        `.catch(() => []);

        const peek = peekRows?.[0];
        const remainingSec = peek
          ? Math.max(2, Math.ceil(Number(peek.resetAtEpoch) - Number(peek.nowEpoch) + 2))
          : 4;
        return {
          allowed: false,
          waitMs: 0,
          retryAfterSeconds: Math.min(60, remainingSec),
        };
      }

      const row = rows[0];
      const waitMs = Math.max(0, Math.ceil((Number(row.slotEpoch) - Number(row.nowEpoch)) * 1000));
      return {
        allowed: true,
        waitMs,
        retryAfterSeconds: 0,
      };
    } catch {
      return {
        allowed: false,
        waitMs: 0,
        retryAfterSeconds: 5,
        unavailable: true,
      };
    } finally {
      if (timeoutHandle) clearTimeout(timeoutHandle);
    }
  },

  async pushBackCooldown(cooldownMs: number): Promise<void> {
    const safeCooldownMs = Math.max(
      NOMINATIM_MIN_INTERVAL_MS,
      Math.min(60_000, Math.floor(cooldownMs))
    );
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        prisma.$queryRaw`
          INSERT INTO "RateLimitBucket" ("key", "count", "resetAt", "updatedAt")
          VALUES (
            ${NOMINATIM_GLOBAL_SLOT_KEY},
            1,
            (clock_timestamp() AT TIME ZONE 'UTC') + (${safeCooldownMs} * INTERVAL '1 millisecond'),
            (clock_timestamp() AT TIME ZONE 'UTC')
          )
          ON CONFLICT ("key") DO UPDATE
          SET
            "resetAt" = GREATEST(
              "RateLimitBucket"."resetAt",
              (clock_timestamp() AT TIME ZONE 'UTC') + (${safeCooldownMs} * INTERVAL '1 millisecond')
            ),
            "updatedAt" = (clock_timestamp() AT TIME ZONE 'UTC')
        `,
        new Promise<never>((_resolve, reject) => {
          timeoutHandle = setTimeout(() => reject(new Error("Cooldown update timeout")), 2500);
          timeoutHandle.unref?.();
        }),
      ]);
    } catch {
      // Best-effort shared backoff; subsequent calls fail closed if DB remains down
    } finally {
      if (timeoutHandle) clearTimeout(timeoutHandle);
    }
  },
};

function cleanPostalValue(raw?: string | null): string {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toUpperCase() === "NA" || trimmed === "-") return "";
  return trimmed;
}

function pickCityFromPostOffice(po: {
  Block?: string;
  Division?: string;
  Region?: string;
  District?: string;
}): string {
  const block = cleanPostalValue(po.Block);
  const division = cleanPostalValue(po.Division);
  const district = cleanPostalValue(po.District);
  if (block && block.toLowerCase() !== "n/a") return block;
  if (district) return district;
  if (division) return division;
  return cleanPostalValue(po.Region);
}

export async function lookupIndianPincode(
  rawPincode: string,
  options: { fetchFn?: typeof fetch } = {}
): Promise<PincodeLookupResult> {
  const pincode = typeof rawPincode === "string" ? rawPincode.trim() : "";
  if (!INDIAN_PINCODE_RE.test(pincode)) {
    throw new LocationServiceError(
      "INVALID_PINCODE",
      "Please enter a valid 6-digit Indian PIN code (e.g. 400001).",
      400
    );
  }

  const now = Date.now();
  const cached = pincodeCache.get(pincode);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const fetchImpl = options.fetchFn || fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);

  let response: Response;
  try {
    response = await fetchImpl(
      `https://api.postalpincode.in/pincode/${encodeURIComponent(pincode)}`,
      {
        method: "GET",
        headers: { accept: "application/json" },
        signal: controller.signal,
        cache: "no-store",
      }
    );
  } catch {
    throw new LocationServiceError(
      "PINCODE_SERVICE_UNAVAILABLE",
      "Postal PIN lookup service is temporarily unavailable. Please enter your city and state manually.",
      503
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new LocationServiceError(
      "PINCODE_SERVICE_UNAVAILABLE",
      "Unable to reach postal PIN lookup right now. Please enter your city and state manually.",
      503
    );
  }

  const payload = (await response.json().catch(() => null)) as
    | Array<{
        Status?: string;
        Message?: string;
        PostOffice?: Array<{
          Name?: string;
          BranchType?: string;
          DeliveryStatus?: string;
          Circle?: string;
          District?: string;
          Division?: string;
          Region?: string;
          Block?: string;
          State?: string;
          Country?: string;
        }> | null;
      }>
    | null;

  const entry = Array.isArray(payload) ? payload[0] : null;
  const officesRaw = Array.isArray(entry?.PostOffice) ? entry.PostOffice : [];

  if (!entry || entry.Status !== "Success" || officesRaw.length === 0) {
    throw new LocationServiceError(
      "PINCODE_NOT_FOUND",
      `No postal locality found for PIN code ${pincode}. Please verify the PIN or enter your city and state manually.`,
      404
    );
  }

  const postOffices: PincodePostOfficeSuggestion[] = officesRaw.map((po) => {
    const name = cleanPostalValue(po.Name) || "Local Area";
    const block = cleanPostalValue(po.Block);
    const district = cleanPostalValue(po.District);
    const division = cleanPostalValue(po.Division);
    const state = cleanPostalValue(po.State);
    const contextPart =
      block && block.toLowerCase() !== name.toLowerCase() ? block : district;

    return {
      name,
      branchType: cleanPostalValue(po.BranchType),
      deliveryStatus: cleanPostalValue(po.DeliveryStatus),
      circle: cleanPostalValue(po.Circle),
      district,
      division,
      region: cleanPostalValue(po.Region),
      block,
      state,
      localityLabel: contextPart ? `${name} (${contextPart})` : name,
    };
  });

  const primary = officesRaw[0];
  const district = cleanPostalValue(primary.District);
  const state = cleanPostalValue(primary.State);
  const city = district || pickCityFromPostOffice(primary);
  const country = cleanPostalValue(primary.Country) || "India";

  const result: PincodeLookupResult = {
    pincode,
    city,
    district,
    state,
    country,
    postOffices,
  };

  if (pincodeCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = pincodeCache.keys().next().value;
    if (oldestKey) pincodeCache.delete(oldestKey);
  }
  pincodeCache.set(pincode, { expiresAt: now + PIN_CACHE_TTL_MS, data: result });

  return result;
}

export function resolveConfiguredGeocoder(override?: {
  provider?: GeocoderProvider;
  apiKey?: string;
}): { provider: GeocoderProvider; apiKey: string } {
  const rawProvider = (
    override?.provider ||
    process.env.GEOCODER_PROVIDER ||
    "nominatim"
  )
    .trim()
    .toLowerCase();

  const provider: GeocoderProvider =
    rawProvider === "locationiq" ||
    rawProvider === "geoapify" ||
    rawProvider === "google" ||
    rawProvider === "nominatim"
      ? rawProvider
      : "nominatim";

  const apiKey = (override?.apiKey ?? process.env.GEOCODER_API_KEY ?? "").trim();
  return { provider, apiKey };
}

function getProviderAttribution(provider: GeocoderProvider): GeocoderAttribution {
  switch (provider) {
    case "nominatim":
      return {
        provider: "nominatim",
        label: "Address data © OpenStreetMap contributors",
        url: "https://www.openstreetmap.org/copyright",
      };
    case "locationiq":
      return {
        provider: "locationiq",
        label: "Geocoding by LocationIQ · © OpenStreetMap contributors",
        url: "https://www.openstreetmap.org/copyright",
      };
    case "geoapify":
      return {
        provider: "geoapify",
        label: "Powered by Geoapify · © OpenStreetMap contributors",
        url: "https://www.openstreetmap.org/copyright",
      };
    case "google":
      return {
        provider: "google",
        label: "Address lookup powered by Google Maps",
      };
  }
}

function parseRetryAfterSeconds(headerValue: string | null): number {
  if (!headerValue) return 5;
  const trimmed = headerValue.trim();
  if (/^\d+$/.test(trimmed)) {
    const parsed = Number.parseInt(trimmed, 10);
    return Math.max(1, Math.min(60, parsed));
  }
  const timestampMs = Date.parse(trimmed);
  if (Number.isFinite(timestampMs)) {
    const diffSec = Math.ceil((timestampMs - Date.now()) / 1000);
    return Math.max(1, Math.min(60, diffSec));
  }
  return 5;
}

function buildPublicStreetSuggestion(parts: {
  road?: string;
  locality?: string;
  city?: string;
}): string {
  // Intentionally omit house_number / building / amenity so shared tile caches
  // never leak another customer's exact dwelling details.
  const rawParts = [
    parts.road || "",
    parts.locality && parts.locality !== parts.city ? parts.locality : "",
  ]
    .map((s) => s.trim().slice(0, 120))
    .filter(Boolean);

  const deduped: string[] = [];
  for (const part of rawParts) {
    if (!deduped.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
      deduped.push(part);
    }
  }
  return deduped.join(", ").slice(0, 220);
}

function normalizeNominatimCompatibleAddress(
  addr: Record<string, string | undefined>,
  provider: GeocoderProvider
): ReverseGeocodeSuggestion {
  const locality = (
    addr.suburb ||
    addr.neighbourhood ||
    addr.residential ||
    addr.quarter ||
    addr.city_district ||
    addr.village ||
    addr.town ||
    ""
  )
    .trim()
    .slice(0, 120);
  const district = (addr.state_district || addr.county || "")
    .replace(/\s+District$/i, "")
    .trim()
    .slice(0, 120);
  const city = (
    addr.city ||
    addr.town ||
    addr.municipality ||
    district ||
    addr.village ||
    ""
  )
    .trim()
    .slice(0, 120);
  const state = (addr.state || addr.region || "").trim().slice(0, 120);
  const rawPostcode = (addr.postcode || "").replace(/\D/g, "");
  const pincode = INDIAN_PINCODE_RE.test(rawPostcode) ? rawPostcode : "";
  const country = (addr.country || "India").trim().slice(0, 80);

  const road = addr.road || addr.pedestrian || addr.footway || addr.street || "";
  const streetSuggestion = buildPublicStreetSuggestion({ road, locality, city });
  const formattedSummary = [locality || streetSuggestion, city, state, pincode]
    .filter(Boolean)
    .join(", ");

  return {
    streetSuggestion,
    locality,
    city,
    district,
    state,
    pincode,
    country,
    formattedSummary,
    attribution: getProviderAttribution(provider),
  };
}

function normalizeGoogleGeocodeResult(
  components: Array<{ long_name?: string; types?: string[] }>
): ReverseGeocodeSuggestion {
  const byType = (type: string) =>
    (components.find((c) => Array.isArray(c.types) && c.types.includes(type))?.long_name || "")
      .trim()
      .slice(0, 120);

  const road = byType("route");
  const locality =
    byType("sublocality_level_1") || byType("sublocality") || byType("neighborhood");
  const city = byType("locality") || byType("administrative_area_level_3") || byType("administrative_area_level_2");
  const district = byType("administrative_area_level_2").replace(/\s+District$/i, "").trim();
  const state = byType("administrative_area_level_1");
  const rawPostcode = byType("postal_code").replace(/\D/g, "");
  const pincode = INDIAN_PINCODE_RE.test(rawPostcode) ? rawPostcode : "";
  const country = byType("country") || "India";

  const streetSuggestion = buildPublicStreetSuggestion({ road, locality, city });
  const formattedSummary = [locality || streetSuggestion, city, state, pincode]
    .filter(Boolean)
    .join(", ");

  return {
    streetSuggestion,
    locality,
    city,
    district,
    state,
    pincode,
    country,
    formattedSummary,
    attribution: getProviderAttribution("google"),
  };
}

async function fetchFromConfiguredProvider(params: {
  provider: GeocoderProvider;
  apiKey: string;
  latitude: number;
  longitude: number;
  fetchImpl: typeof fetch;
  coordinator: SharedNominatimCoordinator;
  sleepFn: (ms: number) => Promise<void>;
  timeoutMs: number;
}): Promise<ReverseGeocodeSuggestion> {
  const { provider, apiKey, latitude, longitude, fetchImpl, coordinator, sleepFn, timeoutMs } =
    params;

  if (provider !== "nominatim" && !apiKey) {
    throw new LocationServiceError(
      "GEOCODING_UNAVAILABLE",
      "Location address service is unavailable right now. Please enter your PIN code or address manually.",
      503
    );
  }

  let requestUrl: string;
  const headers: Record<string, string> = {
    accept: "application/json",
    "accept-language": "en-IN,en;q=0.9",
  };

  if (provider === "nominatim") {
    const base = (
      process.env.NOMINATIM_BASE_URL || "https://nominatim.openstreetmap.org/reverse"
    ).trim();
    const u = new URL(base);
    u.searchParams.set("format", "jsonv2");
    u.searchParams.set("lat", latitude.toFixed(6));
    u.searchParams.set("lon", longitude.toFixed(6));
    u.searchParams.set("addressdetails", "1");
    u.searchParams.set("zoom", "18");
    requestUrl = u.toString();

    const contact = process.env.NOMINATIM_CONTACT_EMAIL?.trim();
    headers["user-agent"] = contact
      ? `SHRIVI-Jewellery-Storefront/1.0 (+https://shrivi.bringx.bond; ${contact})`
      : "SHRIVI-Jewellery-Storefront/1.0 (+https://shrivi.bringx.bond)";
    headers["referer"] = "https://shrivi.bringx.bond/";
  } else if (provider === "locationiq") {
    const u = new URL("https://us1.locationiq.com/v1/reverse");
    u.searchParams.set("key", apiKey);
    u.searchParams.set("lat", latitude.toFixed(6));
    u.searchParams.set("lon", longitude.toFixed(6));
    u.searchParams.set("format", "json");
    u.searchParams.set("addressdetails", "1");
    requestUrl = u.toString();
  } else if (provider === "geoapify") {
    const u = new URL("https://api.geoapify.com/v1/geocode/reverse");
    u.searchParams.set("lat", latitude.toFixed(6));
    u.searchParams.set("lon", longitude.toFixed(6));
    u.searchParams.set("format", "json");
    u.searchParams.set("apiKey", apiKey);
    requestUrl = u.toString();
  } else {
    const u = new URL("https://maps.googleapis.com/maps/api/geocode/json");
    u.searchParams.set("latlng", `${latitude.toFixed(6)},${longitude.toFixed(6)}`);
    u.searchParams.set("key", apiKey);
    requestUrl = u.toString();
  }

  const maxAttempts = provider === "nominatim" ? 2 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    if (provider === "nominatim") {
      const slot = await coordinator.acquireSlot(
        NOMINATIM_MIN_INTERVAL_MS,
        NOMINATIM_MAX_QUEUE_WAIT_MS
      );

      if (slot.unavailable) {
        // Fail closed for public Nominatim if shared Postgres lock is unreachable
        throw new LocationServiceError(
          "GEOCODING_UNAVAILABLE",
          "Location detection is temporarily busy. Please enter your 6-digit PIN code or address manually.",
          503
        );
      }

      if (!slot.allowed) {
        throw new LocationServiceError(
          "RATE_LIMITED",
          `Location detection is experiencing high demand. Please retry in ${slot.retryAfterSeconds} seconds or enter your PIN code manually.`,
          429,
          slot.retryAfterSeconds
        );
      }

      if (slot.waitMs > 0) {
        await sleepFn(slot.waitMs);
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      response = await fetchImpl(requestUrl, {
        method: "GET",
        headers,
        signal: controller.signal,
        cache: "no-store",
      });
    } catch {
      throw new LocationServiceError(
        "GEOCODING_UNAVAILABLE",
        "Location address service is temporarily unavailable. Please enter your PIN code or address manually.",
        503
      );
    } finally {
      clearTimeout(timer);
    }

    if (response.status === 429 || (provider === "nominatim" && response.status === 503)) {
      const retryAfterSec = parseRetryAfterSeconds(response.headers.get("retry-after"));
      if (provider === "nominatim") {
        await coordinator.pushBackCooldown(retryAfterSec * 1000);
      }

      if (provider === "nominatim" && attempt < maxAttempts && retryAfterSec <= 2) {
        continue;
      }

      throw new LocationServiceError(
        "RATE_LIMITED",
        `Location detection is temporarily busy. Please retry in ${retryAfterSec} seconds or enter your PIN code manually.`,
        429,
        retryAfterSec
      );
    }

    if (!response.ok) {
      throw new LocationServiceError(
        "GEOCODING_UNAVAILABLE",
        "Unable to resolve address from location right now. Please enter your address manually.",
        503
      );
    }

    const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!payload || typeof payload !== "object") {
      throw new LocationServiceError(
        "LOCATION_NOT_FOUND",
        "Could not detect a street address at this location. Please enter your PIN code or address manually.",
        404
      );
    }

    if (provider === "nominatim" || provider === "locationiq") {
      const addr = payload.address as Record<string, string | undefined> | undefined;
      if (payload.error || !addr || typeof addr !== "object") {
        throw new LocationServiceError(
          "LOCATION_NOT_FOUND",
          "Could not detect a street address at this location. Please enter your PIN code or address manually.",
          404
        );
      }
      return normalizeNominatimCompatibleAddress(addr, provider);
    }

    if (provider === "geoapify") {
      const results = Array.isArray(payload.results)
        ? (payload.results as Array<Record<string, string | undefined>>)
        : [];
      const first = results[0];
      if (!first) {
        throw new LocationServiceError(
          "LOCATION_NOT_FOUND",
          "Could not detect a street address at this location. Please enter your PIN code or address manually.",
          404
        );
      }
      return normalizeNominatimCompatibleAddress(
        {
          road: first.street,
          suburb: first.suburb || first.district || first.neighbourhood,
          city: first.city,
          state_district: first.county,
          state: first.state,
          postcode: first.postcode,
          country: first.country,
        },
        "geoapify"
      );
    }

    // Google Maps Geocoding response
    const results = Array.isArray(payload.results)
      ? (payload.results as Array<{
          address_components?: Array<{ long_name?: string; types?: string[] }>;
        }>)
      : [];
    const first = results[0];
    if (
      (payload.status !== "OK" && payload.status !== undefined) ||
      !first ||
      !Array.isArray(first.address_components)
    ) {
      throw new LocationServiceError(
        "LOCATION_NOT_FOUND",
        "Could not detect a street address at this location. Please enter your PIN code or address manually.",
        404
      );
    }
    return normalizeGoogleGeocodeResult(first.address_components);
  }

  throw new LocationServiceError(
    "RATE_LIMITED",
    "Location detection is temporarily busy. Please try again shortly or enter your PIN code manually.",
    429,
    5
  );
}

export interface ReverseGeocodeOptions {
  fetchFn?: typeof fetch;
  coordinator?: SharedNominatimCoordinator;
  sleepFn?: (ms: number) => Promise<void>;
  provider?: GeocoderProvider;
  apiKey?: string;
  timeoutMs?: number;
}

export async function reverseGeocodeCoordinates(
  rawLatitude: unknown,
  rawLongitude: unknown,
  options: ReverseGeocodeOptions = {}
): Promise<ReverseGeocodeSuggestion> {
  const latitude = typeof rawLatitude === "number" ? rawLatitude : Number(rawLatitude);
  const longitude = typeof rawLongitude === "number" ? rawLongitude : Number(rawLongitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180 ||
    (latitude === 0 && longitude === 0)
  ) {
    throw new LocationServiceError(
      "INVALID_COORDINATES",
      "Valid device latitude and longitude are required for location detection.",
      400
    );
  }

  const { provider, apiKey } = resolveConfiguredGeocoder({
    provider: options.provider,
    apiKey: options.apiKey,
  });

  const cellKey = buildReverseGeocodeCacheKey(provider, latitude, longitude);
  const now = Date.now();
  const cached = reverseCache.get(cellKey);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  // Deduplicate concurrent calls targeting the exact same hashed tile + provider
  const pending = inFlightReverseLookups.get(cellKey);
  if (pending) {
    return pending;
  }

  const requestPromise = (async () => {
    const suggestion = await fetchFromConfiguredProvider({
      provider,
      apiKey,
      latitude,
      longitude,
      fetchImpl: options.fetchFn || fetch,
      coordinator: options.coordinator || postgresNominatimCoordinator,
      sleepFn: options.sleepFn || defaultSleep,
      timeoutMs: options.timeoutMs ?? REQUEST_TIMEOUT_MS,
    });

    if (reverseCache.size >= MAX_CACHE_SIZE) {
      const oldestKey = reverseCache.keys().next().value;
      if (oldestKey) reverseCache.delete(oldestKey);
    }
    reverseCache.set(cellKey, {
      expiresAt: Date.now() + REV_CACHE_TTL_MS,
      data: suggestion,
    });

    return suggestion;
  })();

  inFlightReverseLookups.set(cellKey, requestPromise);
  try {
    return await requestPromise;
  } finally {
    if (inFlightReverseLookups.get(cellKey) === requestPromise) {
      inFlightReverseLookups.delete(cellKey);
    }
  }
}
