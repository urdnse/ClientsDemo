import { proxyAdminRequest } from "@/lib/bff-proxy";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return proxyAdminRequest(request, "silver-rate");
}

export async function PUT(request: Request) {
  return proxyAdminRequest(request, "silver-rate");
}
