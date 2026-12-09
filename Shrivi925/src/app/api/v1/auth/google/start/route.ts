import {
  attachGoogleOAuthCookie,
  buildGoogleAuthorizationUrl,
  createOAuthTransaction,
  getGoogleOAuthConfig,
  GoogleOAuthConfigError,
  sanitizePostLoginRedirect,
} from "@/server/auth/googleOAuth";
import { assertJwtConfigured } from "@/server/auth/tokens";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import {
  authRateLimiter,
  buildRateLimitErrorResponse,
  buildScopedRateLimitKey,
  extractTrustedClientIp,
} from "@/server/security/rateLimiter";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

function getSafeAppOrigin(request: Request, fallbackCallbackUrl?: string): string {
  if (fallbackCallbackUrl) {
    try {
      return new URL(fallbackCallbackUrl).origin;
    } catch {
      // Fall through to request URL origin
    }
  }
  const reqUrl = new URL(request.url);
  return reqUrl.origin;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const wantsJson = url.searchParams.get("format") === "json";
  const redirectTarget = sanitizePostLoginRedirect(url.searchParams.get("redirect"));

  try {
    assertJwtConfigured();
    const ip = extractTrustedClientIp(request);
    const rateCheck = await authRateLimiter.check(
      buildScopedRateLimitKey("google_oauth_start:ip", ["ip", ip]),
      25,
      15 * 60 * 1000
    );

    if (!rateCheck.allowed) {
      if (wantsJson) {
        return buildRateLimitErrorResponse(
          rateCheck,
          `Too many sign-in attempts. Please try again in ${rateCheck.retryAfterSeconds} seconds.`,
          request
        );
      }
      const loginUrl = new URL("/login", getSafeAppOrigin(request));
      loginUrl.searchParams.set("error", "rate_limited");
      return NextResponse.redirect(loginUrl, 302);
    }

    const config = getGoogleOAuthConfig();
    const { payload, signedCookieValue, codeChallenge } = createOAuthTransaction(redirectTarget);
    const authUrl = buildGoogleAuthorizationUrl({
      config,
      state: payload.state,
      nonce: payload.nonce,
      codeChallenge,
    });

    const response = NextResponse.redirect(authUrl, 302);
    response.headers.set("Cache-Control", "no-store");
    return attachGoogleOAuthCookie(response, signedCookieValue, request);
  } catch (error) {
    if (error instanceof GoogleOAuthConfigError) {
      if (wantsJson) {
        return jsonResponse(
          { success: false, code: error.code, error: error.message },
          error.status,
          request
        );
      }
      const loginUrl = new URL("/login", getSafeAppOrigin(request));
      loginUrl.searchParams.set("error", "oauth_unconfigured");
      const res = NextResponse.redirect(loginUrl, 302);
      res.headers.set("Cache-Control", "no-store");
      return res;
    }

    if (wantsJson) {
      return safeApiError("GET /api/v1/auth/google/start", error, "Unable to initiate Google sign-in", 500, request);
    }
    const loginUrl = new URL("/login", getSafeAppOrigin(request));
    loginUrl.searchParams.set("error", "oauth_failed");
    return NextResponse.redirect(loginUrl, 302);
  }
}
