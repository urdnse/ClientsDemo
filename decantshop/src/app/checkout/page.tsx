"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CreditCard,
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
  const { cart, cartSubtotal, cartTotal, clearCart, showToast } = useStore();

  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentOption>("upi");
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

    const demoId = `DS-DEMO-${Math.floor(100000 + Math.random() * 900000)}`;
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
    showToast("Simulated Decant Shop order confirmation generated.");
  };

  if (receipt) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-[#1C1B1C] border border-[#C9A66B]/40 p-8 sm:p-10 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-[#131314] border border-[#C9A66B] text-[#E6C184] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div className="space-y-2">
            <span className="text-xs uppercase tracking-[0.2em] text-[#C9A66B] font-semibold block">
              Simulated Order Confirmation
            </span>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#F5F1E9]">
              Thank You, {receipt.customerName}
            </h1>
            <p className="text-sm text-[#B8B0A2] max-w-lg mx-auto">
              This confirmation screen demonstrates the Decant Shop checkout flow. No real order was placed, no payment gateway was invoked, and no dispatch was scheduled.
            </p>
          </div>

          <div className="bg-[#131314] p-5 border border-[#33302B] text-left space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[#B8B0A2]">Demo Reference</span>
              <span className="text-[#E6C184] font-bold">{receipt.orderId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#B8B0A2]">Sample Recipient</span>
              <span className="text-[#F5F1E9]">{receipt.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#B8B0A2]">Destination</span>
              <span className="text-[#F5F1E9]">{receipt.city}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#B8B0A2]">Selected Method</span>
              <span className="text-[#F5F1E9]">{receipt.paymentMethod}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#33302B]">
              <span className="font-editorial text-base text-[#F5F1E9]">
                Simulated Total ({receipt.itemCount} decants)
              </span>
              <span className="font-editorial text-xl text-[#E6C184]">
                {formatINR(receipt.total)}
              </span>
            </div>
          </div>

          <div className="bg-[#131314] border border-[#33302B] p-4 text-xs text-[#E6C184]">
            Design Demonstration by BringX — No payment gateway or live order processing is connected.
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <Link
              href="/shop"
              className="bg-[#C9A66B] text-[#131314] px-8 py-3.5 text-xs uppercase font-bold tracking-widest hover:bg-[#E6C184] transition-colors"
            >
              Return to Decants
            </Link>
            <Link
              href="/"
              className="border border-[#33302B] text-[#F5F1E9] px-8 py-3.5 text-xs uppercase font-bold tracking-widest hover:border-[#C9A66B] transition-colors"
            >
              Back to Homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full bg-[#131314]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-12 w-full">
        <div className="flex items-center justify-between mb-10 bg-[#1C1B1C] px-5 py-4 border border-[#33302B]">
          <div className="flex items-center gap-2.5 text-[#F5F1E9]">
            <Lock className="w-4 h-4 text-[#C9A66B]" />
            <span className="text-xs uppercase tracking-[0.16em] font-semibold">
              Simulated Checkout Flow (Demo Only)
            </span>
          </div>
          <div className="hidden md:flex items-center gap-3 text-xs text-[#B8B0A2]">
            <span className="text-[#E6C184] font-semibold">01. Details</span>
            <ChevronRight className="w-4 h-4" />
            <span>02. Pan-India Address</span>
            <ChevronRight className="w-4 h-4" />
            <span>03. Demo Confirmation</span>
          </div>
        </div>

        <form
          onSubmit={handlePlaceOrder}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
        >
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="bg-[#1C1B1C] p-6 space-y-5 border border-[#33302B]">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-xl text-[#E6C184]">
                  1. Customer Information (Sample)
                </h2>
                <span className="text-[11px] text-[#B8B0A2] uppercase tracking-wider">
                  Demo Only
                </span>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] text-[#B8B0A2] uppercase tracking-wider block">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="guest@example.com"
                    className={`w-full bg-[#131314] px-4 py-3 text-sm text-[#F5F1E9] outline-none border ${
                      errors.email ? "border-[#FFB4AB]" : "border-[#33302B] focus:border-[#C9A66B]"
                    }`}
                  />
                  {errors.email && <p className="text-xs text-[#FFB4AB]">{errors.email}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#B8B0A2] uppercase tracking-wider block">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Rohan"
                      className={`w-full bg-[#131314] px-4 py-3 text-sm text-[#F5F1E9] outline-none border ${
                        errors.firstName
                          ? "border-[#FFB4AB]"
                          : "border-[#33302B] focus:border-[#C9A66B]"
                      }`}
                    />
                    {errors.firstName && (
                      <p className="text-xs text-[#FFB4AB]">{errors.firstName}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#B8B0A2] uppercase tracking-wider block">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Reddy"
                      className={`w-full bg-[#131314] px-4 py-3 text-sm text-[#F5F1E9] outline-none border ${
                        errors.lastName
                          ? "border-[#FFB4AB]"
                          : "border-[#33302B] focus:border-[#C9A66B]"
                      }`}
                    />
                    {errors.lastName && (
                      <p className="text-xs text-[#FFB4AB]">{errors.lastName}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#1C1B1C] p-6 space-y-5 border border-[#33302B]">
              <h2 className="font-editorial text-xl text-[#E6C184]">
                2. Pan-India Shipping Address (Sample)
              </h2>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] text-[#B8B0A2] uppercase tracking-wider block">
                    Street Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Road No. 12, Banjara Hills"
                    className={`w-full bg-[#131314] px-4 py-3 text-sm text-[#F5F1E9] outline-none border ${
                      errors.address
                        ? "border-[#FFB4AB]"
                        : "border-[#33302B] focus:border-[#C9A66B]"
                    }`}
                  />
                  {errors.address && <p className="text-xs text-[#FFB4AB]">{errors.address}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#B8B0A2] uppercase tracking-wider block">
                      City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Hyderabad"
                      className={`w-full bg-[#131314] px-4 py-3 text-sm text-[#F5F1E9] outline-none border ${
                        errors.city
                          ? "border-[#FFB4AB]"
                          : "border-[#33302B] focus:border-[#C9A66B]"
                      }`}
                    />
                    {errors.city && <p className="text-xs text-[#FFB4AB]">{errors.city}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#B8B0A2] uppercase tracking-wider block">
                      State
                    </label>
                    <input
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="Telangana"
                      className={`w-full bg-[#131314] px-4 py-3 text-sm text-[#F5F1E9] outline-none border ${
                        errors.stateName
                          ? "border-[#FFB4AB]"
                          : "border-[#33302B] focus:border-[#C9A66B]"
                      }`}
                    />
                    {errors.stateName && (
                      <p className="text-xs text-[#FFB4AB]">{errors.stateName}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#B8B0A2] uppercase tracking-wider block">
                      Pincode
                    </label>
                    <input
                      type="text"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="500034"
                      className={`w-full bg-[#131314] px-4 py-3 text-sm text-[#F5F1E9] outline-none border ${
                        errors.pincode
                          ? "border-[#FFB4AB]"
                          : "border-[#33302B] focus:border-[#C9A66B]"
                      }`}
                    />
                    {errors.pincode && (
                      <p className="text-xs text-[#FFB4AB]">{errors.pincode}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] text-[#B8B0A2] uppercase tracking-wider block">
                    Sample Contact Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 00000"
                    className={`w-full bg-[#131314] px-4 py-3 text-sm text-[#F5F1E9] outline-none border ${
                      errors.phone
                        ? "border-[#FFB4AB]"
                        : "border-[#33302B] focus:border-[#C9A66B]"
                    }`}
                  />
                  {errors.phone && <p className="text-xs text-[#FFB4AB]">{errors.phone}</p>}
                </div>
              </div>
            </div>

            <div className="bg-[#1C1B1C] p-6 space-y-5 border border-[#33302B]">
              <div>
                <h2 className="font-editorial text-xl text-[#E6C184] mb-1">
                  3. Payment Option (Visual Demo)
                </h2>
                <p className="text-xs text-[#B8B0A2]">
                  No payment gateway is connected and no card or UPI credentials are collected.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    id: "upi" as const,
                    title: "UPI / Instant Pay",
                    sub: "Google Pay, PhonePe, Paytm (Simulated)",
                    icon: QrCode,
                  },
                  {
                    id: "card" as const,
                    title: "Credit / Debit Card",
                    sub: "Visa, Mastercard, RuPay (Simulated)",
                    icon: CreditCard,
                  },
                  {
                    id: "cod" as const,
                    title: "Pay on Delivery",
                    sub: "Pan-India courier collection (Simulated)",
                    icon: Truck,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <label
                      key={opt.id}
                      className={`flex items-center justify-between p-4 cursor-pointer transition-colors border ${
                        paymentMethod === opt.id
                          ? "bg-[#242325] border-[#C9A66B]"
                          : "bg-[#131314] border-[#33302B] hover:border-[#C9A66B]/60"
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <input
                          type="radio"
                          name="payment"
                          checked={paymentMethod === opt.id}
                          onChange={() => setPaymentMethod(opt.id)}
                          className="w-4 h-4 accent-[#C9A66B]"
                        />
                        <div>
                          <span className="text-sm text-[#F5F1E9] font-semibold block">
                            {opt.title}
                          </span>
                          <span className="text-xs text-[#B8B0A2]">{opt.sub}</span>
                        </div>
                      </div>
                      <Icon className="w-5 h-5 text-[#C9A66B]" />
                    </label>
                  );
                })}
              </div>

              <div className="p-4 bg-[#131314] border border-[#33302B] flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#E6C184] flex-shrink-0 mt-0.5" />
                <p className="text-xs text-[#E6C184]">
                  Demo checkout only — no payment gateway, live inventory sync, or real order processing is active.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="bg-[#1C1B1C] p-6 border border-[#33302B] flex flex-col">
              <h3 className="font-editorial text-xl text-[#E6C184] pb-4 mb-5 border-b border-[#33302B]">
                Order Summary
              </h3>

              <div className="space-y-4 mb-6">
                {cart.length === 0 ? (
                  <p className="text-sm text-[#B8B0A2]">
                    Your bag is empty.{" "}
                    <Link href="/shop" className="text-[#E6C184] underline">
                      Add sample decants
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
                          <div className="w-14 h-14 bg-[#131314] border border-[#33302B] overflow-hidden flex-shrink-0 relative">
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#C9A66B] text-[#131314] text-[10px] font-bold rounded-full flex items-center justify-center">
                              {item.quantity}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm text-[#F5F1E9] truncate">
                              {product.name}
                            </h4>
                            <p className="text-xs text-[#B8B0A2]">
                              {item.size} • {sizeObj.spraysApprox}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm text-[#E6C184] font-semibold">
                          {formatINR(sizeObj.price * item.quantity)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="space-y-2.5 pt-4 border-t border-[#33302B] mb-6 text-sm">
                <div className="flex justify-between text-[#B8B0A2]">
                  <span>Subtotal</span>
                  <span>{formatINR(cartSubtotal)}</span>
                </div>
                <div className="flex justify-between text-[#B8B0A2]">
                  <span>Shipping</span>
                  <span className="text-[#E6C184] uppercase tracking-wider text-xs font-semibold">
                    Pan-India (Demo)
                  </span>
                </div>
                <div className="flex justify-between pt-3 border-t border-[#33302B]">
                  <span className="font-editorial text-lg text-[#F5F1E9]">Total</span>
                  <span className="font-editorial text-xl text-[#E6C184]">
                    {formatINR(cartTotal)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={cart.length === 0}
                className="w-full bg-[#C9A66B] hover:bg-[#E6C184] disabled:opacity-40 text-[#131314] py-4 px-6 text-xs uppercase font-bold tracking-[0.16em] transition-colors flex items-center justify-center gap-2"
              >
                <span>Complete Demo Order</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="grid grid-cols-2 gap-2 mt-6 pt-5 border-t border-[#33302B] text-center">
                <div className="flex flex-col items-center gap-1">
                  <ShieldCheck className="w-4 h-4 text-[#C9A66B]" />
                  <span className="text-[11px] text-[#B8B0A2]">Demo Flow Only</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Truck className="w-4 h-4 text-[#C9A66B]" />
                  <span className="text-[11px] text-[#B8B0A2]">Hyderabad • Pan-India</span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
