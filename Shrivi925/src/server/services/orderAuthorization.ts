/**
 * SHRIVI Order & Payment Access Authorization Helper
 *
 * Ensures consistent customer/admin/guest-receipt ownership checks across order lookup
 * and payment lifecycle endpoints, enforcing live DB admin session validation for staff/admin.
 */

import { verifyOrderReceiptToken } from "../auth/tokens";
import {
  AuthenticatedUser,
  extractAuthToken,
  extractCookieValue,
  hasAdminAuthAttempt,
  ORDER_RECEIPT_COOKIE_NAME,
  requireServerAdminAuth,
  requireServerCustomerAuth,
} from "../middleware/auth";

export type OrderAccessResult =
  | { authorized: true; actor: "admin" | "staff" | "customer" | "guest_receipt"; user?: AuthenticatedUser }
  | { authorized: false; status: 401 | 403 | 503; error: string };

export async function authorizeOrderAccess(
  request: Request,
  order: { id: string; userId?: string | null; customerEmail: string },
  options: { allowAdmin?: boolean } = {}
): Promise<OrderAccessResult> {
  if (hasAdminAuthAttempt(request)) {
    if (options.allowAdmin === false) {
      return {
        authorized: false,
        status: 403,
        error: "Forbidden: Customer authentication required",
      };
    }

    const adminAuth = await requireServerAdminAuth(request, "orders:read");
    if (adminAuth.authorized) {
      return {
        authorized: true,
        actor: adminAuth.user.role === "admin" ? "admin" : "staff",
        user: {
          userId: adminAuth.user.id,
          email: adminAuth.user.email,
          name: adminAuth.user.name,
          role: adminAuth.user.role,
        },
      };
    }

    const denied = adminAuth as { authorized: false; status: 401 | 403 | 503; error: string };
    return {
      authorized: false,
      status: denied.status,
      error: denied.error,
    };
  }

  if (extractAuthToken(request)) {
    const customerAuth = await requireServerCustomerAuth(request);
    if (!customerAuth.authorized) {
      return {
        authorized: false,
        status: customerAuth.status,
        error: customerAuth.error,
      };
    }

    const matchesVerifiedUser = Boolean(
      order.userId && order.userId === customerAuth.user.userId
    );
    const matchesLegacyLocalUser = Boolean(
      !order.userId &&
        customerAuth.user.authProvider === "LOCAL" &&
        customerAuth.user.email.toLowerCase() === order.customerEmail.toLowerCase()
    );

    if (matchesVerifiedUser || matchesLegacyLocalUser) {
      return { authorized: true, actor: "customer", user: customerAuth.user };
    }

    return {
      authorized: false,
      status: 403,
      error: "Forbidden: You are not authorized to access this order",
    };
  }

  const receiptToken =
    request.headers.get("X-Order-Receipt")?.trim() ||
    extractCookieValue(request, ORDER_RECEIPT_COOKIE_NAME);

  if (!receiptToken) {
    return {
      authorized: false,
      status: 401,
      error: "Unauthorized: Sign in or present a valid order receipt token",
    };
  }

  const verified = verifyOrderReceiptToken(receiptToken, order.id);
  if (!verified || verified.email !== order.customerEmail.toLowerCase()) {
    return {
      authorized: false,
      status: 403,
      error: "Forbidden: Invalid or expired order receipt token",
    };
  }

  return { authorized: true, actor: "guest_receipt" };
}
