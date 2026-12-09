import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import { extractTrustedClientIp } from "@/server/security/rateLimiter";
import {
  checkLocationLookupRateLimit,
  LocationServiceError,
  lookupIndianPincode,
} from "@/server/services/locationService";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  try {
    const ip = extractTrustedClientIp(request);
    const rate = checkLocationLookupRateLimit(ip, "pincode", 45, 60_000);
    if (!rate.allowed) {
      const res = jsonResponse(
        {
          success: false,
          code: "RATE_LIMITED",
          error: `Too many PIN code lookups. Please wait ${rate.retryAfterSeconds} seconds.`,
        },
        429,
        request
      );
      res.headers.set("Retry-After", String(rate.retryAfterSeconds));
      return res;
    }

    const pincode = new URL(request.url).searchParams.get("pincode") || "";
    const data = await lookupIndianPincode(pincode);

    return jsonResponse(
      {
        success: true,
        data,
      },
      200,
      request
    );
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
        code: "PINCODE_SERVICE_UNAVAILABLE",
        error: "Unable to verify PIN code right now. You can enter your city and state manually.",
      },
      503,
      request
    );
  }
}
