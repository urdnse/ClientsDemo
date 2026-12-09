/**
 * SHRIVI Read-Only Admin Payments Ledger Service
 *
 * Queries PaymentTransaction and Order payment records using strict Prisma select
 * projections so sensitive gateway signatures, raw webhook payloads, internal
 * deduplication keys, and unnecessary customer PII are never fetched or exposed.
 */

import { Prisma } from "@prisma/client";
import { prisma } from "../db/prisma";
import type {
  PaymentLedgerGatewayFilter,
  PaymentLedgerStatusFilter,
} from "../validation/apiValidation";
import type { PaymentStatus } from "../types/api";

/**
 * Explicit safe projection for PaymentTransaction.
 * Never selects gatewaySignature, rawPayload, or webhookEventId.
 */
export const PAYMENT_TX_LEDGER_SELECT = {
  id: true,
  orderId: true,
  gateway: true,
  gatewayOrderId: true,
  gatewayPaymentId: true,
  amount: true,
  currency: true,
  status: true,
  createdAt: true,
  order: {
    select: {
      id: true,
      customerName: true,
      paymentMethod: true,
      paymentStatus: true,
      orderStatus: true,
      totalAmount: true,
      createdAt: true,
      updatedAt: true,
    },
  },
} as const satisfies Prisma.PaymentTransactionSelect;

/**
 * Explicit safe projection for Order records without gateway transactions (e.g. COD).
 * Never selects razorpayOrderId, customerEmail, customerPhone, shipping address, or notes.
 */
export const ORDER_PAYMENT_LEDGER_SELECT = {
  id: true,
  customerName: true,
  paymentMethod: true,
  paymentStatus: true,
  paymentId: true,
  orderStatus: true,
  totalAmount: true,
  createdAt: true,
  updatedAt: true,
} as const satisfies Prisma.OrderSelect;

export interface PaymentLedgerEntry {
  id: string;
  recordType: "GATEWAY_TRANSACTION" | "ORDER_PAYMENT";
  transactionId: string | null;
  orderId: string;
  customerName: string;
  gateway: string;
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  amount: number;
  currency: string;
  transactionStatus: string | null;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  orderStatus: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentLedgerSummary {
  totalPaidAmount: number;
  paidOrdersCount: number;
  totalPendingAmount: number;
  pendingOrdersCount: number;
  failedCount: number;
  refundedAmount: number;
  refundedCount: number;
  codOrdersCount: number;
  gatewayTransactionsCount: number;
}

export interface PaymentLedgerFilters {
  search?: string;
  status?: PaymentLedgerStatusFilter;
  gateway?: PaymentLedgerGatewayFilter;
  dateFrom?: Date;
  dateTo?: Date;
  page: number;
  limit: number;
}

export interface PaymentLedgerResult {
  items: PaymentLedgerEntry[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: PaymentLedgerSummary;
}

type PaymentTxRow = Prisma.PaymentTransactionGetPayload<{
  select: typeof PAYMENT_TX_LEDGER_SELECT;
}>;

type OrderPaymentRow = Prisma.OrderGetPayload<{
  select: typeof ORDER_PAYMENT_LEDGER_SELECT;
}>;

function isCodMethod(paymentMethod: string): boolean {
  const lower = paymentMethod.toLowerCase();
  return lower.includes("cash on delivery") || /\bcod\b/.test(lower);
}

function buildDateRangeFilter(
  dateFrom?: Date,
  dateTo?: Date
): Prisma.DateTimeFilter | undefined {
  if (!dateFrom && !dateTo) return undefined;
  return {
    ...(dateFrom ? { gte: dateFrom } : {}),
    ...(dateTo ? { lte: dateTo } : {}),
  };
}

function mapTransactionToLedger(row: PaymentTxRow): PaymentLedgerEntry {
  return {
    id: row.id,
    recordType: "GATEWAY_TRANSACTION",
    transactionId: row.id,
    orderId: row.orderId,
    customerName: row.order.customerName,
    gateway: row.gateway,
    gatewayOrderId: row.gatewayOrderId ?? null,
    gatewayPaymentId: row.gatewayPaymentId ?? null,
    amount: row.amount,
    currency: row.currency,
    transactionStatus: row.status,
    paymentStatus: row.order.paymentStatus.toLowerCase() as PaymentStatus,
    paymentMethod: row.order.paymentMethod,
    orderStatus: row.order.orderStatus.toLowerCase(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.order.updatedAt.toISOString(),
  };
}

function mapOrderToLedger(row: OrderPaymentRow): PaymentLedgerEntry {
  return {
    id: `order_${row.id}`,
    recordType: "ORDER_PAYMENT",
    transactionId: null,
    orderId: row.id,
    customerName: row.customerName,
    gateway: isCodMethod(row.paymentMethod) ? "COD" : "NONE",
    gatewayOrderId: null,
    gatewayPaymentId: row.paymentId ?? null,
    amount: row.totalAmount,
    currency: "INR",
    transactionStatus: null,
    paymentStatus: row.paymentStatus.toLowerCase() as PaymentStatus,
    paymentMethod: row.paymentMethod,
    orderStatus: row.orderStatus.toLowerCase(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class PaymentLedgerService {
  public static async listPayments(
    filters: PaymentLedgerFilters
  ): Promise<PaymentLedgerResult> {
    const dateRange = buildDateRangeFilter(filters.dateFrom, filters.dateTo);
    const includeGatewayTransactions =
      filters.gateway === undefined ||
      filters.gateway === "RAZORPAY" ||
      filters.gateway === "COD";
    const includeOrderFallback =
      (filters.gateway === undefined ||
        filters.gateway === "COD" ||
        filters.gateway === "NONE") &&
      filters.status !== "created";

    const txWhere: Prisma.PaymentTransactionWhereInput = {};
    if (filters.gateway === "RAZORPAY" || filters.gateway === "COD") {
      txWhere.gateway = filters.gateway;
    }
    if (dateRange) {
      txWhere.createdAt = dateRange;
    }
    if (filters.search) {
      txWhere.OR = [
        { id: { contains: filters.search, mode: "insensitive" } },
        { orderId: { contains: filters.search, mode: "insensitive" } },
        { gatewayOrderId: { contains: filters.search, mode: "insensitive" } },
        { gatewayPaymentId: { contains: filters.search, mode: "insensitive" } },
        { order: { customerName: { contains: filters.search, mode: "insensitive" } } },
      ];
    }
    if (filters.status === "paid" || filters.status === "success") {
      txWhere.status = "SUCCESS";
    } else if (filters.status === "created") {
      txWhere.status = "CREATED";
    } else if (filters.status === "pending") {
      txWhere.status = "CREATED";
      txWhere.order = { paymentStatus: "PENDING" };
    } else if (filters.status === "failed") {
      txWhere.status = { startsWith: "FAILED" };
    } else if (filters.status === "refunded") {
      txWhere.OR = [
        ...(txWhere.OR ? [{ AND: [{ OR: txWhere.OR }] }] : []),
        { status: "REFUNDED" },
        { order: { paymentStatus: "REFUNDED" } },
      ];
      // Preserve search constraint cleanly alongside refunded OR filter
      if (filters.search) {
        txWhere.AND = [
          {
            OR: [
              { id: { contains: filters.search, mode: "insensitive" } },
              { orderId: { contains: filters.search, mode: "insensitive" } },
              { gatewayOrderId: { contains: filters.search, mode: "insensitive" } },
              { gatewayPaymentId: { contains: filters.search, mode: "insensitive" } },
              { order: { customerName: { contains: filters.search, mode: "insensitive" } } },
            ],
          },
          {
            OR: [{ status: "REFUNDED" }, { order: { paymentStatus: "REFUNDED" } }],
          },
        ];
        delete txWhere.OR;
      }
    }

    const codMatch: Prisma.OrderWhereInput = {
      OR: [
        { paymentMethod: { contains: "Cash on Delivery", mode: "insensitive" } },
        { paymentMethod: { contains: "COD", mode: "insensitive" } },
      ],
    };

    const orderWhere: Prisma.OrderWhereInput = {
      transactions: { none: {} },
    };
    if (dateRange) {
      orderWhere.createdAt = dateRange;
    }

    const orderAndClauses: Prisma.OrderWhereInput[] = [];
    if (filters.gateway === "COD") {
      orderAndClauses.push(codMatch);
    } else if (filters.gateway === "NONE") {
      orderAndClauses.push({ NOT: codMatch });
    }
    if (filters.search) {
      orderAndClauses.push({
        OR: [
          { id: { contains: filters.search, mode: "insensitive" } },
          { paymentId: { contains: filters.search, mode: "insensitive" } },
          { customerName: { contains: filters.search, mode: "insensitive" } },
        ],
      });
    }
    if (orderAndClauses.length > 0) {
      orderWhere.AND = orderAndClauses;
    }

    if (filters.status === "paid" || filters.status === "success") {
      orderWhere.paymentStatus = "PAID";
    } else if (filters.status === "pending") {
      orderWhere.paymentStatus = "PENDING";
    } else if (filters.status === "failed") {
      orderWhere.paymentStatus = "FAILED";
    } else if (filters.status === "refunded") {
      orderWhere.paymentStatus = "REFUNDED";
    }

    const skip = (filters.page - 1) * filters.limit;
    const windowSize = skip + filters.limit;

    const [
      txCount,
      txRows,
      orderCount,
      orderRows,
      orderSummaryGroups,
      codOrdersCount,
      gatewayTransactionsCount,
    ] = await Promise.all([
      includeGatewayTransactions
        ? prisma.paymentTransaction.count({ where: txWhere })
        : Promise.resolve(0),
      includeGatewayTransactions
        ? prisma.paymentTransaction.findMany({
            where: txWhere,
            select: PAYMENT_TX_LEDGER_SELECT,
            orderBy: { createdAt: "desc" },
            take: windowSize,
          })
        : Promise.resolve([] as PaymentTxRow[]),
      includeOrderFallback
        ? prisma.order.count({ where: orderWhere })
        : Promise.resolve(0),
      includeOrderFallback
        ? prisma.order.findMany({
            where: orderWhere,
            select: ORDER_PAYMENT_LEDGER_SELECT,
            orderBy: { createdAt: "desc" },
            take: windowSize,
          })
        : Promise.resolve([] as OrderPaymentRow[]),
      prisma.order.groupBy({
        by: ["paymentStatus"],
        where: { orderStatus: { not: "CANCELLED" } },
        _sum: { totalAmount: true },
        _count: { _all: true },
      }),
      prisma.order.count({
        where: {
          orderStatus: { not: "CANCELLED" },
          ...codMatch,
        },
      }),
      prisma.paymentTransaction.count(),
    ]);

    const merged = [
      ...txRows.map(mapTransactionToLedger),
      ...orderRows.map(mapOrderToLedger),
    ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    const items = merged.slice(skip, skip + filters.limit);
    const total = txCount + orderCount;
    const totalPages = Math.max(1, Math.ceil(total / filters.limit));

    let totalPaidAmount = 0;
    let paidOrdersCount = 0;
    let totalPendingAmount = 0;
    let pendingOrdersCount = 0;
    let failedCount = 0;
    let refundedAmount = 0;
    let refundedCount = 0;

    for (const grp of orderSummaryGroups) {
      const sum = grp._sum.totalAmount || 0;
      const cnt = grp._count._all;
      if (grp.paymentStatus === "PAID") {
        totalPaidAmount += sum;
        paidOrdersCount += cnt;
      } else if (grp.paymentStatus === "PENDING") {
        totalPendingAmount += sum;
        pendingOrdersCount += cnt;
      } else if (grp.paymentStatus === "FAILED") {
        failedCount += cnt;
      } else if (grp.paymentStatus === "REFUNDED") {
        refundedAmount += sum;
        refundedCount += cnt;
      }
    }

    return {
      items,
      total,
      page: filters.page,
      limit: filters.limit,
      totalPages,
      summary: {
        totalPaidAmount,
        paidOrdersCount,
        totalPendingAmount,
        pendingOrdersCount,
        failedCount,
        refundedAmount,
        refundedCount,
        codOrdersCount,
        gatewayTransactionsCount,
      },
    };
  }
}
