/**
 * SHRIVI Admin Panel - Authenticated API Client
 *
 * Uses same-origin HttpOnly cookie BFF routes (/api/admin/*) for authentication
 * and admin API operations without storing or exposing JWT tokens in browser JS.
 */

import type { AdminPermission, AdminRole } from "./permissions";

export interface AdminShippingSummary {
  totalOrders: number;
  awaitingDispatch: number;
  inTransit: number;
  delivered: number;
  cancelled: number;
  withCourierCount: number;
  carriers: Array<{ name: string; count: number }>;
}

export interface AdminPaymentLedgerEntry {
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
  paymentStatus: AdminPaymentStatus;
  paymentMethod: string;
  orderStatus: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPaymentLedgerSummary {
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

export type AdminAnalyticsRange = "7d" | "30d" | "90d" | "all";

export interface AdminAnalyticsReport {
  period: {
    range: AdminAnalyticsRange;
    timezone: "UTC";
    from: string | null;
    to: string;
  };
  revenue: {
    grossRevenue: number;
    paidRevenue: number;
    pendingPaymentAmount: number;
    refundedAmount: number;
    averageOrderValue: number;
    revenueOrderCount: number;
    definitionNote: string;
  };
  orders: {
    totalOrders: number;
    successfulOrders: number;
    pendingOrders: number;
    failedOrders: number;
    cancelledOrders: number;
    deliveredOrders: number;
    cancellationRate: number;
  };
  trends: Array<{
    date: string;
    label: string;
    orders: number;
    cancelledOrders: number;
    grossRevenue: number;
    paidRevenue: number;
  }>;
  products: {
    topProducts: Array<{
      productId: string | null;
      slug: string | null;
      name: string;
      categorySlug: string | null;
      categoryName: string;
      unitsSold: number;
      revenue: number;
      currentStock: number | null;
    }>;
    categoryPerformance: Array<{
      categorySlug: string;
      categoryName: string;
      isActive: boolean;
      unitsSold: number;
      revenue: number;
      sharePercent: number;
    }>;
    totalUnitsSold: number;
    inventorySummary: {
      totalCatalogProducts: number;
      activeProducts: number;
      totalStockUnits: number;
      lowStockCount: number;
      outOfStockCount: number;
    };
  };
  customers: {
    totalCustomers: number;
    newCustomersInPeriod: number;
    orderingCustomersInPeriod: number;
    repeatCustomersInPeriod: number;
    repeatCustomerRate: number;
    repeatRateDefinition: string;
  };
  payments: {
    methodDistribution: Array<{
      label: string;
      count: number;
      amount: number;
      sharePercent: number;
    }>;
    statusDistribution: Array<{
      label: string;
      count: number;
      amount: number;
      sharePercent: number;
    }>;
    gatewayTransactions: Array<{
      gateway: string;
      status: string;
      count: number;
      amount: number;
    }>;
    coupons: {
      activeCatalogCoupons: number;
      discountedOrdersCount: number;
      totalDiscountGranted: number;
      topCoupons: Array<{
        code: string;
        ordersCount: number;
        totalDiscount: number;
        revenueGenerated: number;
      }>;
    };
  };
  telemetryNote: string;
}

export interface AdminSettingsData {
  store: {
    brandName: string;
    supportEmail: string;
    currency: string;
    gstRatePercent: number;
    shippingPolicy: string;
    legalEntityName: string | null;
    gstin: string | null;
    flagshipAddress: string | null;
    persistedInDatabase: boolean;
    unavailableNotice: string;
  };
  system: {
    environment: string;
    databaseReady: boolean;
    activeAdminSessions: number;
    yourActiveSessions: number;
    checkedAt: string;
  };
  integrations: {
    razorpayConfigured: boolean;
    razorpayWebhookConfigured: boolean;
    cloudinaryConfigured: boolean;
    jwtSecretConfigured: boolean;
  };
  account: {
    id: string;
    name: string;
    email: string;
    role: AdminRole;
    passwordUpdatedAt: string | null;
  };
}

export interface AdminPasswordChangeResult {
  passwordUpdated: boolean;
  currentSessionPreserved: boolean;
  revokedOtherSessionsCount: number;
}

export interface AdminCustomerSummary {
  totalCustomers: number;
  repeatCustomers: number;
  activeCustomers: number;
  avgSpend: number;
}

export interface ApiResult<T> {
  success: boolean;
  status?: number;
  data?: T;
  error?: string;
  message?: string;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    shippingSummary?: AdminShippingSummary;
    customerSummary?: AdminCustomerSummary;
    summary?: AdminPaymentLedgerSummary;
  };
}

export interface AuthUserSummary {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  phone?: string;
  createdAt?: string;
}

export type AdminProductStatus = "active" | "draft" | "archived";

export interface AdminProductSpecifications {
  metal?: string;
  purity?: string;
  plating?: string;
  weight?: string;
  stone?: string;
  hallmark?: string;
  seoTitle?: string;
  seoDescription?: string;
  verificationNotes?: string;
}

export type AdminBulkImportBatchStatus =
  | "UPLOADED"
  | "VALIDATING"
  | "READY"
  | "IMPORTING"
  | "PARTIALLY_COMPLETED"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export type AdminBulkImportItemStatus =
  | "PENDING"
  | "READY"
  | "INVALID"
  | "SKIPPED"
  | "UPLOADING_IMAGES"
  | "IMPORTED"
  | "FAILED";

export type AdminBulkImportMode = "CREATE_ONLY" | "CREATE_OR_UPDATE";

export interface AdminBulkImportRegisterAssetInput {
  originalFilename: string;
  excludedOnly?: boolean;
  mimeType?: string;
  byteSize?: number;
  width?: number | null;
  height?: number | null;
  sha256?: string | null;
  folder?: AdminUploadFolder;
  publicId?: string;
  version?: number;
  signature?: string;
  resourceType?: string;
  secureUrl?: string;
  format?: string;
  bytes?: number;
  uploadGrantToken?: string;
}

export interface AdminBulkImportColumnMapping {
  sku?: string;
  name?: string;
  category?: string;
  description?: string;
  price?: string;
  seoTitle?: string;
  seoDescription?: string;
  mainImageNumber?: string;
  galleryImageNumbers?: string;
  imageFiles?: string;
  verificationNotes?: string;
}

export interface AdminBulkImportAsset {
  id: string;
  batchId: string;
  originalFilename: string;
  safeFilename: string;
  imageIndex: number | null;
  mimeType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
  sha256: string;
  uploadStatus: string;
  cloudinaryUrl: string | null;
  cloudinaryPublicId: string | null;
  uploadAdapter: string | null;
  uploadError: string | null;
  isExcluded: boolean;
  excludedReason: string | null;
  previewUrl: string;
  createdAt: string;
}

export interface AdminBulkImportItem {
  id: string;
  batchId: string;
  rowNumber: number;
  sku: string;
  name: string;
  categoryInput: string;
  categorySlug: string | null;
  description: string;
  price: number | null;
  seoTitle: string | null;
  seoDescription: string | null;
  verificationNotes: string | null;
  mainImageRef: string | null;
  galleryImageRefs: string[];
  matchedMainAssetId: string | null;
  matchedGalleryIds: string[];
  candidateAssetIds: string[];
  matchConfidence: string | null;
  status: AdminBulkImportItemStatus;
  skip: boolean;
  allowUpdateExisting: boolean;
  validationErrors: string[];
  validationWarnings: string[];
  createdProductId: string | null;
  importAction: string | null;
  importError: string | null;
  existingProductId?: string | null;
  existingProductName?: string | null;
}

export interface AdminBulkImportBatchSummary {
  id: string;
  catalogueFilename: string;
  imageArchiveName: string | null;
  status: AdminBulkImportBatchStatus;
  importMode: AdminBulkImportMode;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  skippedRows: number;
  importedRows: number;
  failedRows: number;
  createdByUserId: string;
  createdByEmail: string;
  columnMapping: AdminBulkImportColumnMapping;
  detectedHeaders: string[];
  createdCountEstimate: number;
  updatedCountEstimate: number;
  uniqueSkuCount: number;
  imagesReadyCount: number;
  cloudinaryConfigured: boolean;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface AdminBulkImportBatchDetail {
  batch: AdminBulkImportBatchSummary;
  items: AdminBulkImportItem[];
  assets: AdminBulkImportAsset[];
  categories: Array<{ slug: string; name: string; isActive: boolean }>;
  imageIndex: Array<{
    imageNumber: number;
    filename: string;
    catalogUse: string;
    visualIdentification: string;
    isExcluded: boolean;
    excludedReason: string | null;
  }>;
  warnings?: string[];
}

export interface AdminBulkImportDashboardStats {
  totalBatches: number;
  productsImported: number;
  productsAwaitingReview: number;
  productsWithValidationErrors: number;
  lastImportAt: string | null;
}

export interface AdminBulkImportDashboardData {
  stats: AdminBulkImportDashboardStats;
  batches: AdminBulkImportBatchSummary[];
}

export interface AdminBulkImportItemUpdateInput {
  sku?: string;
  name?: string;
  category?: string;
  description?: string;
  price?: number | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  verificationNotes?: string | null;
  matchedMainAssetId?: string | null;
  matchedGalleryIds?: string[];
  skip?: boolean;
  allowUpdateExisting?: boolean;
}

export interface AdminSilverRateConfig {
  rate: number;
  purity: string;
  unit: string;
  source: string;
  updatedBy?: string;
  updatedAt: string;
}

export interface AdminSilverPricePreview {
  sellingPrice: number;
  defaultPrice: number;
  dynamicPriceApplied: boolean;
  matchSilverPrice: boolean;
  currentSilverRate: number | null;
  referenceSilverRate: number | null;
  adjustmentPercent: number;
  explanation: string;
}

export interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  category: string;
  collection?: string;
  badge?: string;
  price: number;
  defaultPrice?: number;
  originalPrice: number;
  matchSilverPrice?: boolean;
  referenceSilverRate?: number | null;
  dynamicPriceApplied?: boolean;
  stock: number;
  sku: string;
  image: string;
  secondaryImage?: string;
  gallery: string[];
  description: string;
  specifications: AdminProductSpecifications;
  finishOptions: string[];
  sizeOptions: string[];
  status: AdminProductStatus;
  isNewArrival?: boolean;
  isBestseller?: boolean;
  rating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProductCreateInput {
  name: string;
  slug?: string;
  category: string;
  collection?: string;
  badge?: string;
  price: number;
  originalPrice?: number;
  matchSilverPrice?: boolean;
  referenceSilverRate?: number | null;
  stock: number;
  sku?: string;
  image?: string;
  secondaryImage?: string;
  gallery?: string[];
  description?: string;
  specifications?: AdminProductSpecifications;
  finishOptions?: string[];
  sizeOptions?: string[];
  status?: AdminProductStatus;
  isNewArrival?: boolean;
  isBestseller?: boolean;
}

export type AdminProductUpdateInput = Partial<AdminProductCreateInput>;

export interface AdminProductDeleteResult {
  action: "deleted" | "archived";
  product?: AdminProduct;
}

export interface AdminCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  productCount: number;
  isActive: boolean;
}

export interface AdminCategoryCreateInput {
  name: string;
  slug?: string;
  description?: string;
  image?: string;
  isActive?: boolean;
}

export type AdminCategoryUpdateInput = Partial<AdminCategoryCreateInput>;

export interface AdminCategoryDeleteResult {
  action: "deleted";
  id: string;
  slug: string;
}

export interface AdminInventoryItem {
  productId: string;
  productName: string;
  sku: string;
  category: string;
  currentStock: number;
  lowStockThreshold: number;
  status: "in_stock" | "low_stock" | "out_of_stock";
  lastAdjustedAt: string;
}

export interface AdminInventorySummary {
  items: AdminInventoryItem[];
  stats: {
    totalProducts: number;
    totalUnits: number;
    inStockCount: number;
    lowStockCount: number;
    outOfStockCount: number;
  };
}

export type AdminOrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type AdminPaymentStatus = "paid" | "pending" | "failed" | "refunded";

export interface AdminOrderLineItem {
  productId: string;
  name: string;
  image: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  finish?: string;
  size?: string;
}

export interface AdminOrder {
  id: string;
  customer: {
    id?: string;
    name: string;
    email: string;
    phone: string;
  };
  items: AdminOrderLineItem[];
  shippingAddress: {
    name: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  subtotal: number;
  discount: number;
  tax: number;
  shippingFee: number;
  totalAmount: number;
  couponCode?: string;
  paymentStatus: AdminPaymentStatus;
  paymentMethod: string;
  paymentId?: string;
  orderStatus: AdminOrderStatus;
  courier?: {
    name: string;
    trackingNumber: string;
    trackingUrl?: string;
  };
  codAudit?: {
    transactionId: string;
    confirmedAt: string;
    confirmedByEmail?: string;
    confirmedByRole?: string;
  };
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  totalOrders: number;
  totalSpent: number;
  addresses: Array<{
    id: string;
    type: "home" | "work";
    isDefault: boolean;
    street: string;
    city: string;
    state: string;
    pincode: string;
  }>;
  latestOrderAddress?: {
    orderId: string;
    orderCreatedAt: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  } | null;
  status: "active" | "inactive";
  createdAt: string;
}

export interface AdminCoupon {
  id?: string;
  code: string;
  discountType: "flat" | "percentage";
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  isActive: boolean;
  validUntil: string;
  usedCount?: number;
  createdAt?: string;
}

export interface AdminCouponCreateInput {
  code: string;
  discountType: "flat" | "percentage";
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  isActive?: boolean;
  validUntil: string;
}

export type AdminCouponUpdateInput = Partial<Omit<AdminCouponCreateInput, "maxDiscount">> & {
  maxDiscount?: number | null;
};

export type AdminCouponDeleteResult =
  | { action: "deleted"; id: string; code: string }
  | { action: "deactivated"; coupon: AdminCoupon };

export type AdminUploadFolder = "shrivi/products" | "shrivi/categories";

export interface AdminUploadSignResult {
  cloudName: string;
  apiKey: string;
  uploadUrl: string;
  folder: AdminUploadFolder;
  allowedFormats: string;
  maxFileSizeBytes: number;
  timestamp: number;
  expiresAt: number;
  signature: string;
  uploadGrantToken: string;
}

export interface AdminUploadVerifyInput {
  folder: AdminUploadFolder;
  public_id: string;
  version: number;
  signature: string;
  resource_type: string;
  secure_url: string;
  format: string;
  bytes: number;
  uploadGrantToken: string;
}

export interface AdminUploadVerifyResult {
  verified: boolean;
  url: string;
  folder: AdminUploadFolder;
  publicId: string;
  format: string;
  bytes: number;
}

async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResult<T>> {
  try {
    if (!endpoint.startsWith("/api/admin/")) {
      return {
        success: false,
        status: 400,
        error: "Invalid endpoint: admin client requires same-origin /api/admin/ routes.",
      };
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-Client-Type": "shrivi-admin-portal",
      ...(options.headers as Record<string, string>),
    };

    const res = await fetch(endpoint, {
      ...options,
      credentials: "include",
      headers,
    });

    const json = (await res.json().catch(() => null)) as ApiResult<T> | null;
    if (!json) {
      return {
        success: false,
        status: res.status,
        error: `Unexpected server response (${res.status})`,
      };
    }

    return {
      ...json,
      status: res.status,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Network request failed",
    };
  }
}

async function apiUploadForm<T>(
  endpoint: string,
  formData: FormData
): Promise<ApiResult<T>> {
  try {
    if (!endpoint.startsWith("/api/admin/")) {
      return {
        success: false,
        status: 400,
        error: "Invalid endpoint: admin client requires same-origin /api/admin/ routes.",
      };
    }

    const res = await fetch(endpoint, {
      method: "POST",
      credentials: "include",
      headers: {
        "X-Client-Type": "shrivi-admin-portal",
      },
      body: formData,
    });

    const json = (await res.json().catch(() => null)) as ApiResult<T> | null;
    if (!json) {
      return {
        success: false,
        status: res.status,
        error: `Unexpected server response (${res.status})`,
      };
    }

    return {
      ...json,
      status: res.status,
    };
  } catch (err) {
    return {
      success: false,
      status: 500,
      error: err instanceof Error ? err.message : "Network upload failed",
    };
  }
}

export const adminApi = {
  auth: {
    login: (credentials: { email: string; password: string }) =>
      apiFetch<{
        user: AuthUserSummary;
        permissions: AdminPermission[];
      }>("/api/admin/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      }),
    me: () =>
      apiFetch<{
        user: AuthUserSummary;
        permissions: AdminPermission[];
      }>("/api/admin/auth/me"),
    logout: () =>
      apiFetch<null>("/api/admin/auth/logout", {
        method: "POST",
      }),
    changePassword: (input: {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    }) =>
      apiFetch<AdminPasswordChangeResult>("/api/admin/auth/change-password", {
        method: "POST",
        body: JSON.stringify(input),
      }),
  },

  products: {
    list: (params?: {
      category?: string;
      search?: string;
      status?: string;
      page?: number;
      limit?: number;
    }) => {
      const qs = new URLSearchParams();
      if (params?.category) qs.set("category", params.category);
      if (params?.search) qs.set("search", params.search);
      if (params?.status) qs.set("status", params.status);
      if (params?.page !== undefined) qs.set("page", String(params.page));
      if (params?.limit !== undefined) qs.set("limit", String(params.limit));
      const str = qs.toString();
      return apiFetch<AdminProduct[]>(`/api/admin/products${str ? `?${str}` : ""}`);
    },
    get: (id: string) =>
      apiFetch<AdminProduct>(`/api/admin/products/${encodeURIComponent(id)}`),
    create: (product: AdminProductCreateInput) =>
      apiFetch<AdminProduct>("/api/admin/products", {
        method: "POST",
        body: JSON.stringify(product),
      }),
    update: (id: string, updates: AdminProductUpdateInput) =>
      apiFetch<AdminProduct>(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(updates),
      }),
    delete: (id: string) =>
      apiFetch<AdminProductDeleteResult>(
        `/api/admin/products/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      ),
  },

  categories: {
    list: () => apiFetch<AdminCategory[]>("/api/admin/categories"),
    get: (id: string) =>
      apiFetch<AdminCategory>(`/api/admin/categories/${encodeURIComponent(id)}`),
    create: (category: AdminCategoryCreateInput) =>
      apiFetch<AdminCategory>("/api/admin/categories", {
        method: "POST",
        body: JSON.stringify(category),
      }),
    update: (id: string, updates: AdminCategoryUpdateInput) =>
      apiFetch<AdminCategory>(`/api/admin/categories/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(updates),
      }),
    delete: (id: string) =>
      apiFetch<AdminCategoryDeleteResult>(
        `/api/admin/categories/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      ),
  },

  inventory: {
    getSummary: () => apiFetch<AdminInventorySummary>("/api/admin/inventory"),
    adjustStock: (productId: string, newStock: number, reason?: string) =>
      apiFetch<{
        productId: string;
        productName: string;
        sku: string;
        currentStock: number;
        status: "in_stock" | "low_stock" | "out_of_stock";
        updatedAt: string;
      }>("/api/admin/inventory", {
        method: "POST",
        body: JSON.stringify({ productId, newStock, reason }),
      }),
  },

  orders: {
    list: (params?: {
      status?: string;
      search?: string;
      page?: number;
      limit?: number;
    }) => {
      const qs = new URLSearchParams();
      if (params?.status) qs.set("status", params.status);
      if (params?.search) qs.set("search", params.search);
      if (params?.page !== undefined) qs.set("page", String(params.page));
      if (params?.limit !== undefined) qs.set("limit", String(params.limit));
      const str = qs.toString();
      return apiFetch<AdminOrder[]>(`/api/admin/orders${str ? `?${str}` : ""}`);
    },
    get: (id: string) =>
      apiFetch<AdminOrder>(`/api/admin/orders/${encodeURIComponent(id)}`),
    updateStatus: (
      id: string,
      status: AdminOrderStatus,
      courier?: { name: string; trackingNumber: string; trackingUrl?: string },
      options?: { clearTrackingUrl?: boolean; clearTracking?: boolean }
    ) =>
      apiFetch<AdminOrder>(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          ...(courier ? { courier } : {}),
          ...(options?.clearTrackingUrl ? { clearTrackingUrl: true } : {}),
          ...(options?.clearTracking ? { clearTracking: true } : {}),
        }),
      }),
    updateTracking: (
      id: string,
      payload: {
        status?: AdminOrderStatus;
        courier?: { name: string; trackingNumber: string; trackingUrl?: string };
        clearTrackingUrl?: boolean;
        clearTracking?: boolean;
      }
    ) =>
      apiFetch<AdminOrder>(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    confirmCodPayment: (id: string) =>
      apiFetch<AdminOrder>(
        `/api/admin/orders/${encodeURIComponent(id)}/confirm-cod-payment`,
        {
          method: "POST",
        }
      ),
  },

  customers: {
    list: (params?: {
      search?: string;
      tier?: "all" | "repeat" | "regular" | "new";
      page?: number;
      limit?: number;
    }) => {
      const qs = new URLSearchParams();
      if (params?.search) qs.set("search", params.search);
      if (params?.tier && params.tier !== "all") qs.set("tier", params.tier);
      if (params?.page !== undefined) qs.set("page", String(params.page));
      if (params?.limit !== undefined) qs.set("limit", String(params.limit));
      const str = qs.toString();
      return apiFetch<AdminCustomer[]>(
        `/api/admin/customers${str ? `?${str}` : ""}`
      );
    },
  },

  coupons: {
    list: (params?: {
      search?: string;
      status?: "active" | "inactive" | "all";
      page?: number;
      limit?: number;
    }) => {
      const qs = new URLSearchParams();
      if (params?.search) qs.set("search", params.search);
      if (params?.status) qs.set("status", params.status);
      if (params?.page !== undefined) qs.set("page", String(params.page));
      if (params?.limit !== undefined) qs.set("limit", String(params.limit));
      const str = qs.toString();
      return apiFetch<AdminCoupon[]>(`/api/admin/coupons${str ? `?${str}` : ""}`);
    },
    get: (idOrCode: string) =>
      apiFetch<AdminCoupon>(`/api/admin/coupons/${encodeURIComponent(idOrCode)}`),
    create: (coupon: AdminCouponCreateInput) =>
      apiFetch<AdminCoupon>("/api/admin/coupons", {
        method: "POST",
        body: JSON.stringify(coupon),
      }),
    update: (idOrCode: string, updates: AdminCouponUpdateInput) =>
      apiFetch<AdminCoupon>(`/api/admin/coupons/${encodeURIComponent(idOrCode)}`, {
        method: "PATCH",
        body: JSON.stringify(updates),
      }),
    delete: (idOrCode: string) =>
      apiFetch<AdminCouponDeleteResult>(
        `/api/admin/coupons/${encodeURIComponent(idOrCode)}`,
        {
          method: "DELETE",
        }
      ),
  },

  uploads: {
    sign: (input: {
      folder: AdminUploadFolder;
      mimeType: string;
      fileSize: number;
    }) =>
      apiFetch<AdminUploadSignResult>("/api/admin/uploads/sign", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    verify: (input: AdminUploadVerifyInput) =>
      apiFetch<AdminUploadVerifyResult>("/api/admin/uploads/verify", {
        method: "POST",
        body: JSON.stringify(input),
      }),
  },

  payments: {
    list: (params?: {
      search?: string;
      status?: string;
      gateway?: string;
      dateFrom?: string;
      dateTo?: string;
      page?: number;
      limit?: number;
    }) => {
      const qs = new URLSearchParams();
      if (params?.search) qs.set("search", params.search);
      if (params?.status) qs.set("status", params.status);
      if (params?.gateway) qs.set("gateway", params.gateway);
      if (params?.dateFrom) qs.set("dateFrom", params.dateFrom);
      if (params?.dateTo) qs.set("dateTo", params.dateTo);
      if (params?.page !== undefined) qs.set("page", String(params.page));
      if (params?.limit !== undefined) qs.set("limit", String(params.limit));
      const str = qs.toString();
      return apiFetch<AdminPaymentLedgerEntry[]>(
        `/api/admin/payments${str ? `?${str}` : ""}`
      );
    },
  },

  analytics: {
    get: (range: AdminAnalyticsRange = "30d") =>
      apiFetch<AdminAnalyticsReport>(
        `/api/admin/analytics?range=${encodeURIComponent(range)}`
      ),
  },

  settings: {
    get: () => apiFetch<AdminSettingsData>("/api/admin/settings"),
  },

  silverRate: {
    get: () => apiFetch<AdminSilverRateConfig | null>("/api/admin/silver-rate"),
    update: (input: {
      rate: number;
      purity: string;
      unit: string;
      source: string;
    }) =>
      apiFetch<AdminSilverRateConfig>("/api/admin/silver-rate", {
        method: "PUT",
        body: JSON.stringify(input),
      }),
    preview: (input: {
      defaultPrice: number;
      matchSilverPrice: boolean;
      referenceSilverRate?: number | null;
    }) =>
      apiFetch<AdminSilverPricePreview>("/api/admin/silver-rate/preview", {
        method: "POST",
        body: JSON.stringify(input),
      }),
  },

  bulkImport: {
    listBatches: () =>
      apiFetch<AdminBulkImportDashboardData>("/api/admin/bulk-import/batches"),
    createBatch: (input?: { catalogueFilename?: string; importMode?: AdminBulkImportMode }) =>
      apiFetch<AdminBulkImportBatchSummary>("/api/admin/bulk-import/batches", {
        method: "POST",
        body: JSON.stringify(input ?? {}),
      }),
    getBatch: (id: string) =>
      apiFetch<AdminBulkImportBatchDetail>(
        `/api/admin/bulk-import/batches/${encodeURIComponent(id)}`
      ),
    updateBatch: (id: string, input: { importMode?: AdminBulkImportMode }) =>
      apiFetch<AdminBulkImportBatchSummary>(
        `/api/admin/bulk-import/batches/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body: JSON.stringify(input),
        }
      ),
    deleteBatch: (id: string) =>
      apiFetch<AdminBulkImportBatchDetail>(
        `/api/admin/bulk-import/batches/${encodeURIComponent(id)}`,
        { method: "DELETE" }
      ),
    uploadCatalogue: (id: string, file: File) => {
      const formData = new FormData();
      formData.append("file", file, file.name);
      return apiUploadForm<AdminBulkImportBatchDetail>(
        `/api/admin/bulk-import/batches/${encodeURIComponent(id)}/catalogue`,
        formData
      );
    },
    uploadImages: (id: string, files: File[]) => {
      const formData = new FormData();
      for (const file of files) {
        if (file.name.toLowerCase().endsWith(".zip")) {
          formData.append("zip", file, file.name);
        } else {
          formData.append("images", file, file.name);
        }
      }
      return apiUploadForm<AdminBulkImportBatchDetail>(
        `/api/admin/bulk-import/batches/${encodeURIComponent(id)}/images`,
        formData
      );
    },
    registerAssets: (
      id: string,
      input: {
        archiveName?: string;
        warnings?: string[];
        assets: AdminBulkImportRegisterAssetInput[];
      }
    ) =>
      apiFetch<AdminBulkImportBatchDetail>(
        `/api/admin/bulk-import/batches/${encodeURIComponent(id)}/assets/register`,
        {
          method: "POST",
          body: JSON.stringify(input),
        }
      ),
    remapColumns: (id: string, columnMapping: AdminBulkImportColumnMapping) =>
      apiFetch<AdminBulkImportBatchDetail>(
        `/api/admin/bulk-import/batches/${encodeURIComponent(id)}/remap`,
        {
          method: "POST",
          body: JSON.stringify({ columnMapping }),
        }
      ),
    validateBatch: (id: string) =>
      apiFetch<AdminBulkImportBatchDetail>(
        `/api/admin/bulk-import/batches/${encodeURIComponent(id)}/validate`,
        { method: "POST" }
      ),
    updateItem: (id: string, itemId: string, patch: AdminBulkImportItemUpdateInput) =>
      apiFetch<AdminBulkImportBatchDetail>(
        `/api/admin/bulk-import/batches/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}`,
        {
          method: "PATCH",
          body: JSON.stringify(patch),
        }
      ),
    executeChunk: (
      id: string,
      input: { confirm: true; chunkSize?: number; mode?: AdminBulkImportMode }
    ) =>
      apiFetch<AdminBulkImportBatchDetail>(
        `/api/admin/bulk-import/batches/${encodeURIComponent(id)}/execute`,
        {
          method: "POST",
          body: JSON.stringify(input),
        }
      ),
    retryFailed: (id: string, input?: { itemIds?: string[]; chunkSize?: number }) =>
      apiFetch<AdminBulkImportBatchDetail>(
        `/api/admin/bulk-import/batches/${encodeURIComponent(id)}/retry`,
        {
          method: "POST",
          body: JSON.stringify(input ?? {}),
        }
      ),
    cancelBatch: (id: string) =>
      apiFetch<AdminBulkImportBatchDetail>(
        `/api/admin/bulk-import/batches/${encodeURIComponent(id)}/cancel`,
        { method: "POST" }
      ),
  },
};
