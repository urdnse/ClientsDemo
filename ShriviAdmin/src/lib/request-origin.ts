const VALID_HOST_REGEX = /^(?:[a-z0-9-]+(?:\.[a-z0-9-]+)*|\[::1\])(?::\d{1,5})?$/i;

function sanitizeHeaderValue(value: string | null): string | null {
  if (!value) return null;
  const first = value.split(",")[0]?.trim();
  return first || null;
}

/**
 * Resolves the external request origin safely across direct hosts and reverse
 * proxies (Cloudflare Tunnel, Vercel) without exposing internal bind hosts.
 */
export function resolveExternalOrigin(request: Request): string {
  const requestUrl = new URL(request.url);
  const forwardedHost = sanitizeHeaderValue(request.headers.get("x-forwarded-host"));
  const headerHost = sanitizeHeaderValue(request.headers.get("host"));

  const host =
    forwardedHost && VALID_HOST_REGEX.test(forwardedHost)
      ? forwardedHost
      : headerHost && VALID_HOST_REGEX.test(headerHost)
      ? headerHost
      : requestUrl.host;

  const forwardedProto = sanitizeHeaderValue(
    request.headers.get("x-forwarded-proto")
  )?.toLowerCase();
  const fallbackProto = requestUrl.protocol.replace(":", "").toLowerCase();
  const proto =
    forwardedProto === "https" || forwardedProto === "http"
      ? forwardedProto
      : fallbackProto === "https" || fallbackProto === "http"
      ? fallbackProto
      : "https";

  return `${proto}://${host}`;
}

/**
 * Builds an absolute redirect URL pinned to the resolved external origin for a
 * strictly local path (must begin with a single slash).
 */
export function resolveExternalRedirectUrl(
  request: Request,
  relativePath: string
): URL {
  const safePath =
    relativePath.startsWith("/") && !relativePath.startsWith("//")
      ? relativePath
      : "/login";
  return new URL(safePath, resolveExternalOrigin(request));
}
