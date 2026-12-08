import { prisma } from "@/server/db/prisma";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { getRazorpayConfigStatus } from "@/server/payments/razorpayConfig";
import { getCloudinaryConfig } from "@/server/security/cloudinary";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

function isCloudinaryConfigured(): boolean {
  try {
    getCloudinaryConfig();
    return true;
  } catch {
    return false;
  }
}

/**
 * ADMIN-only read-only settings & operational readiness endpoint (`settings:read`).
 * Never returns environment variable values, secrets, DB URLs, keys, or hashes.
 */
export async function GET(request: Request) {
  const auth = await requireServerAdminAuth(request, "settings:read");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const now = new Date();
    const [activeAdminSessions, yourActiveSessions] = await Promise.all([
      prisma.adminSession.count({
        where: {
          revokedAt: null,
          expiresAt: { gt: now },
        },
      }),
      prisma.adminSession.count({
        where: {
          userId: auth.user.id,
          revokedAt: null,
          expiresAt: { gt: now },
        },
      }),
    ]);

    const razorpayStatus = getRazorpayConfigStatus();
    const cloudinaryConfigured = isCloudinaryConfigured();
    const jwtSecretConfigured = Boolean(process.env.JWT_SECRET?.trim());

    return jsonResponse(
      {
        success: true,
        data: {
          store: {
            brandName: "SHRIVI by Riddhi Jewellers",
            supportEmail: "care@shrivi.com",
            currency: "INR",
            gstRatePercent: 3,
            shippingPolicy: "Complimentary insured shipping (checkout default)",
            legalEntityName: null,
            gstin: null,
            flagshipAddress: null,
            persistedInDatabase: false,
            unavailableNotice:
              "Store profile fields are read-only; no StoreSetting database table is provisioned in this phase.",
          },
          system: {
            environment: process.env.NODE_ENV || "development",
            databaseReady: true,
            activeAdminSessions,
            yourActiveSessions,
            checkedAt: now.toISOString(),
          },
          integrations: {
            razorpayConfigured: razorpayStatus.apiConfigured,
            razorpayWebhookConfigured: razorpayStatus.webhookConfigured,
            cloudinaryConfigured,
            jwtSecretConfigured,
          },
          account: {
            id: auth.user.id,
            name: auth.user.name,
            email: auth.user.email,
            role: auth.user.role,
            passwordUpdatedAt: null,
          },
        },
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError(
      "GET /api/v1/settings",
      error,
      "Failed to load store settings and readiness",
      500,
      request
    );
  }
}
