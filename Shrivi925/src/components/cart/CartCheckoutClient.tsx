"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, Lock, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useStore } from "@/context/StoreContext";

interface CartCheckoutClientProps {
  mode: "cart" | "checkout";
}

export function CartCheckoutClient({ mode }: CartCheckoutClientProps) {
  const router = useRouter();
  const { cart, cartCount, updateQuantity, removeFromCart, showToast } = useStore();
  const [coupon, setCoupon] = useState("");
  const [couponApplied, setCouponApplied] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "online">("cod");

  const [form, setForm] = useState({
    fullName: "Ananya Sharma",
    email: "ananya.sharma@example.com",
    phone: "+91 98XXX XXXXX",
    address: "42 Heritage Residency, M.G. Road",
    city: "Jaipur",
    state: "Rajasthan",
    pincode: "302001",
  });

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupon.trim()) return;
    setCouponApplied(true);
    showToast(`Coupon "${coupon.trim().toUpperCase()}" applied successfully`);
  };

  const handleCheckoutPreview = (e: React.FormEvent) => {
    e.preventDefault();
    router.push("/order-confirmation");
  };

  const subtotal = cart.reduce(
    (sum, item) => sum + (item.product.illustrativeAmount || 1499) * item.quantity,
    0
  );
  const discountAmount = couponApplied ? 200 : 0;
  const grandTotal = Math.max(0, subtotal - discountAmount);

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

      {cart.length === 0 ? (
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
                {cart.map((item) => (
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
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.product.id)}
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
                              updateQuantity(item.product.id, item.quantity - 1)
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
                            onClick={() =>
                              updateQuantity(item.product.id, item.quantity + 1)
                            }
                            className="p-xs px-sm text-on-surface hover:text-primary"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="font-body text-body-md text-on-surface tabular-nums">
                          {item.product.priceDisplay}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Checkout Form */}
            <section className="bg-surface-container border border-outline rounded-sm p-lg">
              <h2 className="font-headline text-headline-sm text-on-surface pb-md mb-md border-b border-outline">
                Delivery Details
              </h2>

              <form id="checkout-preview-form" onSubmit={handleCheckoutPreview} className="flex flex-col gap-md">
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
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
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
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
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
                      value={form.pincode}
                      onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                      className="w-full bg-surface border border-outline rounded-sm px-md py-sm text-body-md focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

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
                          UPI / Cards / NetBanking
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          Instant 256-bit secure gateway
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
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                placeholder="Enter promo code (e.g. SHRIVI200)"
                aria-label="Promo code"
                className="flex-1 bg-surface border border-outline rounded-sm px-md py-sm text-body-sm focus:border-primary focus:outline-none"
              />
              <button
                type="submit"
                className="border border-primary text-primary hover:bg-primary hover:text-on-primary px-md py-sm rounded-sm font-label text-label-sm uppercase tracking-wider transition-colors"
              >
                {couponApplied ? "Applied ✓" : "Apply"}
              </button>
            </form>

            <div className="flex flex-col gap-sm py-md border-y border-outline font-body text-body-md">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Subtotal ({cartCount} {cartCount === 1 ? "item" : "items"})</span>
                <span className="tabular-nums font-semibold">₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              {couponApplied && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon Discount</span>
                  <span className="tabular-nums font-semibold">-₹200</span>
                </div>
              )}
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
                ₹{grandTotal.toLocaleString("en-IN")}
              </span>
            </div>

            <button
              type="submit"
              form="checkout-preview-form"
              className="w-full bg-primary text-on-primary hover:bg-primary-hover py-md px-xl rounded-sm font-label text-label-lg uppercase tracking-widest transition-colors shadow-sm"
            >
              Place Order
            </button>

            <div className="flex items-center justify-between pt-xs font-body text-body-sm text-on-surface-variant">
              <span className="inline-flex items-center gap-xs">
                <Lock className="w-4 h-4 text-primary" /> 256-Bit Secure Checkout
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
