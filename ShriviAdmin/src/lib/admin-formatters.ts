import type {
  AdminOrder,
  AdminOrderStatus,
  AdminProductStatus,
} from "@/lib/api-client";

export const ALLOWED_ORDER_TRANSITIONS: Record<
  AdminOrderStatus,
  readonly AdminOrderStatus[]
> = {
  pending: ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"],
  confirmed: ["confirmed", "processing", "shipped", "delivered", "cancelled"],
  processing: ["processing", "shipped", "delivered", "cancelled"],
  shipped: ["shipped", "delivered"],
  delivered: ["delivered"],
  cancelled: [],
};

export const ORDER_STATUS_LABELS: Record<AdminOrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function getOrderStatusBadgeClass(status: string): string {
  switch (status.toLowerCase()) {
    case "delivered":
      return "bg-emerald-950/80 text-emerald-300";
    case "shipped":
      return "bg-sky-950/80 text-sky-300";
    case "confirmed":
      return "bg-primary/20 text-primary";
    case "processing":
      return "bg-secondary-container/60 text-secondary";
    case "cancelled":
      return "bg-rose-950/80 text-rose-300";
    default:
      return "bg-amber-950/80 text-amber-300";
  }
}

export function getProductStatusLabel(status: AdminProductStatus): string {
  switch (status) {
    case "active":
      return "Active";
    case "draft":
      return "Draft";
    case "archived":
      return "Archived";
  }
}

export function getProductStatusBadgeClass(status: AdminProductStatus): string {
  switch (status) {
    case "active":
      return "bg-emerald-950/80 text-emerald-300";
    case "draft":
      return "bg-surface-container-high text-outline";
    case "archived":
      return "bg-surface-container-highest text-outline";
  }
}

export function formatAdminDate(iso?: string): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount || 0).toLocaleString("en-IN")}`;
}

export interface RevenueBucket {
  label: string;
  revenue: number;
}

export function isSafeAdminImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  if (/[\x00-\x1f\s]/.test(trimmed)) return false;

  if (trimmed.startsWith("/")) {
    return (
      !trimmed.startsWith("//") &&
      !trimmed.includes("\\") &&
      !trimmed.includes("..")
    );
  }

  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.toLowerCase() === "res.cloudinary.com" &&
      /^\/[a-z0-9_-]+\/image\/upload\/.+/i.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

export function isRevenueEligibleOrder(
  order: Pick<AdminOrder, "orderStatus" | "paymentStatus">
): boolean {
  return (
    order.orderStatus !== "cancelled" &&
    order.paymentStatus !== "failed" &&
    order.paymentStatus !== "refunded"
  );
}

export function buildDailyRevenueSeries(
  orders: AdminOrder[],
  bucketCount = 7
): RevenueBucket[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const buckets: RevenueBucket[] = [];
  const totalsByDay = new Map<string, number>();

  for (const order of orders) {
    if (!isRevenueEligibleOrder(order)) continue;
    const d = new Date(order.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    totalsByDay.set(key, (totalsByDay.get(key) || 0) + (order.totalAmount || 0));
  }

  for (let offset = bucketCount - 1; offset >= 0; offset--) {
    const day = new Date(today);
    day.setDate(today.getDate() - offset);
    const key = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
    buckets.push({
      label:
        offset === 0
          ? "Today"
          : day.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      revenue: totalsByDay.get(key) || 0,
    });
  }

  return buckets;
}

export function isSafeHttpsTrackingUrl(raw?: string): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500 || /[\u0000-\u001F\u007F\s]/.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "https:" &&
      Boolean(parsed.hostname) &&
      parsed.hostname.includes(".") &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

export function isPlaceholderTrackingUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const host = new URL(raw.trim()).hostname.toLowerCase();
    return (
      host === "example.com" ||
      host.endsWith(".example.com") ||
      host === "example.org" ||
      host.endsWith(".example.org") ||
      host === "example.net" ||
      host.endsWith(".example.net") ||
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host === "127.0.0.1" ||
      host.endsWith(".example") ||
      host.endsWith(".invalid") ||
      host.endsWith(".test")
    );
  } catch {
    return false;
  }
}

export function validateCourierFormInput(input: {
  courierName: string;
  trackingNumber: string;
  trackingUrl?: string;
}):
  | {
      valid: true;
      courier?: { name: string; trackingNumber: string; trackingUrl?: string };
    }
  | { valid: false; error: string } {
  const nameRaw = input.courierName;
  const trackingRaw = input.trackingNumber;
  const urlRaw = input.trackingUrl || "";

  const name = nameRaw.trim();
  const trackingNumber = trackingRaw.trim();
  const trackingUrl = urlRaw.trim();

  if (!name && !trackingNumber && !trackingUrl) {
    return { valid: true, courier: undefined };
  }

  if (/[\u0000-\u001F\u007F]/.test(nameRaw) || name.length < 2 || name.length > 80) {
    return { valid: false, error: "Courier name must be 2-80 characters." };
  }

  if (
    /[\u0000-\u001F\u007F]/.test(trackingRaw) ||
    trackingNumber.length < 3 ||
    trackingNumber.length > 64 ||
    /[<>]/.test(trackingNumber)
  ) {
    return {
      valid: false,
      error: "Tracking number must be 3-64 valid characters.",
    };
  }

  if (trackingUrl && !isSafeHttpsTrackingUrl(trackingUrl)) {
    return {
      valid: false,
      error: "Tracking URL must be a valid https:// link.",
    };
  }

  return {
    valid: true,
    courier: {
      name,
      trackingNumber,
      ...(trackingUrl ? { trackingUrl } : {}),
    },
  };
}
