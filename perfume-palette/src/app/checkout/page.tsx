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
        <div className="bg-white border border-[#E2DCD0] p-8 sm:p-10 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-[#FAF8F3] border border-[#B99A65] text-[#B99A65] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div className="space-y-2">
            <span className="text-xs uppercase tracking-[0.2em] text-[#B99A65] font-semibold block">
              Simulated Order Confirmation
            </span>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#202020]">
              Thank You, {receipt.customerName}
            </h1>
            <p className="text-sm text-[#77736D] max-w-lg mx-auto">
              This confirmation screen demonstrates the post-checkout experience for Perfume Palette. No real order was placed and no payment was processed.
            </p>
          </div>

          <div className="bg-[#FAF8F3] p-5 border border-[#E2DCD0] text-left space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[#77736D]">Demo Reference</span>
              <span className="text-[#202020] font-bold">{receipt.orderId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#77736D]">Sample Recipient</span>
              <span className="text-[#202020]">{receipt.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#77736D]">Destination</span>
              <span className="text-[#202020]">{receipt.city}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#77736D]">Selected Method</span>
              <span className="text-[#202020]">{receipt.paymentMethod}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E2DCD0]">
              <span className="font-editorial text-base text-[#202020]">
                Simulated Total ({receipt.itemCount} items)
              </span>
              <span className="font-editorial text-xl text-[#202020] font-semibold">
                {formatINR(receipt.total)}
              </span>
            </div>
          </div>

          <div className="bg-[#EDE7DC] border border-[#E2DCD0] p-4 text-xs text-[#202020]">
            Design Demonstration by BringX. Product information, pricing and checkout are sample content only.
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <Link
              href="/shop"
              className="bg-[#202020] text-white px-8 py-3.5 text-xs uppercase font-semibold tracking-widest hover:bg-[#B99A65] transition-colors"
            >
              Return to Catalogue
            </Link>
            <Link
              href="/"
              className="border border-[#202020] text-[#202020] px-8 py-3.5 text-xs uppercase font-semibold tracking-widest hover:bg-[#FAF8F3] transition-colors"
            >
              Back to Homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full bg-[#FAF8F3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-12 w-full">
        {/* Top Progress Bar */}
        <div className="flex items-center justify-between mb-10 bg-white px-5 py-4 border border-[#E2DCD0]">
          <div className="flex items-center gap-2.5 text-[#202020]">
            <Lock className="w-4 h-4 text-[#B99A65]" />
            <span className="text-xs uppercase tracking-[0.16em] font-semibold">
              Simulated Checkout Preview
            </span>
          </div>
          <div className="hidden md:flex items-center gap-3 text-xs text-[#77736D]">
            <span className="text-[#202020] font-semibold">01. Information</span>
            <ChevronRight className="w-4 h-4" />
            <span>02. Shipping</span>
            <ChevronRight className="w-4 h-4" />
            <span>03. Confirmation</span>
          </div>
        </div>

        <form
          onSubmit={handlePlaceOrder}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
        >
          {/* Left Column */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* 1. Customer Info */}
            <div className="bg-white p-6 space-y-5 border border-[#E2DCD0]">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-xl text-[#202020]">
                  1. Customer Information (Sample)
                </h2>
                <span className="text-[11px] text-[#B99A65] uppercase tracking-wider font-semibold">
                  Demo Only
                </span>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] text-[#77736D] uppercase tracking-wider block">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="guest@example.com"
                    className={`w-full bg-[#FAF8F3] px-4 py-3 text-sm text-[#202020] outline-none border ${
                      errors.email ? "border-[#B91C1C]" : "border-[#E2DCD0] focus:border-[#B99A65]"
                    }`}
                  />
                  {errors.email && <p className="text-xs text-[#B91C1C]">{errors.email}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#77736D] uppercase tracking-wider block">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Aarav"
                      className={`w-full bg-[#FAF8F3] px-4 py-3 text-sm text-[#202020] outline-none border ${
                        errors.firstName
                          ? "border-[#B91C1C]"
                          : "border-[#E2DCD0] focus:border-[#B99A65]"
                      }`}
                    />
                    {errors.firstName && (
                      <p className="text-xs text-[#B91C1C]">{errors.firstName}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#77736D] uppercase tracking-wider block">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Sharma"
                      className={`w-full bg-[#FAF8F3] px-4 py-3 text-sm text-[#202020] outline-none border ${
                        errors.lastName
                          ? "border-[#B91C1C]"
                          : "border-[#E2DCD0] focus:border-[#B99A65]"
                      }`}
                    />
                    {errors.lastName && (
                      <p className="text-xs text-[#B91C1C]">{errors.lastName}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Shipping Address */}
            <div className="bg-white p-6 space-y-5 border border-[#E2DCD0]">
              <h2 className="font-editorial text-xl text-[#202020]">
                2. Shipping Address (Sample)
              </h2>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] text-[#77736D] uppercase tracking-wider block">
                    Street Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="14 Connaught Place, Block B"
                    className={`w-full bg-[#FAF8F3] px-4 py-3 text-sm text-[#202020] outline-none border ${
                      errors.address
                        ? "border-[#B91C1C]"
                        : "border-[#E2DCD0] focus:border-[#B99A65]"
                    }`}
                  />
                  {errors.address && <p className="text-xs text-[#B91C1C]">{errors.address}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#77736D] uppercase tracking-wider block">
                      City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="New Delhi"
                      className={`w-full bg-[#FAF8F3] px-4 py-3 text-sm text-[#202020] outline-none border ${
                        errors.city
                          ? "border-[#B91C1C]"
                          : "border-[#E2DCD0] focus:border-[#B99A65]"
                      }`}
                    />
                    {errors.city && <p className="text-xs text-[#B91C1C]">{errors.city}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#77736D] uppercase tracking-wider block">
                      State
                    </label>
                    <input
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="Delhi"
                      className={`w-full bg-[#FAF8F3] px-4 py-3 text-sm text-[#202020] outline-none border ${
                        errors.stateName
                          ? "border-[#B91C1C]"
                          : "border-[#E2DCD0] focus:border-[#B99A65]"
                      }`}
                    />
                    {errors.stateName && (
                      <p className="text-xs text-[#B91C1C]">{errors.stateName}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#77736D] uppercase tracking-wider block">
                      Pincode
                    </label>
                    <input
                      type="text"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="110001"
                      className={`w-full bg-[#FAF8F3] px-4 py-3 text-sm text-[#202020] outline-none border ${
                        errors.pincode
                          ? "border-[#B91C1C]"
                          : "border-[#E2DCD0] focus:border-[#B99A65]"
                      }`}
                    />
                    {errors.pincode && (
                      <p className="text-xs text-[#B91C1C]">{errors.pincode}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] text-[#77736D] uppercase tracking-wider block">
                    Sample Contact Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 00000"
                    className={`w-full bg-[#FAF8F3] px-4 py-3 text-sm text-[#202020] outline-none border ${
                      errors.phone
                        ? "border-[#B91C1C]"
                        : "border-[#E2DCD0] focus:border-[#B99A65]"
                    }`}
                  />
                  {errors.phone && <p className="text-xs text-[#B91C1C]">{errors.phone}</p>}
                </div>
              </div>
            </div>

            {/* 3. Payment Method (Visual Demo Only) */}
            <div className="bg-white p-6 space-y-5 border border-[#E2DCD0]">
              <div>
                <h2 className="font-editorial text-xl text-[#202020] mb-1">
                  3. Payment Method (Visual Demo)
                </h2>
                <p className="text-xs text-[#77736D]">
                  Select a payment option to preview the checkout layout. No card numbers or UPI credentials are collected.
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
                      className={`flex items-center justify-between p-4 cursor-pointer transition-colors border ${
                        paymentMethod === opt.id
                          ? "bg-[#FAF8F3] border-[#202020]"
                          : "bg-white border-[#E2DCD0] hover:border-[#B99A65]"
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <input
                          type="radio"
                          name="payment"
                          checked={paymentMethod === opt.id}
                          onChange={() => setPaymentMethod(opt.id)}
                          className="w-4 h-4 accent-[#202020]"
                        />
                        <div>
                          <span className="text-sm text-[#202020] font-semibold block">
                            {opt.title}
                          </span>
                          <span className="text-xs text-[#77736D]">{opt.sub}</span>
                        </div>
                      </div>
                      <Icon className="w-5 h-5 text-[#B99A65]" />
                    </label>
                  );
                })}
              </div>

              <div className="p-4 bg-[#EDE7DC] border border-[#E2DCD0] flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#202020] flex-shrink-0 mt-0.5" />
                <p className="text-xs text-[#202020]">
                  Visual demo only — no payment gateway is connected and no real financial payment will be processed.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Summary */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="bg-white p-6 border border-[#E2DCD0] flex flex-col">
              <h3 className="font-editorial text-xl text-[#202020] pb-4 mb-5 border-b border-[#EDE7DC]">
                Order Summary
              </h3>

              <div className="space-y-4 mb-6">
                {cart.length === 0 ? (
                  <p className="text-sm text-[#77736D]">
                    Your bag is empty.{" "}
                    <Link href="/shop" className="text-[#202020] underline">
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
                          <div className="w-14 h-14 bg-[#FAF8F3] border border-[#EDE7DC] overflow-hidden flex-shrink-0 relative">
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#202020] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                              {item.quantity}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm text-[#202020] truncate">
                              {product.name}
                            </h4>
                            <p className="text-xs text-[#77736D]">
                              {item.size} • {product.concentration}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm text-[#202020] font-semibold">
                          {formatINR(sizeObj.price * item.quantity)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex gap-2 mb-6">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo Code (e.g. ATELIER10)"
                  className="bg-[#FAF8F3] px-3.5 py-2.5 text-xs text-[#202020] outline-none w-full border border-[#E2DCD0] focus:border-[#B99A65]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const res = applyPromoCode(promoInput);
                    showToast(res.message);
                  }}
                  className="bg-[#EDE7DC] text-[#202020] px-4 text-xs uppercase font-semibold hover:bg-[#202020] hover:text-white transition-colors"
                >
                  Apply
                </button>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-[#EDE7DC] mb-6 text-sm">
                <div className="flex justify-between text-[#77736D]">
                  <span>Subtotal</span>
                  <span>{formatINR(cartSubtotal)}</span>
                </div>
                {cartDiscount > 0 && (
                  <div className="flex justify-between text-[#B99A65]">
                    <span>Demo Discount</span>
                    <span>−{formatINR(cartDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#77736D]">
                  <span>Shipping</span>
                  <span className="text-[#202020] uppercase tracking-wider text-xs font-semibold">
                    Sample Placeholder
                  </span>
                </div>
                <div className="flex justify-between pt-3 border-t border-[#EDE7DC]">
                  <span className="font-editorial text-lg text-[#202020]">Total</span>
                  <span className="font-editorial text-xl text-[#202020]">
                    {formatINR(cartTotal)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={cart.length === 0}
                className="w-full bg-[#202020] hover:bg-[#B99A65] disabled:opacity-40 text-white py-4 px-6 text-xs uppercase font-semibold tracking-[0.16em] transition-colors flex items-center justify-center gap-2"
              >
                <span>Complete Demo Order</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="grid grid-cols-3 gap-2 mt-6 pt-5 border-t border-[#EDE7DC] text-center">
                <div className="flex flex-col items-center gap-1">
                  <ShieldCheck className="w-4 h-4 text-[#B99A65]" />
                  <span className="text-[11px] text-[#77736D]">Demo Only</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Truck className="w-4 h-4 text-[#B99A65]" />
                  <span className="text-[11px] text-[#77736D]">Sample Courier</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Gift className="w-4 h-4 text-[#B99A65]" />
                  <span className="text-[11px] text-[#77736D]">Discovery Set</span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
