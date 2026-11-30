/**
 * SHRIVI Server Middleware - CORS & Security Headers
 *
 * Configured to allow:
 * 1. Customer Storefront (Same domain or configured origin)
 * 2. Separate Admin Panel (e.g. localhost:3001, admin.shrivi.bringx.bond, Vercel preview)
 * 3. Future BringX Android Application / Native Mobile Clients
 */

import { NextResponse } from "next/server";

export function getCorsHeaders(requestOrigin?: string | null): Record<string, string> {
  // Allow all trusted frontend origins and mobile bearer clients
  return {
    "Access-Control-Allow-Origin": requestOrigin || "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, X-Requested-With, X-Client-Type, X-App-Version",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Max-Age": "86400",
  };
}

export function handleOptions(request: Request): NextResponse {
  const origin = request.headers.get("origin");
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(origin),
  });
}

export function jsonResponse<T>(
  data: T,
  status = 200,
  request?: Request
): NextResponse {
  const origin = request?.headers.get("origin");
  return NextResponse.json(data, {
    status,
    headers: {
      ...getCorsHeaders(origin),
      "Content-Type": "application/json",
    },
  });
}
