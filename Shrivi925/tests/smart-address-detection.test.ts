import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { validateShippingAddress } from "../src/lib/shipping-address";
import {
  clearLocationCachesForTests,
  LocationServiceError,
  lookupIndianPincode,
  reverseGeocodeCoordinates,
} from "../src/server/services/locationService";
import { GET as pincodeGet } from "../src/app/api/v1/location/pincode/route";
import { POST as reverseGeocodePost } from "../src/app/api/v1/location/reverse-geocode/route";

const ORIGINAL_FETCH = globalThis.fetch;

describe("SHRIVI Smart Address Detection: PIN Code Lookup & Reverse Geocoding", () => {
  afterEach(() => {
    globalThis.fetch = ORIGINAL_FETCH;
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
    assert.equal(first.district, "Mumbai");
    assert.equal(first.state, "Maharashtra");
    assert.equal(first.country, "India");
    assert.equal(first.postOffices.length, 3);
    assert.equal(first.postOffices[0].name, "Bazargate");
    assert.equal(first.postOffices[1].name, "Fort");
    assert.equal(first.postOffices[2].name, "Nariman Point");

    // Second call uses in-memory cache without re-fetching upstream API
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
    const notFoundBody = (await notFoundRes.json()) as { success: boolean; code?: string };
    assert.equal(notFoundBody.success, false);
    assert.equal(notFoundBody.code, "PINCODE_NOT_FOUND");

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

  it("reverse geocodes coordinates via server-side Nominatim integration with caching and zero client keys", async () => {
    let calls = 0;
    let capturedUserAgent = "";

    const mockFetch: typeof fetch = async (input, init) => {
      calls += 1;
      const u = new URL(String(input));
      assert.equal(u.hostname, "nominatim.openstreetmap.org");
      assert.equal(u.searchParams.get("lat"), "19.059100");
      assert.equal(u.searchParams.get("lon"), "72.829100");
      capturedUserAgent = ((init?.headers as Record<string, string>) || {})["user-agent"] || "";
      return new Response(
        JSON.stringify({
          address: {
            house_number: "42B",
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

    const suggestion = await reverseGeocodeCoordinates(19.0591, 72.8291, {
      fetchFn: mockFetch,
    });
    assert.match(capturedUserAgent, /SHRIVI-Jewellery-Storefront/);
    assert.equal(suggestion.city, "Mumbai");
    assert.equal(suggestion.district, "Mumbai Suburban");
    assert.equal(suggestion.state, "Maharashtra");
    assert.equal(suggestion.pincode, "400050");
    assert.equal(suggestion.country, "India");
    assert.match(suggestion.streetSuggestion, /42B, Linking Road, Bandra West/);

    // Subsequent lookup within the same 100m rounded cell hits in-memory cache
    await reverseGeocodeCoordinates(19.0592, 72.8292, { fetchFn: mockFetch });
    assert.equal(calls, 1);
  });

  it("rejects invalid coordinates, handles service outages, and preserves strict server shipping address validation", async () => {
    const badCoords = await reverseGeocodePost(
      new Request("https://shrivi.bringx.bond/api/v1/location/reverse-geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-real-ip": "203.0.113.20" },
        body: JSON.stringify({ latitude: 95, longitude: 72.8 }),
      })
    );
    assert.equal(badCoords.status, 400);

    const originZero = await reverseGeocodePost(
      new Request("https://shrivi.bringx.bond/api/v1/location/reverse-geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-real-ip": "203.0.113.21" },
        body: JSON.stringify({ latitude: 0, longitude: 0 }),
      })
    );
    assert.equal(originZero.status, 400);

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: "Unable to geocode" }), { status: 200 })) as typeof fetch;

    const notFound = await reverseGeocodePost(
      new Request("https://shrivi.bringx.bond/api/v1/location/reverse-geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-real-ip": "203.0.113.22" },
        body: JSON.stringify({ latitude: 19.0, longitude: 72.8 }),
      })
    );
    assert.equal(notFound.status, 404);

    // Server shipping address validation continues guarding final persistence
    const invalidAddress = validateShippingAddress({
      street: "123",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "000111",
      country: "India",
    });
    assert.equal(invalidAddress.valid, false);
  });
});
