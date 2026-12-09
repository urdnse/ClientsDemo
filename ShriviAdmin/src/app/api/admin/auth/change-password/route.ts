import { proxyAdminRequest } from "@/lib/bff-proxy";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return proxyAdminRequest(request, "auth/change-password");
}
