import { NextRequest, NextResponse } from "next/server";
import { resolveExternalRedirectUrl } from "@/lib/request-origin";

const ADMIN_SESSION_COOKIE = "shrivi_admin_session";

export interface EdgeAdminTokenPayload {
  typ?: string;
  sub?: string;
  jti?: string;
  exp?: number;
  role?: string;
}

export function normalizeAdminPathname(pathname: string): string {
  if (pathname === "/admin" || pathname === "/admin/") return "/";
  if (pathname.startsWith("/admin/")) return pathname.slice(6);
  return pathname;
}

function decodeBase64UrlToUint8Array(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function decodeJwtHeader(token: string): { alg?: unknown; typ?: unknown } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3 || !parts[0]) return null;
    const base64 = parts[0].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    const parsed = JSON.parse(json) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed as { alg?: unknown; typ?: unknown };
  } catch {
    return null;
  }
}

export function decodeJwtPayload(token: string): EdgeAdminTokenPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    return JSON.parse(json) as EdgeAdminTokenPayload;
  } catch {
    return null;
  }
}

async function verifyJwtHmacSignature(token: string, secret: string): Promise<boolean> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const signatureBytes = decodeBase64UrlToUint8Array(parts[2]);
    const signingInput = encoder.encode(`${parts[0]}.${parts[1]}`);
    const signatureBuffer = new ArrayBuffer(signatureBytes.byteLength);
    new Uint8Array(signatureBuffer).set(signatureBytes);
    return await crypto.subtle.verify("HMAC", key, signatureBuffer, signingInput);
  } catch {
    return false;
  }
}

export async function verifyEdgeAdminToken(
  token: string,
  jwtSecret = process.env.JWT_SECRET
): Promise<{ valid: boolean; payload: EdgeAdminTokenPayload | null }> {
  // Fail closed whenever JWT_SECRET is missing or empty; never skip HMAC verification.
  if (!jwtSecret || jwtSecret.trim() === "") {
    return { valid: false, payload: null };
  }

  const header = decodeJwtHeader(token);
  if (!header || header.alg !== "HS256") {
    return { valid: false, payload: null };
  }

  const payload = decodeJwtPayload(token);
  const now = Math.floor(Date.now() / 1000);
  if (
    !payload ||
    payload.typ !== "admin_access" ||
    !payload.sub ||
    typeof payload.jti !== "string" ||
    !payload.jti.trim() ||
    typeof payload.exp !== "number" ||
    payload.exp <= now ||
    (payload.role !== "admin" && payload.role !== "staff")
  ) {
    return { valid: false, payload: null };
  }

  const sigOk = await verifyJwtHmacSignature(token, jwtSecret);
  if (!sigOk) {
    return { valid: false, payload: null };
  }

  return { valid: true, payload };
}

function buildRelativeLoginRedirect(loginPath: string, originalPathname: string, normalizedPath: string): string {
  if (normalizedPath === "/") {
    return loginPath;
  }
  const params = new URLSearchParams({ redirect: originalPathname });
  return `${loginPath}?${params.toString()}`;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const normalizedPath = normalizeAdminPathname(pathname);
  const isAdminPrefixed = pathname === "/admin" || pathname.startsWith("/admin/");
  const isBffApiRoute = normalizedPath.startsWith("/api/admin/");

  if (
    normalizedPath === "/login" ||
    normalizedPath.startsWith("/api/admin/auth") ||
    normalizedPath.startsWith("/_next") ||
    normalizedPath.startsWith("/images") ||
    normalizedPath === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const loginPath = isAdminPrefixed ? "/admin/login" : "/login";
  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) {
    if (isBffApiRoute) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: No active admin session." },
        { status: 401 }
      );
    }
    const location = buildRelativeLoginRedirect(loginPath, pathname, normalizedPath);
    return NextResponse.redirect(resolveExternalRedirectUrl(request, location), 307);
  }

  const verified = await verifyEdgeAdminToken(token);
  if (!verified.valid) {
    if (isBffApiRoute) {
      const res = NextResponse.json(
        { success: false, error: "Unauthorized: Invalid or expired admin session." },
        { status: 401 }
      );
      res.cookies.delete(ADMIN_SESSION_COOKIE);
      return res;
    }
    const location = buildRelativeLoginRedirect(loginPath, pathname, normalizedPath);
    const res = NextResponse.redirect(resolveExternalRedirectUrl(request, location), 307);
    res.cookies.delete(ADMIN_SESSION_COOKIE);
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/).*)"],
};
