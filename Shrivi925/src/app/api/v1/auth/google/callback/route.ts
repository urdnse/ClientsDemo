import { NextResponse } from "next/server";
import {
  clearGoogleOAuthCookie,
  exchangeGoogleAuthorizationCode,
  getGoogleOAuthConfig,
  GOOGLE_OAUTH_COOKIE_NAME,
  GoogleOAuthConfigError,
  GoogleOAuthError,
  resolveOrCreateGoogleCustomerSession,
  timingSafeStringMatch,
  verifyOAuthTransactionCookie,
} from "@/server/auth/googleOAuth";
import { assertJwtConfigured } from "@/server/auth/tokens";
import { extractCookieValue } from "@/server/middleware/auth";
import { attachSessionCookie, handleOptions } from "@/server/middleware/cors";
import {
  authRateLimiter,
  buildScopedRateLimitKey,
  extractTrustedClientIp,
} from "@/server/security/rateLimiter";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

function buildLoginRedirect(
  origin: string,
  errorCode: string,
  request: Request
): NextResponse {
  const loginUrl = new URL("/login", origin);
  loginUrl.searchParams.set("error", errorCode);
  const res = NextResponse.redirect(loginUrl, 302);
  res.headers.set("Cache-Control", "no-store");
  return clearGoogleOAuthCookie(res, request);
}

function mapOAuthErrorCode(error: unknown): string {
  if (error instanceof GoogleOAuthConfigError) return "oauth_unconfigured";
  if (error instanceof GoogleOAuthError) {
    if (error.code === "NON_CUSTOMER_ACCOUNT") return "staff_account";
    if (error.code === "GOOGLE_EMAIL_UNVERIFIED") return "email_unverified";
    if (error.code === "GOOGLE_ACCOUNT_CONFLICT") return "account_conflict";
  }
  return "oauth_failed";
}

export async function GET(request: Request) {
  const reqUrl = new URL(request.url);
  let safeOrigin = reqUrl.origin;

  try {
    assertJwtConfigured();
    const config = getGoogleOAuthConfig();
    safeOrigin = new URL(config.callbackUrl).origin;

    const ip = extractTrustedClientIp(request);
    const rateCheck = await authRateLimiter.check(
      buildScopedRateLimitKey("google_oauth_callback:ip", ["ip", ip]),
      25,
      15 * 60 * 1000
    );

    if (!rateCheck.allowed) {
      return buildLoginRedirect(safeOrigin, "rate_limited", request);
    }

    const oauthErrorParam = reqUrl.searchParams.get("error")?.trim();
    if (oauthErrorParam) {
      return buildLoginRedirect(
        safeOrigin,
        oauthErrorParam === "access_denied" ? "oauth_cancelled" : "oauth_failed",
        request
      );
    }

    const code = reqUrl.searchParams.get("code")?.trim() || "";
    const state = reqUrl.searchParams.get("state")?.trim() || "";
    const rawCookie = extractCookieValue(request, GOOGLE_OAUTH_COOKIE_NAME);
    const txState = verifyOAuthTransactionCookie(rawCookie);

    if (!code || !state || !txState || !timingSafeStringMatch(txState.state, state)) {
      return buildLoginRedirect(safeOrigin, "oauth_state_invalid", request);
    }

    const verifiedIdentity = await exchangeGoogleAuthorizationCode({
      code,
      codeVerifier: txState.codeVerifier,
      config,
      expectedNonce: txState.nonce,
    });

    const sessionResult = await resolveOrCreateGoogleCustomerSession(verifiedIdentity);

    const successUrl = new URL(txState.redirectTo, safeOrigin);
    const response = NextResponse.redirect(successUrl, 302);
    response.headers.set("Cache-Control", "no-store");
    clearGoogleOAuthCookie(response, request);
    return attachSessionCookie(response, sessionResult.token, request, sessionResult.expiresIn);
  } catch (error) {
    console.error("[GOOGLE_OAUTH_CALLBACK_ERROR]", {
      code: error instanceof GoogleOAuthError || error instanceof GoogleOAuthConfigError
        ? error.code
        : "UNEXPECTED",
      message: error instanceof Error ? error.message.slice(0, 200) : "OAuth error",
    });
    return buildLoginRedirect(safeOrigin, mapOAuthErrorCode(error), request);
  }
}
