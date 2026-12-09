import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import { extractTrustedClientIp } from "@/server/security/rateLimiter";
import {
  checkLocationLookupRateLimit,
  LocationServiceError,
  reverseGeocodeCoordinates,
} from "@/server/services/locationService";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const ip = extractTrustedClientIp(request);
    const rate = checkLocationLookupRateLimit(ip, "reverse", 20, 60_000);
    if (!rate.allowed) {
      const res = jsonResponse(
        {
          success: false,
          code: "RATE_LIMITED",
          error: `Too many location requests. Please wait ${rate.retryAfterSeconds} seconds.`,
        },
        429,
        request
      );
      res.headers.set("Retry-After", String(rate.retryAfterSeconds));
      return res;
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonResponse(
        { success: false, code: "INVALID_PAYLOAD", error: "Invalid location request payload." },
        400,
        request
      );
    }

    const data = await reverseGeocodeCoordinates(
      (body as { latitude?: unknown }).latitude,
      (body as { longitude?: unknown }).longitude
    );

    const response = jsonResponse(
      {
        success: true,
        data,
      },
      200,
      request
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (error instanceof LocationServiceError) {
      return jsonResponse(
        {
          success: false,
          code: error.code,
          error: error.message,
        },
        error.status,
        request
      );
    }

    return jsonResponse(
      {
        success: false,
        code: "GEOCODING_UNAVAILABLE",
        error: "Unable to resolve address from location. Please enter your PIN code or address manually.",
      },
      503,
      request
    );
  }
}
