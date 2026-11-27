"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Gift,
  Info,
  Lock,
  QrCode,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { PRODUCTS, formatINR } from "@/data/products";
import { useStore } from "@/context/StoreContext";

type PaymentOption = "card" | "upi" | "cod";

interface OrderReceipt {
  orderId: string;
  customerName: string;
  email: string;
  city: string;
  paymentMethod: string;
  total: number;
  itemCount: number;
}

export default function CheckoutPage() {
  const {
    cart,
    cartSubtotal,
    cartDiscount,
    cartTotal,
    promoCode,
    applyPromoCode,
    clearCart,
    showToast,
  } = useStore();

  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentOption>("card");
  const [promoInput, setPromoInput] = useState(promoCode);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!email.trim() || !email.includes("@")) next.email = "Enter a valid sample email.";
    if (!firstName.trim()) next.firstName = "Required";
    if (!lastName.trim()) next.lastName = "Required";
    if (!address.trim()) next.address = "Enter a sample street address.";
    if (!city.trim()) next.city = "Required";
    if (!stateName.trim()) next.stateName = "Required";
    if (!pincode.trim() || pincode.trim().length < 4) next.pincode = "Valid pincode required";
    if (!phone.trim() || phone.trim().length < 8) next.phone = "Valid sample phone required";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      showToast("Please complete the highlighted sample fields.");
      return;
    }

    const paymentLabel =
      paymentMethod === "card"
        ? "Credit / Debit Card (Simulated)"
        : paymentMethod === "upi"
        ? "UPI / Instant Pay (Simulated)"
        : "Cash on Delivery (Simulated)";

    const demoId = `PP-DEMO-${Math.floor(100000 + Math.random() * 900000)}`;
    const count = cart.reduce((acc, i) => acc + i.quantity, 0);

    setReceipt({
      orderId: demoId,
      customerName: `${firstName} ${lastName}`,
      email,
      city,
      paymentMethod: paymentLabel,
      total: cartTotal,
      itemCount: count,
    });
    clearCart();
    showToast("Simulated order confirmation generated.");
  };

  if (receipt) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-surface-container-low border border-primary/40 rounded-xl p-8 sm:p-10 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-primary/15 text-primary flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div className="space-y-2">
            <span className="text-xs uppercase tracking-[0.2em] text-primary block">
              Simulated Order Confirmation
            </span>
            <h1 className="font-editorial text-3xl sm:text-4xl text-on-surface">
              Thank You, {receipt.customerName}
            </h1>
            <p className="text-sm text-on-surface-variant max-w-lg mx-auto">
              This confirmation screen demonstrates the post-checkout experience for Perfume Palette. No real order was placed and no payment was processed.
            </p>
          </div>

          <div className="bg-surface-container p-5 rounded-lg border border-outline-variant/20 text-left space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Demo Reference</span>
              <span className="text-primary font-bold">{receipt.orderId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Sample Recipient</span>
              <span className="text-on-surface">{receipt.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Destination</span>
              <span className="text-on-surface">{receipt.city}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Selected Method</span>
              <span className="text-on-surface">{receipt.paymentMethod}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-outline-variant/20">
              <span className="font-editorial text-base text-on-surface">
                Simulated Total ({receipt.itemCount} items)
              </span>
              <span className="font-editorial text-xl text-primary">
                {formatINR(receipt.total)}
              </span>
            </div>
          </div>

          <div className="bg-secondary-container/25 border border-primary/30 p-4 rounded text-xs text-primary">
            Design Demonstration by BringX — No financial transaction occurred and no customer data was stored on a server.
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <Link
              href="/shop"
              className="bg-primary text-on-primary px-8 py-3.5 text-xs uppercase font-bold tracking-widest hover:bg-primary-fixed transition-colors"
            >
              Return to Catalogue
            </Link>
            <Link
              href="/"
              className="border border-primary text-primary px-8 py-3.5 text-xs uppercase font-bold tracking-widest hover:bg-primary/10 transition-colors"
            >
              Back to Homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-12 w-full">
        {/* Top Progress / Security Indicator */}
        <div className="flex items-center justify-between mb-10 bg-surface-container-low px-5 py-4 rounded-lg border border-outline-variant/15">
          <div className="flex items-center gap-2.5 text-primary">
            <Lock className="w-4 h-4" />
            <span className="text-xs uppercase tracking-[0.16em] font-medium">
              Simulated Checkout Preview
            </span>
          </div>
          <div className="hidden md:flex items-center gap-3 text-xs text-on-surface-variant">
            <span className="text-primary font-bold">01. Information</span>
            <ChevronRight className="w-4 h-4 text-outline" />
            <span>02. Shipping</span>
            <ChevronRight className="w-4 h-4 text-outline" />
            <span>03. Confirmation</span>
          </div>
        </div>

        <form
          onSubmit={handlePlaceOrder}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
        >
          {/* Left Column: Forms */}
          <div className="lg:col-span-7 flex flex-col gap-8">
            {/* 1. Customer Info */}
            <div className="bg-surface-container p-6 rounded-xl space-y-5 border border-outline-variant/15">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-xl text-primary">
                  1. Customer Information (Sample)
                </h2>
                <span className="text-[11px] text-on-surface-variant uppercase tracking-wider">
                  Demo Only
                </span>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] text-on-surface-variant uppercase tracking-wider block">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="guest@example.com"
                    className={`w-full bg-surface-container-low px-4 py-3 text-sm text-on-surface outline-none rounded border ${
                      errors.email ? "border-error" : "border-outline-variant/30 focus:border-primary"
                    }`}
                  />
                  {errors.email && <p className="text-xs text-error">{errors.email}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-on-surface-variant uppercase tracking-wider block">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Aarav"
                      className={`w-full bg-surface-container-low px-4 py-3 text-sm text-on-surface outline-none rounded border ${
                        errors.firstName ? "border-error" : "border-outline-variant/30 focus:border-primary"
                      }`}
                    />
                    {errors.firstName && (
                      <p className="text-xs text-error">{errors.firstName}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-on-surface-variant uppercase tracking-wider block">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Sharma"
                      className={`w-full bg-surface-container-low px-4 py-3 text-sm text-on-surface outline-none rounded border ${
                        errors.lastName ? "border-error" : "border-outline-variant/30 focus:border-primary"
                      }`}
                    />
                    {errors.lastName && (
                      <p className="text-xs text-error">{errors.lastName}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Shipping Address */}
            <div className="bg-surface-container p-6 rounded-xl space-y-5 border border-outline-variant/15">
              <h2 className="font-editorial text-xl text-primary">
                2. Shipping Address (Sample)
              </h2>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] text-on-surface-variant uppercase tracking-wider block">
                    Street Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="14 Connaught Place, Block B"
                    className={`w-full bg-surface-container-low px-4 py-3 text-sm text-on-surface outline-none rounded border ${
                      errors.address ? "border-error" : "border-outline-variant/30 focus:border-primary"
                    }`}
                  />
                  {errors.address && <p className="text-xs text-error">{errors.address}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-on-surface-variant uppercase tracking-wider block">
                      City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="New Delhi"
                      className={`w-full bg-surface-container-low px-4 py-3 text-sm text-on-surface outline-none rounded border ${
                        errors.city ? "border-error" : "border-outline-variant/30 focus:border-primary"
                      }`}
                    />
                    {errors.city && <p className="text-xs text-error">{errors.city}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-on-surface-variant uppercase tracking-wider block">
                      State
                    </label>
                    <input
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="Delhi"
                      className={`w-full bg-surface-container-low px-4 py-3 text-sm text-on-surface outline-none rounded border ${
                        errors.stateName ? "border-error" : "border-outline-variant/30 focus:border-primary"
                      }`}
                    />
                    {errors.stateName && (
                      <p className="text-xs text-error">{errors.stateName}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-on-surface-variant uppercase tracking-wider block">
                      Pincode
                    </label>
                    <input
                      type="text"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="110001"
                      className={`w-full bg-surface-container-low px-4 py-3 text-sm text-on-surface outline-none rounded border ${
                        errors.pincode ? "border-error" : "border-outline-variant/30 focus:border-primary"
                      }`}
                    />
                    {errors.pincode && (
                      <p className="text-xs text-error">{errors.pincode}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] text-on-surface-variant uppercase tracking-wider block">
                    Sample Contact Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 00000"
                    className={`w-full bg-surface-container-low px-4 py-3 text-sm text-on-surface outline-none rounded border ${
                      errors.phone ? "border-error" : "border-outline-variant/30 focus:border-primary"
                    }`}
                  />
                  {errors.phone && <p className="text-xs text-error">{errors.phone}</p>}
                </div>
              </div>
            </div>

            {/* 3. Payment Method (Visual Demo Only — NO credential inputs) */}
            <div className="bg-surface-container p-6 rounded-xl space-y-5 border border-outline-variant/15">
              <div>
                <h2 className="font-editorial text-xl text-primary mb-1">
                  3. Payment Method (Visual Demo)
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Select a payment option to preview the checkout experience. No card numbers or UPI credentials are collected.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    id: "card" as const,
                    title: "Credit / Debit Card",
                    sub: "Visa, Mastercard, American Express (Simulated)",
                    icon: CreditCard,
                  },
                  {
                    id: "upi" as const,
                    title: "UPI / Instant Pay",
                    sub: "Google Pay, PhonePe, Paytm, BHIM (Simulated)",
                    icon: QrCode,
                  },
                  {
                    id: "cod" as const,
                    title: "Cash on Delivery / Pay on Delivery",
                    sub: "Pay upon courier arrival (Simulated)",
                    icon: Truck,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <label
                      key={opt.id}
                      className={`flex items-center justify-between p-4 rounded-lg cursor-pointer transition-colors border ${
                        paymentMethod === opt.id
                          ? "bg-surface-container-highest border-primary"
                          : "bg-surface-container-low border-outline-variant/20 hover:bg-surface-container-high"
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <input
                          type="radio"
                          name="payment"
                          checked={paymentMethod === opt.id}
                          onChange={() => setPaymentMethod(opt.id)}
                          className="w-4 h-4 accent-[#e6c184]"
                        />
                        <div>
                          <span className="text-sm text-on-surface font-semibold block">
                            {opt.title}
                          </span>
                          <span className="text-xs text-on-surface-variant">{opt.sub}</span>
                        </div>
                      </div>
                      <Icon className="w-5 h-5 text-primary" />
                    </label>
                  );
                })}
              </div>

              <div className="p-4 bg-secondary-container/25 rounded border border-primary/30 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <p className="text-xs text-primary">
                  Visual demo only — no payment gateway is connected and no real financial payment will be processed.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="bg-surface-container p-6 rounded-xl border border-outline-variant/15 flex flex-col">
              <h3 className="font-editorial text-xl text-primary pb-4 mb-5 border-b border-outline-variant/20">
                Order Summary
              </h3>

              <div className="space-y-4 mb-6">
                {cart.length === 0 ? (
                  <p className="text-sm text-on-surface-variant">
                    Your bag is empty.{" "}
                    <Link href="/shop" className="text-primary underline">
                      Add sample items
                    </Link>
                    .
                  </p>
                ) : (
                  cart.map((item) => {
                    const product = PRODUCTS.find((p) => p.id === item.productId);
                    if (!product) return null;
                    const sizeObj =
                      product.sizes.find((s) => s.label === item.size) ?? product.sizes[0];
                    return (
                      <div
                        key={`${item.productId}-${item.size}`}
                        className="flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-14 bg-surface-container-low rounded overflow-hidden flex-shrink-0 relative">
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-on-primary text-[10px] font-bold rounded-full flex items-center justify-center">
                              {item.quantity}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm text-on-surface truncate">
                              {product.name}
                            </h4>
                            <p className="text-xs text-on-surface-variant">
                              {item.size} • {product.concentration}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm text-primary font-semibold">
                          {formatINR(sizeObj.price * item.quantity)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Promo Code */}
              <div className="flex gap-2 mb-6">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo Code (e.g. ATELIER10)"
                  className="bg-surface-container-low px-3.5 py-2.5 text-xs text-on-surface outline-none w-full rounded border border-outline-variant/25 focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => {
                    const res = applyPromoCode(promoInput);
                    showToast(res.message);
                  }}
                  className="bg-surface-container-high text-on-surface px-4 text-xs uppercase font-bold rounded hover:bg-primary hover:text-on-primary transition-colors"
                >
                  Apply
                </button>
              </div>

              {/* Totals */}
              <div className="space-y-2.5 pt-4 border-t border-outline-variant/20 mb-6 text-sm">
                <div className="flex justify-between text-on-surface-variant">
                  <span>Subtotal</span>
                  <span>{formatINR(cartSubtotal)}</span>
                </div>
                {cartDiscount > 0 && (
                  <div className="flex justify-between text-primary">
                    <span>Demo Discount</span>
                    <span>−{formatINR(cartDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-on-surface-variant">
                  <span>Complimentary Shipping</span>
                  <span className="text-primary uppercase tracking-wider text-xs font-bold">
                    Free
                  </span>
                </div>
                <div className="flex justify-between text-on-surface-variant">
                  <span>Estimated Taxes (GST Included)</span>
                  <span>Included</span>
                </div>
                <div className="flex justify-between pt-3 border-t border-outline-variant/20">
                  <span className="font-editorial text-lg text-primary">Total</span>
                  <span className="font-editorial text-xl text-primary">
                    {formatINR(cartTotal)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={cart.length === 0}
                className="w-full bg-primary hover:bg-primary-fixed disabled:opacity-40 text-on-primary py-4 px-6 text-xs uppercase font-bold tracking-[0.16em] rounded transition-all shadow-lg flex items-center justify-center gap-2"
              >
                <span>Complete Demo Order</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="grid grid-cols-3 gap-2 mt-6 pt-5 border-t border-outline-variant/20 text-center">
                <div className="flex flex-col items-center gap-1">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  <span className="text-[11px] text-on-surface-variant">
                    Presentation Demo
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Truck className="w-4 h-4 text-primary" />
                  <span className="text-[11px] text-on-surface-variant">
                    Insured Courier
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Gift className="w-4 h-4 text-primary" />
                  <span className="text-[11px] text-on-surface-variant">
                    Samples Included
                  </span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
