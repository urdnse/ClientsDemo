import { OrderService } from "@/server/services/orderService";
import { validateOrderListQuery } from "@/server/validation/apiValidation";
import { assertJwtConfigured, generateOrderReceiptToken } from "@/server/auth/tokens";
import {
  buildRateLimitErrorResponse,
  buildScopedRateLimitKey,
  checkoutRateLimiter,
  extractTrustedClientIp,
} from "@/server/security/rateLimiter";
import {
  extractAuthToken,
  hasAdminAuthAttempt,
  requireServerAdminAuth,
  requireServerCustomerAuth,
} from "@/server/middleware/auth";
import {
  attachOrderReceiptCookie,
  handleOptions,
  jsonResponse,
  safeApiError,
} from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  try {
    if (hasAdminAuthAttempt(request)) {
      const adminAuth = await requireServerAdminAuth(request, "orders:read");
      if (!adminAuth.authorized) {
        return jsonResponse({ success: false, error: adminAuth.error }, adminAuth.status, request);
      }

      const queryCheck = validateOrderListQuery(new URL(request.url).searchParams);
      if (!queryCheck.valid) {
        return jsonResponse({ success: false, error: queryCheck.error }, queryCheck.status, request);
      }

      const result = await OrderService.listAdminOrders(queryCheck.data);
      return jsonResponse(
        {
          success: true,
          data: result.orders,
          meta: {
            total: result.total,
            page: result.page,
            limit: result.limit,
            totalPages: result.totalPages,
            shippingSummary: result.shippingSummary,
          },
        },
        200,
        request
      );
    }

    const customerToken = extractAuthToken(request);
    if (customerToken) {
      const customerAuth = await requireServerCustomerAuth(request);
      if (!customerAuth.authorized) {
        return jsonResponse(
          { success: false, error: customerAuth.error },
          customerAuth.status,
          request
        );
      }

      const customerOrders = await OrderService.listCustomerOrders({
        userId: customerAuth.user.userId,
        authProvider: customerAuth.user.authProvider,
        email: customerAuth.user.email,
      });
      return jsonResponse(
        {
          success: true,
          data: customerOrders,
          meta: { total: customerOrders.length },
        },
        200,
        request
      );
    }

    return jsonResponse(
      { success: false, error: "Unauthorized: Please provide bearer token" },
      401,
      request
    );
  } catch (error) {
    return safeApiError("GET /api/v1/orders", error, "Failed to load orders", 500, request);
  }
}

export async function POST(request: Request) {
  try {
    assertJwtConfigured();
    const ip = extractTrustedClientIp(request);
    const ipRate = await checkoutRateLimiter.check(
      buildScopedRateLimitKey("checkout:ip", ["ip", ip]),
      15,
      15 * 60 * 1000
    );
    if (!ipRate.allowed) {
      return buildRateLimitErrorResponse(
        ipRate,
        `Too many checkout attempts. Please try again in ${ipRate.retryAfterSeconds} seconds.`,
        request
      );
    }

    let authUser = null;
    if (extractAuthToken(request)) {
      const customerAuth = await requireServerCustomerAuth(request);
      if (!customerAuth.authorized) {
        return jsonResponse(
          { success: false, error: customerAuth.error },
          customerAuth.status,
          request
        );
      }
      authUser = customerAuth.user;
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonResponse({ success: false, error: "Invalid order request payload" }, 400, request);
    }

    const checkoutRateKey = authUser
      ? buildScopedRateLimitKey("checkout:user", ["user", authUser.userId])
      : typeof (body as { customer?: { email?: unknown } }).customer?.email === "string"
        ? buildScopedRateLimitKey("checkout:email", [
            "email",
            (body as { customer: { email: string } }).customer.email,
          ])
        : null;

    if (checkoutRateKey) {
      const identityRate = await checkoutRateLimiter.check(
        checkoutRateKey,
        10,
        15 * 60 * 1000
      );
      if (!identityRate.allowed) {
        return buildRateLimitErrorResponse(
          identityRate,
          `Too many checkout attempts. Please try again in ${identityRate.retryAfterSeconds} seconds.`,
          request
        );
      }
    }

    // Enforce authenticated customer identity when signed in so orders bind strictly to the verified user
    // and never trust any client-supplied authentication flags.
    const payload = authUser
      ? {
          ...body,
          isAuthenticatedCheckout: true,
          authenticatedUserId: authUser.userId,
          authenticatedCustomerId: authUser.customerId,
          customer: {
            ...body?.customer,
            email: authUser.email,
            name: body?.customer?.name || authUser.name,
          },
        }
      : {
          ...body,
          isAuthenticatedCheckout: false,
        };

    const result = await OrderService.createOrder(payload);

    if (result.error || !result.order) {
      return jsonResponse(
        { success: false, error: result.error || "Order placement failed" },
        result.status || 400,
        request
      );
    }

    const receiptToken = generateOrderReceiptToken(
      result.order.id,
      result.order.customer.email
    );

    const response = jsonResponse(
      {
        success: true,
        message: "Order placed successfully",
        data: result.order,
        receiptToken,
      },
      201,
      request
    );
    return attachOrderReceiptCookie(response, receiptToken, request);
  } catch (error) {
    return safeApiError("POST /api/v1/orders", error, "Order placement failed", 500, request);
  }
}
