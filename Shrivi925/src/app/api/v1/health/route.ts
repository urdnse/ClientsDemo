import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  return jsonResponse(
    {
      status: "healthy",
      service: "SHRIVI Luxury Jewellery Unified Backend API",
      version: "v1",
      timestamp: new Date().toISOString(),
      architecture: "API-First Unified Backend",
      supportedClients: ["Shrivi925 Web Storefront", "ShriviAdmin Panel", "BringX Mobile Apps"],
    },
    200,
    request
  );
}
