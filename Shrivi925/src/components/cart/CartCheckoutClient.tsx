"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { shriviApi } from "@/lib/api-client";
import { formatInr } from "@/lib/catalog-mapper";
import { validateShippingAddress } from "@/lib/shipping-address";
import {
  clearPendingOnlineOrder,
  executeRazorpayOrderPayment,
  readPendingOnlineOrder,
  saveOrderReceiptToken,
  verifyStoredPaymentOrReconcile,
  writePendingOnlineOrder,
  type OnlinePaymentPhase,
  type OnlinePaymentRunResult,
  type PendingOnlineOrderRecord,
} from "@/lib/razorpay-checkout";
import type { Order } from "@/server/types/api";

interface CartCheckoutClientProps {
  mode: "cart" | "checkout";
}

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function CartCheckoutClient({ mode }: CartCheckoutClientProps) {
  const router = useRouter();
  const {
    cart,
    cartCount,
    user,
    authLoading,
    addresses,
    addressesLoading,
    addAddress,
    updateQuantity,
    removeFromCart,
    clearCart,
    refreshCatalog,
    showToast,
  } = useStore();

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    message: string;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<"cod" | "online">("cod");
  const [selectedAddressId, setSelectedAddressId] = useState<string>("custom");
  const [saveAddressToAccount, setSaveAddressToAccount] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [paymentPhase, setPaymentPhase] = useState<OnlinePaymentPhase>("idle");
  const [pendingOnlineOrder, setPendingOnlineOrder] =
    useState<PendingOnlineOrderRecord | null>(null);
  const [pendingOrderDetails, setPendingOrderDetails] = useState<Order | null>(null);
  const [restoringPendingOrder, setRestoringPendingOrder] = useState(false);
  const [paymentNotConfiguredError, setPaymentNotConfiguredError] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
  });

  const cartSignature = useMemo(
    () =>
      cart
        .map((c) => `${c.product.id}:${c.quantity}:${c.selectedFinish}:${c.selectedSize ?? ""}`)
        .join("|"),
    [cart]
  );
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());
  const prevSignatureRef = useRef<string>(cartSignature);

  useEffect(() => {
    if (prevSignatureRef.current !== cartSignature) {
      prevSignatureRef.current = cartSignature;
      idempotencyKeyRef.current = createIdempotencyKey();
    }
  }, [cartSignature]);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  // Restore any unpaid online order after page refresh & reconcile against live backend status
  useEffect(() => {
    if (mode !== "checkout" || authLoading) return;
    const saved = readPendingOnlineOrder();
    if (!saved) return;

    let active = true;
    setRestoringPendingOrder(true);
    setPaymentMethod("online");

    shriviApi.orders
      .get(saved.orderId, saved.receiptToken)
      .then((res) => {
        if (!active) return;
        if (!res.success || !res.data) {
          if (res.status === 401 || res.status === 403 || res.status === 404) {
            clearPendingOnlineOrder();
            setPendingOnlineOrder(null);
            setPendingOrderDetails(null);
          } else {
            setPendingOnlineOrder(saved);
          }
          return;
        }

        const liveOrder = res.data;
        if (liveOrder.paymentStatus === "paid") {
          clearPendingOnlineOrder();
          setPendingOnlineOrder(null);
          setPendingOrderDetails(null);
          clearCart();
          void refreshCatalog();
          showToast(`Payment verified! Order #${liveOrder.id} confirmed.`);
          router.replace(
            `/order-confirmation?orderId=${encodeURIComponent(liveOrder.id)}`
          );
          return;
        }

        if (liveOrder.orderStatus === "cancelled") {
          clearPendingOnlineOrder();
          setPendingOnlineOrder(null);
          setPendingOrderDetails(null);
          return;
        }

        const reconciledRecord: PendingOnlineOrderRecord = {
          ...saved,
          status:
            saved.status === "verify_interrupted"
              ? "verify_interrupted"
              : liveOrder.paymentStatus === "failed"
              ? "failed"
              : saved.status,
          updatedAt: new Date().toISOString(),
        };
        writePendingOnlineOrder(reconciledRecord);
        setPendingOnlineOrder(reconciledRecord);
        setPendingOrderDetails(liveOrder);
      })
      .finally(() => {
        if (active) setRestoringPendingOrder(false);
      });

    return () => {
      active = false;
    };
  }, [mode, authLoading, clearCart, refreshCatalog, router, showToast]);

  // Populate authenticated customer profile fields
  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName || user.name || "",
      email: user.email || prev.email,
      phone: prev.phone || user.phone || "",
    }));
  }, [user]);

  // Pre-select default saved address when loaded
  useEffect(() => {
    if (!user || addresses.length === 0) return;
    if (selectedAddressId !== "custom") return;

    const preferred = addresses.find((a) => a.isDefault) ?? addresses[0];
    if (preferred) {
      setSelectedAddressId(preferred.id);
      setForm((prev) => ({
        fullName: prev.fullName || preferred.recipient || user.name || "",
        email: user.email,
        phone: prev.phone || preferred.phone || user.phone || "",
        address: preferred.street,
        city: preferred.city,
        state: preferred.state,
        pincode: preferred.pincode,
        country: preferred.country || "India",
      }));
    }
  }, [user, addresses, selectedAddressId]);

  const handleSelectSavedAddress = (addressId: string) => {
    setSelectedAddressId(addressId);
    if (addressId === "custom") {
      setForm((prev) => ({
        ...prev,
        address: "",
        city: "",
        state: "",
        pincode: "",
        country: "India",
      }));
      return;
    }
    const addr = addresses.find((a) => a.id === addressId);
    if (addr) {
      setSaveAddressToAccount(false);
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || addr.recipient || user?.name || "",
        phone: prev.phone || addr.phone || user?.phone || "",
        address: addr.street,
        city: addr.city,
        state: addr.state,
        pincode: addr.pincode,
        country: addr.country || "India",
      }));
    }
  };

  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.illustrativeAmount * item.quantity,
    0
  );

  // Re-validate active coupon whenever subtotal changes
  useEffect(() => {
    if (!appliedCoupon || subtotal <= 0) return;
    let active = true;
    void shriviApi.coupons.validate(appliedCoupon.code, subtotal).then((res) => {
      if (!active) return;
      if (res.success && res.data?.valid) {
        setAppliedCoupon({
          code: appliedCoupon.code,
          discountAmount: res.data.discountAmount,
          message: res.data.message,
        });
        setCouponError(null);
      } else {
        setAppliedCoupon(null);
        setCouponError(res.error || res.data?.message || "Coupon no longer applies to this subtotal.");
      }
    });
    return () => {
      active = false;
    };
    // Only re-run when subtotal or coupon code changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal, appliedCoupon?.code]);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    setValidatingCoupon(true);
    setCouponError(null);
    const res = await shriviApi.coupons.validate(code, subtotal);
    setValidatingCoupon(false);

    if (!res.success || !res.data?.valid) {
      setAppliedCoupon(null);
      const msg = res.data?.message || res.error || "Invalid or expired coupon code";
      setCouponError(msg);
      showToast(msg);
      return;
    }

    setAppliedCoupon({
      code,
      discountAmount: res.data.discountAmount,
      message: res.data.message,
    });
    showToast(res.data.message);
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError(null);
  };

  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const estimatedTax = Math.round(taxableAmount * 0.03);
  const grandTotal = taxableAmount + estimatedTax;

  const applyOnlinePaymentOutcome = async (
    basePending: PendingOnlineOrderRecord,
    result: OnlinePaymentRunResult
  ) => {
    const now = new Date().toISOString();

    if (result.outcome === "paid") {
      clearPendingOnlineOrder();
      setPendingOnlineOrder(null);
      setPendingOrderDetails(null);
      setPaymentNotConfiguredError(false);
      setOrderError(null);
      clearCart();
      idempotencyKeyRef.current = createIdempotencyKey();
      void refreshCatalog();
      showToast(`Payment verified! Order #${result.orderId} confirmed.`);
      router.push(`/order-confirmation?orderId=${encodeURIComponent(result.orderId)}`);
      return;
    }

    if (result.outcome === "dismissed") {
      const next: PendingOnlineOrderRecord = {
        ...basePending,
        razorpayOrderId: result.razorpayOrderId,
        keyId: result.intent.keyId,
        amount: result.intent.amount,
        amountInPaise: result.intent.amountInPaise,
        currency: result.intent.currency,
        status: "cancelled",
        errorMessage:
          "Razorpay Checkout was closed before payment completed. Your order is saved—click Retry Payment when ready.",
        updatedAt: now,
      };
      writePendingOnlineOrder(next);
      setPendingOnlineOrder(next);
      setPaymentNotConfiguredError(false);
      setOrderError(next.errorMessage || null);
      return;
    }

    if (result.outcome === "failed" || result.outcome === "verify_rejected") {
      const next: PendingOnlineOrderRecord = {
        ...basePending,
        razorpayOrderId:
          result.outcome === "failed"
            ? result.razorpayOrderId ?? result.intent?.razorpayOrderId
            : result.intent.razorpayOrderId,
        keyId: result.intent?.keyId ?? basePending.keyId,
        amount: result.intent?.amount ?? basePending.amount,
        amountInPaise: result.intent?.amountInPaise ?? basePending.amountInPaise,
        currency: result.intent?.currency ?? basePending.currency,
        status: "failed",
        lastPaymentResponse: undefined,
        errorMessage: result.errorMessage,
        updatedAt: now,
      };
      writePendingOnlineOrder(next);
      setPendingOnlineOrder(next);
      setPaymentNotConfiguredError(false);
      setOrderError(result.errorMessage);
      showToast(result.errorMessage);
      return;
    }

    if (result.outcome === "verify_interrupted") {
      const next: PendingOnlineOrderRecord = {
        ...basePending,
        razorpayOrderId: result.intent.razorpayOrderId,
        keyId: result.intent.keyId,
        amount: result.intent.amount,
        amountInPaise: result.intent.amountInPaise,
        currency: result.intent.currency,
        status: "verify_interrupted",
        lastPaymentResponse: result.lastPaymentResponse,
        errorMessage: result.errorMessage,
        updatedAt: now,
      };
      writePendingOnlineOrder(next);
      setPendingOnlineOrder(next);
      setPaymentNotConfiguredError(false);
      setOrderError(result.errorMessage);
      showToast("Connection interrupted during verification");
      return;
    }

    const isUnconfigured =
      result.outcome === "intent_error" &&
      (result.status === 503 || result.code === "RAZORPAY_NOT_CONFIGURED");
    setPaymentNotConfiguredError(isUnconfigured);
    const next: PendingOnlineOrderRecord = {
      ...basePending,
      status: "awaiting_payment",
      errorMessage: result.errorMessage,
      updatedAt: now,
    };
    writePendingOnlineOrder(next);
    setPendingOnlineOrder(next);
    setOrderError(result.errorMessage);
    showToast(result.errorMessage);
  };

  const handleRetryPendingPayment = async () => {
    if (!pendingOnlineOrder || placingOrder || paymentPhase !== "idle") return;

    setPlacingOrder(true);
    setOrderError(null);
    setPaymentNotConfiguredError(false);

    try {
      const customerInfo = {
        name:
          pendingOrderDetails?.customer.name || form.fullName.trim() || user?.name,
        email:
          pendingOrderDetails?.customer.email ||
          pendingOnlineOrder.customerEmail ||
          user?.email ||
          form.email.trim(),
        phone:
          pendingOrderDetails?.customer.phone ||
          form.phone.trim() ||
          user?.phone,
      };

      const result = await executeRazorpayOrderPayment({
        orderId: pendingOnlineOrder.orderId,
        receiptToken: pendingOnlineOrder.receiptToken,
        customer: customerInfo,
        onPhaseChange: setPaymentPhase,
      });

      await applyOnlinePaymentOutcome(pendingOnlineOrder, result);
    } finally {
      setPaymentPhase("idle");
      setPlacingOrder(false);
    }
  };

  const handleCheckOrReverifyPendingPayment = async () => {
    if (!pendingOnlineOrder || placingOrder || paymentPhase !== "idle") return;

    setPlacingOrder(true);
    setOrderError(null);

    try {
      const reconciliation = await verifyStoredPaymentOrReconcile({
        orderId: pendingOnlineOrder.orderId,
        receiptToken: pendingOnlineOrder.receiptToken,
        lastPaymentResponse: pendingOnlineOrder.lastPaymentResponse,
        amountInPaise: pendingOnlineOrder.amountInPaise,
        currency: pendingOnlineOrder.currency,
        onPhaseChange: setPaymentPhase,
      });

      if (reconciliation.outcome === "paid") {
        clearPendingOnlineOrder();
        setPendingOnlineOrder(null);
        setPendingOrderDetails(null);
        clearCart();
        idempotencyKeyRef.current = createIdempotencyKey();
        void refreshCatalog();
        showToast(
          `Payment verified! Order #${reconciliation.orderId} confirmed.`
        );
        router.push(
          `/order-confirmation?orderId=${encodeURIComponent(
            reconciliation.orderId
          )}`
        );
        return;
      }

      if (reconciliation.outcome === "rejected") {
        if (reconciliation.orderStatus === "cancelled") {
          clearPendingOnlineOrder();
          setPendingOnlineOrder(null);
          setPendingOrderDetails(null);
          setOrderError(reconciliation.errorMessage);
          return;
        }
        const next: PendingOnlineOrderRecord = {
          ...pendingOnlineOrder,
          status: "failed",
          lastPaymentResponse: undefined,
          errorMessage: reconciliation.errorMessage,
          updatedAt: new Date().toISOString(),
        };
        writePendingOnlineOrder(next);
        setPendingOnlineOrder(next);
        setOrderError(reconciliation.errorMessage);
        return;
      }

      const next: PendingOnlineOrderRecord = {
        ...pendingOnlineOrder,
        status:
          reconciliation.outcome === "failed"
            ? "failed"
            : pendingOnlineOrder.status,
        errorMessage: reconciliation.errorMessage,
        updatedAt: new Date().toISOString(),
      };
      writePendingOnlineOrder(next);
      setPendingOnlineOrder(next);
      setOrderError(reconciliation.errorMessage);
      showToast(reconciliation.errorMessage);
    } finally {
      setPaymentPhase("idle");
      setPlacingOrder(false);
    }
  };

  const handleAbandonPendingRecovery = () => {
    clearPendingOnlineOrder();
    setPendingOnlineOrder(null);
    setPendingOrderDetails(null);
    setOrderError(null);
    setPaymentNotConfiguredError(false);
    idempotencyKeyRef.current = createIdempotencyKey();
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (placingOrder || paymentPhase !== "idle") return;

    // Prevent duplicate order creation if an unpaid order is already active for this checkout
    if (pendingOnlineOrder) {
      await handleRetryPendingPayment();
      return;
    }

    if (cart.length === 0) return;

    setPlacingOrder(true);
    setOrderError(null);
    setPaymentNotConfiguredError(false);
    setPaymentPhase("creating_order");

    try {
      // Reconcile cart against latest server inventory & pricing right before checkout
      const liveProducts = await refreshCatalog();
      if (liveProducts.length > 0) {
        const liveMap = new Map(liveProducts.map((p) => [p.id, p]));
        for (const item of cart) {
          const live = liveMap.get(item.product.id);
          if (!live || (live.stock ?? 0) < item.quantity) {
            setOrderError(
              `"${item.product.name}" stock or availability changed. Your bag has been updated—please review before placing order.`
            );
            return;
          }
        }
      }

      const customerEmail = (user?.email || form.email).trim().toLowerCase();
      const customerName = form.fullName.trim();
      const customerPhone = form.phone.trim();

      if (!customerName || !customerEmail || !customerPhone) {
        setOrderError("Please provide your full name, email address, and mobile number.");
        return;
      }

      const phoneDigits = customerPhone.replace(/\D/g, "");
      if (phoneDigits.length < 10 || phoneDigits.length > 15) {
        setOrderError("Please enter a valid 10-digit mobile number for delivery updates.");
        return;
      }

      const addressCheck = validateShippingAddress(
        {
          street: form.address,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
          country: form.country,
        },
        { requireCountry: true }
      );
      if (!addressCheck.valid) {
        setOrderError(addressCheck.error);
        showToast(addressCheck.error);
        return;
      }
      const validatedAddress = addressCheck.address as {
        street: string;
        city: string;
        state: string;
        pincode: string;
        country: string;
      };

      const res = await shriviApi.orders.create({
        customer: {
          name: customerName,
          email: customerEmail,
          phone: customerPhone,
        },
        items: cart.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
          finish: item.selectedFinish,
          size: item.selectedSize,
        })),
        shippingAddress: {
          name: customerName,
          phone: customerPhone,
          street: validatedAddress.street,
          city: validatedAddress.city,
          state: validatedAddress.state,
          pincode: validatedAddress.pincode,
          country: validatedAddress.country,
        },
        couponCode: appliedCoupon?.code,
        paymentMethod:
          paymentMethod === "cod"
            ? "Cash on Delivery"
            : "Razorpay Online (UPI / Cards / NetBanking)",
        idempotencyKey: idempotencyKeyRef.current,
      });

      if (!res.success || !res.data) {
        setOrderError(res.error || "Unable to place order. Please review your details.");
        showToast(res.error || "Order placement failed");
        return;
      }

      if (user && selectedAddressId === "custom" && saveAddressToAccount) {
        await addAddress({
          type: "home",
          street: validatedAddress.street,
          city: validatedAddress.city,
          state: validatedAddress.state,
          pincode: validatedAddress.pincode,
          country: validatedAddress.country,
          isDefault: addresses.length === 0,
        });
      }

      if (res.receiptToken) {
        saveOrderReceiptToken(res.data.id, res.receiptToken);
      }

      if (paymentMethod === "cod") {
        clearPendingOnlineOrder();
        clearCart();
        idempotencyKeyRef.current = createIdempotencyKey();
        void refreshCatalog();
        showToast(`Order #${res.data.id} confirmed`);
        router.push(`/order-confirmation?orderId=${encodeURIComponent(res.data.id)}`);
        return;
      }

      // Online Razorpay Flow: DO NOT clear cart until backend verifies payment
      const pendingRecord: PendingOnlineOrderRecord = {
        orderId: res.data.id,
        receiptToken: res.receiptToken,
        cartSignature,
        customerEmail,
        status: "awaiting_payment",
        updatedAt: new Date().toISOString(),
      };
      writePendingOnlineOrder(pendingRecord);
      setPendingOnlineOrder(pendingRecord);
      setPendingOrderDetails(res.data);

      const paymentOutcome = await executeRazorpayOrderPayment({
        orderId: res.data.id,
        receiptToken: res.receiptToken,
        customer: {
          name: customerName,
          email: customerEmail,
          phone: customerPhone,
        },
        onPhaseChange: setPaymentPhase,
      });

      await applyOnlinePaymentOutcome(pendingRecord, paymentOutcome);
    } finally {
      setPaymentPhase("idle");
      setPlacingOrder(false);
    }
  };

  return (
    <div className="shrivi-container py-xl md:py-2xl">
      <div className="border-b border-outline pb-lg mb-xl flex flex-col md:flex-row md:items-end justify-between gap-md">
        <div>
          <span className="font-label text-label-md uppercase text-primary tracking-widest block mb-xs">
            SHRIVI Luxury Jewellery
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
            {mode === "cart" ? "Shopping Bag" : "Shopping Bag & Checkout"}
          </h1>
        </div>
        <div className="bg-surface-container-low border border-outline px-md py-xs rounded-sm font-label text-label-sm uppercase text-primary">
          100% Certified 925 Silver · Free Express Shipping
        </div>
      </div>

      {mode === "checkout" && restoringPendingOrder ? (
        <div className="bg-surface-container border border-outline rounded-sm p-2xl text-center animate-pulse space-y-sm">
          <p className="font-label text-label-md uppercase tracking-widest text-primary">
            Checking Pending Order Payment...
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">
            Synchronizing your order status with SHRIVI servers.
          </p>
        </div>
      ) : mode === "checkout" && pendingOnlineOrder ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
          <div className="lg:col-span-7 flex flex-col gap-lg">
            <section className="bg-surface-container border border-outline rounded-sm p-lg md:p-xl flex flex-col gap-md">
              <div className="flex flex-wrap items-center justify-between gap-sm border-b border-outline pb-md">
                <div className="flex items-center gap-sm">
                  {pendingOnlineOrder.status === "failed" ? (
                    <AlertTriangle className="w-6 h-6 text-error shrink-0" />
                  ) : (
                    <Clock className="w-6 h-6 text-amber-600 shrink-0" />
                  )}
                  <div>
                    <span className="font-label text-label-sm uppercase tracking-widest text-primary block">
                      {pendingOnlineOrder.status === "failed"
                        ? "Payment Failed"
                        : pendingOnlineOrder.status === "verify_interrupted"
                        ? "Verification Pending"
                        : pendingOnlineOrder.status === "cancelled"
                        ? "Payment Cancelled"
                        : "Payment Pending"}
                    </span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Order #{pendingOnlineOrder.orderId} Is Awaiting Payment
                    </h2>
                  </div>
                </div>
                <span className="px-sm py-xs rounded-sm border border-amber-300 bg-amber-50 text-amber-800 font-label text-label-sm uppercase">
                  {pendingOnlineOrder.status === "failed" ? "Failed" : "Unpaid"}
                </span>
              </div>

              <p className="font-body text-body-md text-on-surface-variant">
                {pendingOnlineOrder.errorMessage ||
                  "Your order details and inventory have been reserved. Complete online payment via Razorpay to confirm dispatch."}
              </p>

              {paymentNotConfiguredError && (
                <div className="bg-amber-50 border border-amber-300 rounded-sm p-md text-body-sm text-amber-900">
                  Razorpay online payment credentials are not currently active on the server.
                  Your order #{pendingOnlineOrder.orderId} remains saved—you can retry payment once online gateway settings are active, or return to place a Cash on Delivery order.
                </div>
              )}

              {pendingOrderDetails && (
                <>
                  <div className="border-t border-outline pt-md">
                    <h3 className="font-label text-label-sm uppercase text-primary mb-sm">
                      Reserved Items ({pendingOrderDetails.items.length})
                    </h3>
                    <div className="flex flex-col gap-sm">
                      {pendingOrderDetails.items.map((item, idx) => (
                        <div
                          key={`${item.productId}-${idx}`}
                          className="flex justify-between font-body text-body-sm"
                        >
                          <span className="text-on-surface">
                            {item.name} × {item.quantity}
                          </span>
                          <span className="tabular-nums text-on-surface-variant">
                            {formatInr(item.totalPrice)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-outline pt-md text-body-sm text-on-surface-variant">
                    <span className="font-label text-label-sm uppercase text-primary block mb-xs">
                      Delivery Destination
                    </span>
                    <p>
                      {pendingOrderDetails.shippingAddress.name} ·{" "}
                      {pendingOrderDetails.shippingAddress.street},{" "}
                      {pendingOrderDetails.shippingAddress.city},{" "}
                      {pendingOrderDetails.shippingAddress.state}{" "}
                      {pendingOrderDetails.shippingAddress.pincode}
                    </p>
                  </div>
                </>
              )}
            </section>
          </div>

          <aside className="lg:col-span-5 bg-surface-container border border-outline rounded-sm p-lg sticky top-32 flex flex-col gap-md">
            <h2 className="font-headline text-headline-sm text-on-surface pb-md border-b border-outline">
              Complete Order Payment
            </h2>

            {pendingOrderDetails ? (
              <div className="flex flex-col gap-sm py-sm border-b border-outline font-body text-body-md">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Subtotal</span>
                  <span className="tabular-nums">
                    {formatInr(pendingOrderDetails.subtotal)}
                  </span>
                </div>
                {pendingOrderDetails.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span className="tabular-nums">
                      -{formatInr(pendingOrderDetails.discount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">GST (3%)</span>
                  <span className="tabular-nums">
                    {formatInr(pendingOrderDetails.tax)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-sm border-t border-outline font-title text-title-lg font-bold">
                  <span>Payable Total</span>
                  <span className="text-primary tabular-nums">
                    {formatInr(pendingOrderDetails.totalAmount)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="font-body text-body-sm text-on-surface-variant">
                Authoritative INR total is locked on server order #{pendingOnlineOrder.orderId}.
              </p>
            )}

            {orderError && (
              <div className="bg-red-50 border border-red-200 rounded-sm p-sm text-xs text-error">
                {orderError}
              </div>
            )}

            {pendingOnlineOrder.status === "verify_interrupted" &&
              pendingOnlineOrder.lastPaymentResponse && (
                <button
                  type="button"
                  onClick={handleCheckOrReverifyPendingPayment}
                  disabled={placingOrder || paymentPhase !== "idle"}
                  className="w-full bg-primary text-on-primary hover:bg-primary-hover py-md px-xl rounded-sm font-label text-label-lg uppercase tracking-widest transition-colors shadow-sm disabled:opacity-60 flex items-center justify-center gap-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {paymentPhase === "verifying_payment" ||
                  paymentPhase === "reconciling_status"
                    ? "Verifying Payment..."
                    : "Re-verify Payment Status"}
                </button>
              )}

            <button
              type="button"
              onClick={handleRetryPendingPayment}
              disabled={placingOrder || paymentPhase !== "idle"}
              className={`w-full py-md px-xl rounded-sm font-label text-label-lg uppercase tracking-widest transition-colors shadow-sm disabled:opacity-60 ${
                pendingOnlineOrder.status === "verify_interrupted" &&
                pendingOnlineOrder.lastPaymentResponse
                  ? "border border-primary text-primary hover:bg-primary hover:text-on-primary"
                  : "bg-primary text-on-primary hover:bg-primary-hover"
              }`}
            >
              {paymentPhase === "initializing_gateway"
                ? "Initializing Razorpay..."
                : paymentPhase === "modal_open"
                ? "Awaiting Razorpay Checkout..."
                : paymentPhase === "verifying_payment"
                ? "Verifying Signature..."
                : `Retry Payment${
                    pendingOrderDetails
                      ? ` · ${formatInr(pendingOrderDetails.totalAmount)}`
                      : ""
                  }`}
            </button>

            <button
              type="button"
              onClick={handleCheckOrReverifyPendingPayment}
              disabled={placingOrder || paymentPhase !== "idle"}
              className="w-full border border-outline text-on-surface hover:border-primary hover:text-primary py-sm px-md rounded-sm font-label text-label-sm uppercase tracking-wider transition-colors disabled:opacity-50 flex items-center justify-center gap-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Check Payment Status
            </button>

            <div className="flex flex-wrap items-center justify-between gap-sm pt-xs text-xs">
              <Link
                href={`/order-confirmation?orderId=${encodeURIComponent(
                  pendingOnlineOrder.orderId
                )}`}
                className="font-label text-label-sm uppercase text-primary hover:underline"
              >
                View Order Summary
              </Link>
              <button
                type="button"
                onClick={handleAbandonPendingRecovery}
                disabled={placingOrder || paymentPhase !== "idle"}
                className="font-label text-label-sm uppercase text-on-surface-variant hover:text-error disabled:opacity-50"
              >
                Return to Checkout
              </button>
            </div>
          </aside>
        </div>
      ) : cart.length === 0 ? (
        <div className="bg-surface-container border border-outline rounded-sm p-2xl text-center flex flex-col items-center gap-md">
          <ShoppingBag className="w-10 h-10 text-muted-grey" strokeWidth={1.3} />
          <h2 className="font-headline text-headline-sm text-on-surface">
            Your Shopping Bag Is Empty
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant max-w-md">
            Browse our pure 925 sterling silver pieces to find your signature shine.
          </p>
          <Link
            href="/collections"
            className="bg-primary text-on-primary hover:bg-primary-hover px-xl py-md rounded-sm font-label text-label-md uppercase tracking-widest"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
          {/* Left Column: Items & Checkout Form */}
          <div className="lg:col-span-7 flex flex-col gap-xl">
            {/* Items in Bag */}
            <section className="bg-surface-container border border-outline rounded-sm p-lg">
              <div className="flex items-center justify-between pb-md mb-md border-b border-outline">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Items in Bag ({cartCount})
                </h2>
                <Link
                  href="/collections"
                  className="font-label text-label-sm uppercase text-primary hover:underline"
                >
                  Continue Shopping
                </Link>
              </div>

              <div className="flex flex-col gap-md">
                {cart.map((item) => {
                  const maxStock = item.product.stock ?? 0;
                  const atMax = typeof item.product.stock === "number" && item.quantity >= maxStock;
                  return (
                    <div
                      key={`${item.product.id}-${item.selectedFinish}-${item.selectedSize ?? ""}`}
                      className="flex gap-md border-b border-outline pb-md last:border-b-0 last:pb-0"
                    >
                      <Link
                        href={`/products/${item.product.slug}`}
                        className="w-24 h-28 bg-surface-container-low rounded-sm overflow-hidden border border-outline shrink-0"
                      >
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      </Link>

                      <div className="flex-1 flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-md">
                          <div>
                            <Link
                              href={`/products/${item.product.slug}`}
                              className="font-title text-title-md text-on-surface hover:text-primary"
                            >
                              {item.product.name}
                            </Link>
                            <p className="font-body text-body-sm text-on-surface-variant mt-xs">
                              {item.selectedFinish}
                              {item.selectedSize ? ` · ${item.selectedSize}` : ""}
                            </p>
                            {maxStock > 0 && maxStock <= 5 && (
                              <p className="font-label text-[11px] text-amber-700 mt-xs">
                                Only {maxStock} left in stock
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              removeFromCart(
                                item.product.id,
                                item.selectedFinish,
                                item.selectedSize
                              )
                            }
                            className="text-muted-grey hover:text-error p-xs"
                            aria-label={`Remove ${item.product.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between mt-md">
                          <div className="inline-flex items-center border border-outline rounded-sm bg-surface">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(
                                  item.product.id,
                                  item.quantity - 1,
                                  item.selectedFinish,
                                  item.selectedSize
                                )
                              }
                              className="p-xs px-sm text-on-surface hover:text-primary"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-md font-body text-body-sm tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={atMax}
                              onClick={() =>
                                updateQuantity(
                                  item.product.id,
                                  item.quantity + 1,
                                  item.selectedFinish,
                                  item.selectedSize
                                )
                              }
                              className="p-xs px-sm text-on-surface hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="font-body text-body-md text-on-surface tabular-nums">
                            {formatInr(item.product.illustrativeAmount * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Checkout Form */}
            <section className="bg-surface-container border border-outline rounded-sm p-lg">
              <div className="flex flex-wrap items-center justify-between gap-sm pb-md mb-md border-b border-outline">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Delivery Details
                </h2>
                {!user && (
                  <Link
                    href="/login?redirect=/checkout"
                    className="font-label text-label-sm uppercase text-primary hover:underline"
                  >
                    Sign in for saved addresses
                  </Link>
                )}
              </div>

              {user && addresses.length > 0 && (
                <div className="mb-lg">
                  <p className="font-label text-label-sm uppercase text-on-surface-variant mb-sm flex items-center gap-xs">
                    <MapPin className="w-3.5 h-3.5 text-primary" /> Saved Addresses
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                    {addresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleSelectSavedAddress(addr.id)}
                        className={`text-left border rounded-sm p-sm transition-colors ${
                          selectedAddressId === addr.id
                            ? "border-primary bg-surface-container-low"
                            : "border-outline bg-surface hover:border-primary/50"
                        }`}
                      >
                        <span className="font-label text-[10px] uppercase text-primary block">
                          {addr.label} {addr.isDefault ? "· Default" : ""}
                        </span>
                        <span className="font-body text-body-sm text-on-surface block truncate">
                          {addr.street}
                        </span>
                        <span className="font-body text-xs text-on-surface-variant">
                          {addr.city}, {addr.state} {addr.pincode}
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleSelectSavedAddress("custom")}
                      className={`text-left border rounded-sm p-sm transition-colors ${
                        selectedAddressId === "custom"
                          ? "border-primary bg-surface-container-low"
                          : "border-outline bg-surface hover:border-primary/50"
                      }`}
                    >
                      <span className="font-label text-[10px] uppercase text-primary block">
                        New Address
                      </span>
                      <span className="font-body text-body-sm text-on-surface">
                        Enter a different delivery address
                      </span>
                    </button>
                  </div>
                </div>
              )}

              <form id="checkout-order-form" onSubmit={handlePlaceOrder} className="flex flex-col gap-md">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                  <div>
                    <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="Full Name"
                      className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    readOnly={Boolean(user)}
                    value={user?.email || form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className={`w-full border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none ${
                      user ? "bg-surface-container-low text-on-surface-variant cursor-not-allowed" : "bg-surface"
                    }`}
                  />
                </div>

                <div>
                  <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                    Shipping Address
                  </label>
                  <input
                    type="text"
                    required
                    value={form.address}
                    onChange={(e) => {
                      setSelectedAddressId("custom");
                      setForm({ ...form, address: e.target.value });
                    }}
                    placeholder="House no., street, landmark"
                    className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
                  <div>
                    <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                      City
                    </label>
                    <input
                      type="text"
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="City"
                      className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                      State
                    </label>
                    <input
                      type="text"
                      required
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      placeholder="State"
                      className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                      PIN Code
                    </label>
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      pattern="[1-9][0-9]{5}"
                      maxLength={6}
                      value={form.pincode}
                      onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                      placeholder="6-digit PIN"
                      className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-label text-label-sm uppercase text-on-surface-variant mb-xs">
                    Country
                  </label>
                  <input
                    type="text"
                    required
                    value={form.country}
                    onChange={(e) => {
                      setSelectedAddressId("custom");
                      setForm({ ...form, country: e.target.value });
                    }}
                    placeholder="India"
                    className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
                  />
                </div>

                {user && selectedAddressId === "custom" && (
                  <label className="flex items-center gap-xs text-body-sm text-on-surface">
                    <input
                      type="checkbox"
                      checked={saveAddressToAccount}
                      onChange={(e) => setSaveAddressToAccount(e.target.checked)}
                      className="accent-primary"
                    />
                    Save this delivery address to my account
                  </label>
                )}

                <div className="pt-sm border-t border-outline">
                  <p className="font-label text-label-md uppercase text-primary mb-sm font-semibold">
                    Payment Method
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                    <label
                      className={`border rounded-sm p-md cursor-pointer flex items-start gap-sm ${
                        paymentMethod === "cod"
                          ? "border-primary bg-surface-container-low"
                          : "border-outline bg-surface"
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === "cod"}
                        onChange={() => setPaymentMethod("cod")}
                        className="mt-1 accent-primary"
                      />
                      <div>
                        <span className="font-title text-title-md text-on-surface block font-semibold">
                          Cash on Delivery
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          Pay upon doorstep delivery
                        </span>
                      </div>
                    </label>

                    <label
                      className={`border rounded-sm p-md cursor-pointer flex items-start gap-sm ${
                        paymentMethod === "online"
                          ? "border-primary bg-surface-container-low"
                          : "border-outline bg-surface"
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === "online"}
                        onChange={() => setPaymentMethod("online")}
                        className="mt-1 accent-primary"
                      />
                      <div>
                        <span className="font-title text-title-md text-on-surface block font-semibold">
                          Online Payment (Razorpay)
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          UPI, Cards, NetBanking &amp; Wallets · Instant Verification
                        </span>
                      </div>
                    </label>
                  </div>
                </div>
              </form>
            </section>
          </div>

          {/* Right Column: Order Summary */}
          <aside className="lg:col-span-5 bg-surface-container border border-outline rounded-sm p-lg sticky top-32 flex flex-col gap-md">
            <h2 className="font-headline text-headline-sm text-on-surface pb-md border-b border-outline">
              Order Summary
            </h2>

            <form onSubmit={handleApplyCoupon} className="flex gap-sm">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                disabled={Boolean(appliedCoupon)}
                placeholder="Enter promo code (e.g. SHRIVI200)"
                aria-label="Promo code"
                className="flex-1 bg-surface border border-outline rounded-sm px-md py-sm text-body-sm focus:border-primary focus:outline-none disabled:opacity-70"
              />
              {appliedCoupon ? (
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  className="border border-outline text-on-surface hover:border-error hover:text-error px-md py-sm rounded-sm font-label text-label-sm uppercase tracking-wider transition-colors"
                >
                  Remove
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={validatingCoupon || !couponInput.trim()}
                  className="border border-primary text-primary hover:bg-primary hover:text-on-primary px-md py-sm rounded-sm font-label text-label-sm uppercase tracking-wider transition-colors disabled:opacity-50"
                >
                  {validatingCoupon ? "Checking..." : "Apply"}
                </button>
              )}
            </form>
            {couponError && (
              <p className="font-body text-xs text-error -mt-xs">{couponError}</p>
            )}
            {appliedCoupon && (
              <p className="font-body text-xs text-emerald-700 -mt-xs">
                {appliedCoupon.message}
              </p>
            )}

            <div className="flex flex-col gap-sm py-md border-y border-outline font-body text-body-md">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">
                  Subtotal ({cartCount} {cartCount === 1 ? "item" : "items"})
                </span>
                <span className="tabular-nums font-semibold">
                  {formatInr(subtotal)}
                </span>
              </div>
              {appliedCoupon && discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span className="tabular-nums font-semibold">
                    -{formatInr(discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-on-surface-variant">GST (3% Fine Jewellery)</span>
                <span className="tabular-nums">{formatInr(estimatedTax)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Signature Gift Box</span>
                <span className="text-emerald-700 font-medium">Included</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">BIS Hallmark Certificate</span>
                <span className="text-emerald-700 font-medium">Included</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Insured Express Shipping</span>
                <span className="text-emerald-700 font-medium">FREE</span>
              </div>
            </div>

            <div className="flex justify-between items-baseline">
              <span className="font-title text-title-lg text-on-surface font-bold">
                Total Amount
              </span>
              <span className="font-title text-title-lg text-primary tabular-nums font-bold">
                {formatInr(grandTotal)}
              </span>
            </div>

            {orderError && (
              <div className="bg-red-50 border border-red-200 rounded-sm p-sm text-xs text-error">
                {orderError}
              </div>
            )}

            <button
              type="submit"
              form="checkout-order-form"
              disabled={
                placingOrder ||
                paymentPhase !== "idle" ||
                authLoading ||
                addressesLoading
              }
              className="w-full bg-primary text-on-primary hover:bg-primary-hover py-md px-xl rounded-sm font-label text-label-lg uppercase tracking-widest transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {paymentPhase === "creating_order"
                ? "Creating Secure Order..."
                : paymentPhase === "initializing_gateway"
                ? "Initializing Razorpay..."
                : paymentPhase === "modal_open"
                ? "Awaiting Razorpay Checkout..."
                : paymentPhase === "verifying_payment"
                ? "Verifying Payment..."
                : paymentPhase === "reconciling_status"
                ? "Checking Payment Status..."
                : placingOrder
                ? "Confirming Order..."
                : authLoading || addressesLoading
                ? "Loading Details..."
                : paymentMethod === "online"
                ? "Pay & Place Order"
                : "Place Order"}
            </button>

            <div className="flex items-center justify-between pt-xs font-body text-body-sm text-on-surface-variant">
              <span className="inline-flex items-center gap-xs">
                <Lock className="w-4 h-4 text-primary" /> Server-Verified Pricing
              </span>
              <span className="inline-flex items-center gap-xs">
                <Award className="w-4 h-4 text-primary" /> 925 Hallmarked
              </span>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
