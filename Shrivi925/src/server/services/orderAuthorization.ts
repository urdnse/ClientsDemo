/**
 * SHRIVI Order & Payment Access Authorization Helper
 *
 * Ensures consistent customer/admin/guest-receipt ownership checks across order lookup
 * and payment lifecycle endpoints.
 */

import { verifyOrderReceiptToken } from "../auth/tokens";
import {
  AuthenticatedUser,
  authenticateRequest,
  extractCookieValue,
  ORDER_RECEIPT_COOKIE_NAME,
  requireRole,
} from "../middleware/auth";

export type OrderAccessResult =
  | { authorized: true; actor: "admin" | "staff" | "customer" | "guest_receipt"; user?: AuthenticatedUser }
  | { authorized: false; status: 401 | 403; error: string };

export function authorizeOrderAccess(
  request: Request,
  order: { id: string; customerEmail: string },
  options: { allowAdmin?: boolean } = {}
): OrderAccessResult {
  const user = authenticateRequest(request);

  if (user) {
    if (options.allowAdmin !== false && requireRole(user, ["admin", "staff"])) {
      return { authorized: true, actor: user.role === "admin" ? "admin" : "staff", user };
    }

    if (user.email.toLowerCase() === order.customerEmail.toLowerCase()) {
      return { authorized: true, actor: "customer", user };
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
