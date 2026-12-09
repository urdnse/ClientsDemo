import { proxyAdminRequest } from "@/lib/bff-proxy";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return proxyAdminRequest(request, "bulk-import/batches");
}

export async function POST(request: Request) {
  return proxyAdminRequest(request, "bulk-import/batches");
}
