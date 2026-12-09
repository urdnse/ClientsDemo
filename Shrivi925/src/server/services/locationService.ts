/**
 * SHRIVI Location & Postal Intelligence Service
 *
 * Server-side India Post PIN code lookup and OpenStreetMap Nominatim reverse geocoding.
 * Privacy & Security:
 * - Zero paid API keys exposed to browser clients.
 * - Never persists or logs raw GPS coordinates.
 * - Treats PIN/GPS responses strictly as editable suggestions; checkout & address routes
 *   still enforce `validateShippingAddress` server-side before persistence.
 */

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
}

export class LocationServiceError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = "LocationServiceError";
    this.code = code;
    this.status = status;
  }
}

const INDIAN_PINCODE_RE = /^[1-9][0-9]{5}$/;
const PIN_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const REV_CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_SIZE = 500;

const pincodeCache = new Map<string, { expiresAt: number; data: PincodeLookupResult }>();
const reverseCache = new Map<string, { expiresAt: number; data: ReverseGeocodeSuggestion }>();
const ipWindowBuckets = new Map<string, { count: number; resetAt: number }>();

export function clearLocationCachesForTests(): void {
  pincodeCache.clear();
  reverseCache.clear();
  ipWindowBuckets.clear();
}

/**
 * Lightweight in-memory per-IP rate guard for read-only location lookup helpers
 * (never blocks checkout if DB is busy and never writes coordinates to DB).
 */
export function checkLocationLookupRateLimit(
  ip: string,
  bucket: "pincode" | "reverse",
  limit = 45,
  windowMs = 60_000
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  if (ipWindowBuckets.size > 2000) {
    for (const [k, v] of ipWindowBuckets.entries()) {
      if (v.resetAt <= now) ipWindowBuckets.delete(k);
    }
  }

  const key = `${bucket}:${ip}`;
  const current = ipWindowBuckets.get(key);
  if (!current || current.resetAt <= now) {
    ipWindowBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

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
    const contextPart = block && block.toLowerCase() !== name.toLowerCase()
      ? block
      : district;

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

export async function reverseGeocodeCoordinates(
  rawLatitude: unknown,
  rawLongitude: unknown,
  options: { fetchFn?: typeof fetch } = {}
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

  // Round cache key (~110m cell) in memory only; never persist raw coordinates
  const cellKey = `${latitude.toFixed(3)},${longitude.toFixed(3)}`;
  const now = Date.now();
  const cached = reverseCache.get(cellKey);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const fetchImpl = options.fetchFn || fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);

  const nominatimUrl = new URL("https://nominatim.openstreetmap.org/reverse");
  nominatimUrl.searchParams.set("format", "jsonv2");
  nominatimUrl.searchParams.set("lat", latitude.toFixed(6));
  nominatimUrl.searchParams.set("lon", longitude.toFixed(6));
  nominatimUrl.searchParams.set("addressdetails", "1");
  nominatimUrl.searchParams.set("zoom", "18");

  let response: Response;
  try {
    response = await fetchImpl(nominatimUrl.toString(), {
      method: "GET",
      headers: {
        accept: "application/json",
        "accept-language": "en-IN,en;q=0.9",
        "user-agent": "SHRIVI-Jewellery-Storefront/1.0 (+https://shrivi.bringx.bond)",
      },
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

  if (!response.ok) {
    throw new LocationServiceError(
      "GEOCODING_UNAVAILABLE",
      "Unable to resolve address from location right now. Please enter your address manually.",
      503
    );
  }

  const payload = (await response.json().catch(() => null)) as {
    error?: string;
    address?: Record<string, string | undefined>;
  } | null;

  if (!payload || payload.error || !payload.address || typeof payload.address !== "object") {
    throw new LocationServiceError(
      "LOCATION_NOT_FOUND",
      "Could not detect a street address at this location. Please enter your PIN code or address manually.",
      404
    );
  }

  const addr = payload.address;
  const locality =
    addr.suburb ||
    addr.neighbourhood ||
    addr.residential ||
    addr.quarter ||
    addr.city_district ||
    addr.village ||
    addr.town ||
    "";
  const district = (addr.state_district || addr.county || "").replace(/\s+District$/i, "").trim();
  const city = addr.city || addr.town || addr.municipality || district || addr.village || "";
  const state = addr.state || addr.region || "";
  const rawPostcode = (addr.postcode || "").replace(/\D/g, "");
  const pincode = INDIAN_PINCODE_RE.test(rawPostcode) ? rawPostcode : "";
  const country = addr.country || "India";

  const streetParts = [
    addr.house_number,
    addr.building || addr.amenity,
    addr.road || addr.pedestrian || addr.footway,
    locality && locality !== city ? locality : "",
  ]
    .map((s) => (typeof s === "string" ? s.trim() : ""))
    .filter(Boolean);

  // Deduplicate adjacent equal street tokens
  const dedupedStreetParts: string[] = [];
  for (const part of streetParts) {
    if (!dedupedStreetParts.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
      dedupedStreetParts.push(part);
    }
  }

  const streetSuggestion = dedupedStreetParts.join(", ").slice(0, 220);
  const formattedSummary = [locality || streetSuggestion, city, state, pincode]
    .filter(Boolean)
    .join(", ");

  const suggestion: ReverseGeocodeSuggestion = {
    streetSuggestion,
    locality,
    city,
    district,
    state,
    pincode,
    country,
    formattedSummary,
  };

  if (reverseCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = reverseCache.keys().next().value;
    if (oldestKey) reverseCache.delete(oldestKey);
  }
  reverseCache.set(cellKey, { expiresAt: now + REV_CACHE_TTL_MS, data: suggestion });

  return suggestion;
}
