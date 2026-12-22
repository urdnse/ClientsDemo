import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import nextConfig from "../next.config";
import { prisma } from "../src/server/db/prisma";
import { validateShippingAddress } from "../src/lib/shipping-address";
import { cleanupExpiredRateLimitBuckets } from "../src/server/security/rateLimiter";
import { OrderService } from "../src/server/services/orderService";
import {
  clearLocationCachesForTests,
  LocationServiceError,
  lookupIndianPincode,
  postgresNominatimCoordinator,
  reverseGeocodeCoordinates,
} from "../src/server/services/locationService";
import { GET as pincodeGet } from "../src/app/api/v1/location/pincode/route";
import { POST as reverseGeocodePost } from "../src/app/api/v1/location/reverse-geocode/route";

const ORIGINAL_FETCH = globalThis.fetch;
const ORIGINAL_ENV = { ...process.env };
const ORIGINAL_QUERY_RAW = prisma.$queryRaw.bind(prisma);
const ORIGINAL_TRANSACTION = prisma.$transaction.bind(prisma);

function restoreEnv() {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL_ENV)) {
      delete process.env[key];
    }
  }
  for (const [key, val] of Object.entries(ORIGINAL_ENV)) {
    process.env[key] = val;
  }
}

/**
 * Simulates a shared PostgreSQL `RateLimitBucket` table across independent
 * Vercel serverless instances using a deterministic virtual clock.
 */
function createSharedPostgresRateMock(virtualClock: { nowMs: number }) {
  const buckets = new Map<string, { count: number; resetAtMs: number }>();

  const queryRawMock = async (strings: TemplateStringsArray, ...values: unknown[]) => {
    const sql = strings.join("?");
    const key = String(values[0] ?? "");

    if (sql.includes("FROM \"RateLimitBucket\"") && sql.includes("WHERE \"key\" =")) {
      const existing = buckets.get(key);
      if (!existing) return [];
      return [
        {
          resetAtEpoch: existing.resetAtMs / 1000,
          nowEpoch: virtualClock.nowMs / 1000,
        },
      ];
    }

    if (key === "geocoder:nominatim:global-slot" && sql.includes("GREATEST")) {
      const cooldownMs = Number(values[1] ?? 5000);
      const targetMs = virtualClock.nowMs + cooldownMs;
      const existing = buckets.get(key);
      const nextReset = existing ? Math.max(existing.resetAtMs, targetMs) : targetMs;
      buckets.set(key, { count: (existing?.count ?? 0) + 1, resetAtMs: nextReset });
      return [];
    }

    if (key === "geocoder:nominatim:global-slot" && sql.includes('INSERT INTO "RateLimitBucket"')) {
      const spacingMs = Number(values[1] ?? 1200);
      const maxWaitMs = Number(values[4] ?? 3800);
      const existing = buckets.get(key);
      if (!existing) {
        buckets.set(key, { count: 1, resetAtMs: virtualClock.nowMs });
        return [
          {
            slotEpoch: virtualClock.nowMs / 1000,
            nowEpoch: virtualClock.nowMs / 1000,
          },
        ];
      }

      const candidate =
        existing.resetAtMs + spacingMs <= virtualClock.nowMs
          ? virtualClock.nowMs
          : existing.resetAtMs + spacingMs;
      if (candidate > virtualClock.nowMs + maxWaitMs) {
        return [];
      }

      existing.count += 1;
      existing.resetAtMs = candidate;
      return [
        {
          slotEpoch: existing.resetAtMs / 1000,
          nowEpoch: virtualClock.nowMs / 1000,
        },
      ];
    }

    if (sql.includes('INSERT INTO "RateLimitBucket"')) {
      const windowMs = Number(values[1] ?? 60_000);
      const existing = buckets.get(key);
      if (!existing || existing.resetAtMs <= virtualClock.nowMs) {
        const next = { count: 1, resetAtMs: virtualClock.nowMs + windowMs };
        buckets.set(key, next);
        return [
          {
            count: 1,
            resetAtEpoch: next.resetAtMs / 1000,
            nowEpoch: virtualClock.nowMs / 1000,
          },
        ];
      }
      existing.count += 1;
      return [
        {
          count: existing.count,
          resetAtEpoch: existing.resetAtMs / 1000,
          nowEpoch: virtualClock.nowMs / 1000,
        },
      ];
    }

    return [];
  };

  return { buckets, queryRawMock };
}

describe("SHRIVI Smart Address Detection: Policy Compliance, Privacy & Reliability", () => {
  afterEach(() => {
    restoreEnv();
    globalThis.fetch = ORIGINAL_FETCH;
    (prisma as unknown as { $queryRaw: typeof prisma.$queryRaw }).$queryRaw = ORIGINAL_QUERY_RAW;
    (prisma as unknown as { $transaction: typeof prisma.$transaction }).$transaction =
      ORIGINAL_TRANSACTION;
    clearLocationCachesForTests();
  });

  it("fetches and caches multiple post offices for a valid 6-digit Indian PIN code", async () => {
    let fetchCount = 0;
    const mockFetch: typeof fetch = async (input) => {
      fetchCount += 1;
      assert.match(String(input), /api\.postalpincode\.in\/pincode\/400001$/);
      return new Response(
        JSON.stringify([
          {
            Status: "Success",
            Message: "Number of pincode(s) found: 3",
            PostOffice: [
              {
                Name: "Bazargate",
                BranchType: "Sub Post Office",
                DeliveryStatus: "Delivery",
                Circle: "Maharashtra",
                District: "Mumbai",
                Division: "Mumbai South",
                Region: "Mumbai",
                Block: "Mumbai City",
                State: "Maharashtra",
                Country: "India",
              },
              {
                Name: "Fort",
                BranchType: "Sub Post Office",
                DeliveryStatus: "Delivery",
                Circle: "Maharashtra",
                District: "Mumbai",
                Division: "Mumbai South",
                Region: "Mumbai",
                Block: "Mumbai City",
                State: "Maharashtra",
                Country: "India",
              },
              {
                Name: "Nariman Point",
                BranchType: "Sub Post Office",
                DeliveryStatus: "Delivery",
                Circle: "Maharashtra",
                District: "Mumbai",
                Division: "Mumbai South",
                Region: "Mumbai",
                Block: "Mumbai City",
                State: "Maharashtra",
                Country: "India",
              },
            ],
          },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    const first = await lookupIndianPincode("400001", { fetchFn: mockFetch });
    assert.equal(first.pincode, "400001");
    assert.equal(first.city, "Mumbai");
    assert.equal(first.state, "Maharashtra");
    assert.equal(first.postOffices.length, 3);

    const second = await lookupIndianPincode("400001", { fetchFn: mockFetch });
    assert.equal(second.postOffices.length, 3);
    assert.equal(fetchCount, 1);
  });

  it("handles invalid PINs, missing postal areas, and upstream outages gracefully via route handler", async () => {
    await assert.rejects(
      () => lookupIndianPincode("012345"),
      (err: unknown) => err instanceof LocationServiceError && err.code === "INVALID_PINCODE"
    );

    const invalidRes = await pincodeGet(
      new Request("https://shrivi.bringx.bond/api/v1/location/pincode?pincode=12345", {
        headers: { "x-real-ip": "203.0.113.10" },
      })
    );
    assert.equal(invalidRes.status, 400);

    globalThis.fetch = (async () =>
      new Response(JSON.stringify([{ Status: "Error", Message: "No records found", PostOffice: null }]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch;

    const notFoundRes = await pincodeGet(
      new Request("https://shrivi.bringx.bond/api/v1/location/pincode?pincode=999999", {
        headers: { "x-real-ip": "203.0.113.11" },
      })
    );
    assert.equal(notFoundRes.status, 404);

    globalThis.fetch = (async () => {
      throw new Error("Network unreachable");
    }) as typeof fetch;

    const offlineRes = await pincodeGet(
      new Request("https://shrivi.bringx.bond/api/v1/location/pincode?pincode=560001", {
        headers: { "x-real-ip": "203.0.113.12" },
      })
    );
    assert.equal(offlineRes.status, 503);
  });

  it("enforces Nominatim attribution, hashed cache privacy (no leaked house numbers), and duplicate coalescing", async () => {
    const virtualClock = { nowMs: 1_000_000 };
    const pgMock = createSharedPostgresRateMock(virtualClock);
    (prisma as unknown as { $queryRaw: typeof prisma.$queryRaw }).$queryRaw =
      pgMock.queryRawMock as unknown as typeof prisma.$queryRaw;

    let calls = 0;
    let capturedUa = "";
    let capturedReferer = "";

    const mockFetch: typeof fetch = async (input, init) => {
      calls += 1;
      const u = new URL(String(input));
      assert.equal(u.hostname, "nominatim.openstreetmap.org");
      const headers = (init?.headers as Record<string, string>) || {};
      capturedUa = headers["user-agent"] || "";
      capturedReferer = headers["referer"] || "";
      // Simulate upstream latency to exercise in-flight concurrency coalescing
      await new Promise((r) => setTimeout(r, 20));
      return new Response(
        JSON.stringify({
          address: {
            house_number: "99Z-Private-Apt",
            building: "Customer Private Villa",
            road: "Linking Road",
            suburb: "Bandra West",
            city: "Mumbai",
            state_district: "Mumbai Suburban District",
            state: "Maharashtra",
            postcode: "400050",
            country: "India",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    // Concurrent duplicate requests targeting the same street tile coalesce into 1 upstream request
    const [r1, r2, r3] = await Promise.all([
      reverseGeocodeCoordinates(19.0591, 72.8291, { fetchFn: mockFetch }),
      reverseGeocodeCoordinates(19.0591, 72.8291, { fetchFn: mockFetch }),
      reverseGeocodeCoordinates(19.05911, 72.82911, { fetchFn: mockFetch }),
    ]);

    assert.equal(calls, 1, "Concurrent duplicate tile requests must coalesce to one upstream fetch");
    assert.match(capturedUa, /SHRIVI-Jewellery-Storefront/);
    assert.match(capturedReferer, /shrivi\.bringx\.bond/);

    // Must never leak house_number / building name across shared cache suggestions
    assert.equal(r1.streetSuggestion, "Linking Road, Bandra West");
    assert.equal(r1.streetSuggestion.includes("99Z"), false);
    assert.equal(r1.streetSuggestion.includes("Private"), false);
    assert.deepEqual(r2, r1);
    assert.deepEqual(r3, r1);

    // OpenStreetMap attribution must be present
    assert.equal(r1.attribution.provider, "nominatim");
    assert.match(r1.attribution.label, /OpenStreetMap contributors/);
    assert.equal(r1.attribution.url, "https://www.openstreetmap.org/copyright");

    // Subsequent cache hit serves without hitting upstream Nominatim
    await reverseGeocodeCoordinates(19.05912, 72.82912, { fetchFn: mockFetch });
    assert.equal(calls, 1);
  });

  it("enforces shared <= 1 req/sec Nominatim spacing across concurrent requests & multiple simulated instances, and fails closed on DB outage", async () => {
    const virtualClock = { nowMs: 2_000_000 };
    const pgMock = createSharedPostgresRateMock(virtualClock);
    (prisma as unknown as { $queryRaw: typeof prisma.$queryRaw }).$queryRaw =
      pgMock.queryRawMock as unknown as typeof prisma.$queryRaw;

    const dispatchTimes: number[] = [];
    const simulateInstanceRequest = (lat: number, lon: number) => {
      let sleptMs = 0;
      return reverseGeocodeCoordinates(lat, lon, {
        sleepFn: async (ms: number) => {
          sleptMs += ms;
        },
        fetchFn: async () => {
          dispatchTimes.push(virtualClock.nowMs + sleptMs);
          return new Response(
            JSON.stringify({
              address: {
                road: "SV Road",
                suburb: "Andheri West",
                city: "Mumbai",
                state: "Maharashtra",
                postcode: "400058",
                country: "India",
              },
            }),
            { status: 200 }
          );
        },
      });
    };

    // 4 concurrent distinct locations across simulated serverless instances sharing Neon RateLimitBucket:
    // Slot 0 = 2000000, Slot 1 = 2001100, Slot 2 = 2002200, Slot 3 = 2003300 (each waits within 3500ms budget)
    // 5th concurrent request (> 3500ms queue depth) fails cleanly with 429 + Retry-After without hitting Nominatim!
    const results = await Promise.allSettled([
      simulateInstanceRequest(19.11, 72.81),
      simulateInstanceRequest(19.12, 72.82),
      simulateInstanceRequest(19.13, 72.83),
      simulateInstanceRequest(19.14, 72.84),
      simulateInstanceRequest(19.15, 72.85),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    assert.equal(fulfilled.length, 4);
    assert.equal(rejected.length, 1);

    const overflowErr = (rejected[0] as PromiseRejectedResult).reason;
    assert.ok(overflowErr instanceof LocationServiceError);
    assert.equal(overflowErr.status, 429);
    assert.equal(overflowErr.code, "RATE_LIMITED");
    assert.ok((overflowErr.retryAfterSeconds ?? 0) >= 1);

    // Every single upstream dispatch was spaced >= 1100ms apart (strictly <= 1 req/sec globally; target 1200ms)
    dispatchTimes.sort((a, b) => a - b);
    assert.equal(dispatchTimes.length, 4);
    for (let i = 1; i < dispatchTimes.length; i += 1) {
      assert.ok(
        dispatchTimes[i] - dispatchTimes[i - 1] >= 1100,
        `Dispatch interval ${dispatchTimes[i] - dispatchTimes[i - 1]}ms violated 1100ms cap`
      );
    }

    // Verify pushBackCooldown NEVER shortens an active longer cooldown and cleanup SQL protects the slot key
    await postgresNominatimCoordinator.pushBackCooldown(30_000);
    const longCooldownEnd = pgMock.buckets.get("geocoder:nominatim:global-slot")?.resetAtMs ?? 0;
    assert.ok(longCooldownEnd >= virtualClock.nowMs + 30_000);
    await postgresNominatimCoordinator.pushBackCooldown(1500);
    assert.equal(
      pgMock.buckets.get("geocoder:nominatim:global-slot")?.resetAtMs,
      longCooldownEnd,
      "pushBackCooldown must never shorten an existing shared cooldown"
    );

    let sawCleanupExclusion = false;
    (prisma as unknown as { $queryRaw: typeof prisma.$queryRaw }).$queryRaw = (async (
      strings: TemplateStringsArray
    ) => {
      const sql = strings.join("?");
      if (sql.includes('DELETE FROM "RateLimitBucket"') && sql.includes("geocoder:nominatim:global-slot")) {
        sawCleanupExclusion = true;
      }
      return [];
    }) as unknown as typeof prisma.$queryRaw;
    await cleanupExpiredRateLimitBuckets();
    assert.equal(sawCleanupExclusion, true);

    // Fail closed if shared Postgres rate limiter is unreachable (never fire unthrottled bursts to Nominatim)
    let hitUpstreamOnDbFailure = false;
    (prisma as unknown as { $queryRaw: typeof prisma.$queryRaw }).$queryRaw = (async () => {
      throw new Error("PostgreSQL connection refused");
    }) as unknown as typeof prisma.$queryRaw;

    await assert.rejects(
      () =>
        reverseGeocodeCoordinates(19.25, 72.95, {
          fetchFn: async () => {
            hitUpstreamOnDbFailure = true;
            return new Response("{}", { status: 200 });
          },
        }),
      (err: unknown) => err instanceof LocationServiceError && err.status === 503
    );
    assert.equal(hitUpstreamOnDbFailure, false);
  });

  it("handles upstream timeouts, HTTP 429 Retry-After backoff, and safe single retry", async () => {
    const virtualClock = { nowMs: 3_000_000 };
    const pgMock = createSharedPostgresRateMock(virtualClock);
    (prisma as unknown as { $queryRaw: typeof prisma.$queryRaw }).$queryRaw =
      pgMock.queryRawMock as unknown as typeof prisma.$queryRaw;

    // 1. Timeout / Abort -> 503 cleanly without ever touching real network
    globalThis.fetch = ((_input: unknown, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () =>
          reject(new DOMException("Aborted", "AbortError"))
        );
      })) as typeof fetch;

    await assert.rejects(
      () =>
        reverseGeocodeCoordinates(18.51, 73.85, {
          timeoutMs: 25,
          fetchFn: globalThis.fetch,
        }),
      (err: unknown) => err instanceof LocationServiceError && err.code === "GEOCODING_UNAVAILABLE" && err.status === 503
    );

    // 2. HTTP 429 with large Retry-After -> sets Retry-After header and pushes shared cooldown without storming
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: "Rate limited" }), {
        status: 429,
        headers: { "Retry-After": "12" },
      })) as typeof fetch;

    const rateLimitedRouteRes = await reverseGeocodePost(
      new Request("https://shrivi.bringx.bond/api/v1/location/reverse-geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-real-ip": "203.0.113.51" },
        body: JSON.stringify({ latitude: 18.52, longitude: 73.86 }),
      })
    );
    assert.equal(rateLimitedRouteRes.status, 429);
    assert.equal(rateLimitedRouteRes.headers.get("Retry-After"), "12");
    assert.ok((pgMock.buckets.get("geocoder:nominatim:global-slot")?.resetAtMs ?? 0) >= virtualClock.nowMs + 12_000);

    // 3. After cooldown clears, HTTP 429 with small Retry-After: 1 -> backs off through postgresNominatimCoordinator and keeps >= 1100ms spacing on retry
    virtualClock.nowMs += 15_000;
    const retryDispatchTimes: number[] = [];
    let calls = 0;
    let totalRetrySleptMs = 0;
    const retryOk = await reverseGeocodeCoordinates(28.61, 77.21, {
      sleepFn: async (ms) => {
        totalRetrySleptMs += ms;
      },
      fetchFn: async () => {
        calls += 1;
        retryDispatchTimes.push(virtualClock.nowMs + totalRetrySleptMs);
        if (calls === 1) {
          return new Response("Slow down", { status: 429, headers: { "Retry-After": "1" } });
        }
        return new Response(
          JSON.stringify({
            address: {
              road: "Janpath",
              suburb: "Connaught Place",
              city: "New Delhi",
              state: "Delhi",
              postcode: "110001",
              country: "India",
            },
          }),
          { status: 200 }
        );
      },
    });
    assert.equal(calls, 2);
    assert.ok(
      retryDispatchTimes[1] - retryDispatchTimes[0] >= 1100,
      `Retry dispatch interval ${retryDispatchTimes[1] - retryDispatchTimes[0]}ms violated >= 1100ms global spacing`
    );
    assert.equal(retryOk.pincode, "110001");
    assert.equal(retryOk.city, "New Delhi");
  });

  it("supports switching server-side geocoding provider (LocationIQ, Geoapify, Google) without frontend changes", async () => {
    // LocationIQ
    const liq = await reverseGeocodeCoordinates(19.07, 72.88, {
      provider: "locationiq",
      apiKey: "test_liq_key",
      fetchFn: async (input) => {
        const u = new URL(String(input));
        assert.equal(u.hostname, "us1.locationiq.com");
        assert.equal(u.searchParams.get("key"), "test_liq_key");
        return new Response(
          JSON.stringify({
            address: {
              road: "MG Road",
              suburb: "Camp",
              city: "Pune",
              state: "Maharashtra",
              postcode: "411001",
              country: "India",
            },
          }),
          { status: 200 }
        );
      },
    });
    assert.equal(liq.city, "Pune");
    assert.equal(liq.attribution.provider, "locationiq");
    assert.match(liq.attribution.label, /LocationIQ/);

    // Geoapify
    const geo = await reverseGeocodeCoordinates(19.07, 72.88, {
      provider: "geoapify",
      apiKey: "test_geo_key",
      fetchFn: async (input) => {
        const u = new URL(String(input));
        assert.equal(u.hostname, "api.geoapify.com");
        assert.equal(u.searchParams.get("apiKey"), "test_geo_key");
        return new Response(
          JSON.stringify({
            results: [
              {
                street: "Brigade Road",
                suburb: "Ashok Nagar",
                city: "Bengaluru",
                county: "Bengaluru Urban District",
                state: "Karnataka",
                postcode: "560001",
                country: "India",
              },
            ],
          }),
          { status: 200 }
        );
      },
    });
    assert.equal(geo.city, "Bengaluru");
    assert.equal(geo.pincode, "560001");
    assert.equal(geo.attribution.provider, "geoapify");

    // Google Maps Geocoding
    const gmaps = await reverseGeocodeCoordinates(26.91, 75.78, {
      provider: "google",
      apiKey: "test_gmaps_key",
      fetchFn: async (input) => {
        const u = new URL(String(input));
        assert.equal(u.hostname, "maps.googleapis.com");
        assert.equal(u.searchParams.get("key"), "test_gmaps_key");
        return new Response(
          JSON.stringify({
            status: "OK",
            results: [
              {
                address_components: [
                  { long_name: "MI Road", types: ["route"] },
                  { long_name: "Panch Batti", types: ["sublocality_level_1"] },
                  { long_name: "Jaipur", types: ["locality"] },
                  { long_name: "Rajasthan", types: ["administrative_area_level_1"] },
                  { long_name: "302001", types: ["postal_code"] },
                  { long_name: "India", types: ["country"] },
                ],
              },
            ],
          }),
          { status: 200 }
        );
      },
    });
    assert.equal(gmaps.city, "Jaipur");
    assert.equal(gmaps.state, "Rajasthan");
    assert.equal(gmaps.pincode, "302001");
    assert.equal(gmaps.attribution.provider, "google");
    assert.match(gmaps.attribution.label, /Google Maps/);
  });

  it("keeps manual checkout order creation operational when location lookup services fail", async () => {
    const pgMock = createSharedPostgresRateMock({ nowMs: 4_000_000 });
    (prisma as unknown as { $queryRaw: typeof prisma.$queryRaw }).$queryRaw =
      pgMock.queryRawMock as unknown as typeof prisma.$queryRaw;

    // Reject invalid coordinates cleanly
    const badCoords = await reverseGeocodePost(
      new Request("https://shrivi.bringx.bond/api/v1/location/reverse-geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-real-ip": "203.0.113.60" },
        body: JSON.stringify({ latitude: 95, longitude: 72.8 }),
      })
    );
    assert.equal(badCoords.status, 400);

    // Server shipping address validation continues guarding invalid addresses
    const invalidAddress = validateShippingAddress({
      street: "123",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "000111",
      country: "India",
    });
    assert.equal(invalidAddress.valid, false);

    // Even when geocoding & PIN lookup fail (DB/upstream outage), manual checkout succeeds
    (prisma as unknown as { $queryRaw: typeof prisma.$queryRaw }).$queryRaw = (async () => {
      throw new Error("Temporary rate limiter outage");
    }) as unknown as typeof prisma.$queryRaw;
    globalThis.fetch = (async () => {
      throw new Error("Offline upstream");
    }) as typeof fetch;

    const failedGeo = await reverseGeocodePost(
      new Request("https://shrivi.bringx.bond/api/v1/location/reverse-geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-real-ip": "203.0.113.61" },
        body: JSON.stringify({ latitude: 19.0, longitude: 72.8 }),
      })
    );
    assert.equal(failedGeo.status, 503);

    const failedPin = await pincodeGet(
      new Request("https://shrivi.bringx.bond/api/v1/location/pincode?pincode=400001", {
        headers: { "x-real-ip": "203.0.113.61" },
      })
    );
    assert.equal(failedPin.status, 503);

    // OrderService.createOrder proceeds normally with manually entered address
    (prisma as unknown as { $transaction: unknown }).$transaction = async (
      fn: (tx: unknown) => Promise<unknown>
    ) =>
      fn({
        silverRateConfig: { findUnique: async () => null },
        product: {
          findFirst: async () => ({
            id: "prod_manual_1",
            name: "Classic Silver Chain",
            image: "/images/chain.jpg",
            price: 2999,
            matchSilverPrice: false,
            referenceSilverRate: null,
            status: "ACTIVE",
            stock: 10,
            finishOptions: ["925 Sterling Silver"],
            sizeOptions: ["18 in"],
          }),
          updateMany: async () => ({ count: 1 }),
        },
        inventoryAdjustment: { create: async () => ({ id: "adj_manual_1" }) },
        user: { findUnique: async () => null },
        customer: { upsert: async () => ({ id: "cust_manual_1" }) },
        order: {
          create: async (args: { data: Record<string, unknown> }) => ({
            ...args.data,
            createdAt: new Date(),
            updatedAt: new Date(),
            items: (args.data.items as { create: Array<Record<string, unknown>> }).create,
          }),
        },
      });

    const origIdemFind = prisma.orderIdempotencyKey.findUnique.bind(prisma.orderIdempotencyKey);
    const origIdemDel = prisma.orderIdempotencyKey.deleteMany.bind(prisma.orderIdempotencyKey);
    (prisma.orderIdempotencyKey as unknown as { findUnique: unknown }).findUnique = async () => null;
    (prisma.orderIdempotencyKey as unknown as { deleteMany: unknown }).deleteMany = async () => ({ count: 0 });
    try {
      const manualOrder = await OrderService.createOrder({
        customer: { name: "Riya Verma", email: "riya@example.com", phone: "9876543210" },
        items: [{ productId: "prod_manual_1", quantity: 1 }],
        shippingAddress: {
          name: "Riya Verma",
          phone: "9876543210",
          street: "Flat 304, Silver Arcade, MG Road",
          city: "Mumbai",
          state: "Maharashtra",
          pincode: "400001",
          country: "India",
        },
        paymentMethod: "Cash on Delivery",
        isAuthenticatedCheckout: false,
        idempotencyKey: "manual_fallback_checkout_1",
      });

      assert.ok(manualOrder.order, "Manual checkout must succeed even if geocoding services are down");
      assert.equal(manualOrder.order.shippingAddress?.pincode, "400001");
    } finally {
      (prisma.orderIdempotencyKey as unknown as { findUnique: unknown }).findUnique = origIdemFind;
      (prisma.orderIdempotencyKey as unknown as { deleteMany: unknown }).deleteMany = origIdemDel;
    }
  });

  it("sets Permissions-Policy geolocation=(self) in next.config.ts so first-party GPS prompts are never blocked globally", async () => {
    const headerRules = (await nextConfig.headers?.()) || [];
    const rootRule = headerRules.find((r) => r.source === "/(.*)");
    assert.ok(rootRule, "Expected root header rule in next.config.ts");
    const permissionsPolicy = rootRule.headers.find((h) => h.key === "Permissions-Policy")?.value || "";
    assert.match(permissionsPolicy, /geolocation=\(self\)/);
    assert.equal(permissionsPolicy.includes("geolocation=()"), false);
  });
});
