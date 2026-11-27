"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Gift,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import { DISCOVERY_SAMPLES, PRODUCTS, formatINR } from "@/data/products";
import { useStore } from "@/context/StoreContext";

export default function ShoppingBagPage() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartDiscount,
    cartTotal,
    promoCode,
    selectedSamples,
    updateCartQuantity,
    removeFromCart,
    toggleSample,
    applyPromoCode,
    showToast,
  } = useStore();

  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);
  const [samplesOpen, setSamplesOpen] = useState(false);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput);
    setPromoFeedback(res.message);
    if (res.ok) showToast(res.message);
  };

  return (
    <div className="flex flex-col w-full min-h-[70vh] bg-[#FAF8F3] text-[#202020]">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-10 md:py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#B99A65] font-semibold mb-1 block">
              Sample Cart Demo
            </span>
            <h1 className="font-editorial text-3xl md:text-4xl text-[#202020]">
              Your Shopping Bag{" "}
              <span className="text-[#77736D] font-sans text-lg font-normal">
                ({cartCount} {cartCount === 1 ? "item" : "items"})
              </span>
            </h1>
          </div>
          <Link
            href="/shop"
            className="text-xs uppercase tracking-wider text-[#77736D] hover:text-[#202020] transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Continue Exploring Collection
          </Link>
        </div>

        {cart.length === 0 ? (
          <div className="bg-white border border-[#E2DCD0] p-12 text-center space-y-5">
            <ShoppingBag className="w-12 h-12 text-[#B99A65] mx-auto" />
            <h2 className="font-editorial text-2xl text-[#202020]">
              Your Shopping Bag is Empty
            </h2>
            <p className="text-sm text-[#77736D] max-w-md mx-auto">
              Add sample fragrances from our catalogue to preview the bag and demo checkout flow.
            </p>
            <Link
              href="/shop"
              className="inline-block bg-[#202020] text-white px-8 py-3.5 text-xs uppercase font-semibold tracking-[0.15em] hover:bg-[#B99A65] transition-colors"
            >
              Explore Collection
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Cart Items */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              {cart.map((item) => {
                const product = PRODUCTS.find((p) => p.id === item.productId);
                if (!product) return null;
                const sizeObj =
                  product.sizes.find((s) => s.label === item.size) ?? product.sizes[0];
                const lineSubtotal = sizeObj.price * item.quantity;

                return (
                  <div
                    key={`${item.productId}-${item.size}`}
                    className="bg-white p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-[#E2DCD0]"
                  >
                    <div className="flex items-center gap-5 w-full sm:w-auto">
                      <Link
                        href={`/product/${product.slug}`}
                        className="w-20 h-28 sm:w-24 sm:h-28 bg-[#FAF8F3] flex-shrink-0 overflow-hidden border border-[#EDE7DC]"
                      >
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-[#B99A65] uppercase tracking-widest font-semibold mb-1">
                          {product.collectionLabel}
                        </span>
                        <Link
                          href={`/product/${product.slug}`}
                          className="font-editorial text-lg text-[#202020] hover:text-[#B99A65] transition-colors mb-1"
                        >
                          {product.name}
                        </Link>
                        <p className="text-xs text-[#77736D] mb-2">
                          Size: {item.size} Edition
                        </p>
                        <span className="text-sm font-medium text-[#202020]">
                          {formatINR(sizeObj.price)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-6 sm:gap-8 border-t sm:border-t-0 border-[#EDE7DC] pt-4 sm:pt-0">
                      <div className="flex items-center bg-[#FAF8F3] border border-[#E2DCD0]">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateCartQuantity(item.productId, item.size, -1)}
                          className="w-9 h-9 flex items-center justify-center text-[#77736D] hover:text-[#202020]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-medium text-[#202020]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateCartQuantity(item.productId, item.size, 1)}
                          className="w-9 h-9 flex items-center justify-center text-[#77736D] hover:text-[#202020]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right min-w-[90px]">
                        <span className="text-[10px] text-[#77736D] uppercase block mb-0.5">
                          Subtotal
                        </span>
                        <span className="text-base font-semibold text-[#202020]">
                          {formatINR(lineSubtotal)}
                        </span>
                      </div>

                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => removeFromCart(item.productId, item.size)}
                        className="p-2 text-[#77736D] hover:text-[#B91C1C] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Complimentary Samples */}
              <div className="bg-white p-5 sm:p-6 border border-[#E2DCD0] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <Gift className="w-7 h-7 text-[#B99A65] flex-shrink-0" />
                    <div>
                      <h4 className="text-base font-editorial text-[#202020]">
                        Sample Discovery Vials ({selectedSamples.length}/2 selected)
                      </h4>
                      <p className="text-xs text-[#77736D] mt-0.5">
                        {selectedSamples.length > 0
                          ? selectedSamples.join(" • ")
                          : "Select 2 sample vials for demo preview."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSamplesOpen((o) => !o)}
                    className="px-4 py-2 text-xs uppercase tracking-wider border border-[#202020] text-[#202020] hover:bg-[#202020] hover:text-white transition-colors self-start sm:self-auto"
                  >
                    {samplesOpen ? "Done" : "Choose Samples"}
                  </button>
                </div>

                {samplesOpen && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-[#EDE7DC]">
                    {DISCOVERY_SAMPLES.map((sample) => {
                      const active = selectedSamples.includes(sample);
                      return (
                        <button
                          key={sample}
                          type="button"
                          onClick={() => toggleSample(sample)}
                          className={`p-3 text-left text-xs flex items-center justify-between border transition-colors ${
                            active
                              ? "border-[#202020] bg-[#FAF8F3] text-[#202020] font-semibold"
                              : "border-[#E2DCD0] bg-white text-[#77736D] hover:text-[#202020]"
                          }`}
                        >
                          <span>{sample}</span>
                          {active && <Check className="w-4 h-4 text-[#B99A65]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-4 bg-white p-6 flex flex-col gap-6 sticky top-24 border border-[#E2DCD0]">
              <h3 className="font-editorial text-xl text-[#202020] pb-4 border-b border-[#EDE7DC]">
                Order Summary
              </h3>

              <div className="flex flex-col gap-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-[#77736D]">Bag Subtotal</span>
                  <span className="text-[#202020] font-medium">
                    {formatINR(cartSubtotal)}
                  </span>
                </div>
                {cartDiscount > 0 && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-[#B99A65]">Demo Code ({promoCode})</span>
                    <span className="text-[#B99A65] font-medium">
                      −{formatINR(cartDiscount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center text-sm">
                  <span className="text-[#77736D]">Delivery</span>
                  <span className="text-[#202020] text-[11px] uppercase tracking-wider font-semibold">
                    Sample Placeholder
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm pb-4 border-b border-[#EDE7DC]">
                  <span className="text-[#77736D]">Estimated Tax</span>
                  <span className="text-[#202020]">Included (Sample)</span>
                </div>
                <div className="flex justify-between items-center pt-1">
                  <span className="font-editorial text-lg text-[#202020]">Total</span>
                  <span className="font-editorial text-2xl text-[#202020]">
                    {formatINR(cartTotal)}
                  </span>
                </div>
              </div>

              <form onSubmit={handleApplyPromo} className="flex flex-col gap-2">
                <label className="text-[10px] text-[#77736D] uppercase tracking-wider">
                  Demo Promo Code (Try ATELIER10)
                </label>
                <div className="flex">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter promo code"
                    className="bg-[#FAF8F3] px-3.5 py-2.5 text-xs text-[#202020] outline-none w-full border border-[#E2DCD0] focus:border-[#B99A65]"
                  />
                  <button
                    type="submit"
                    className="bg-[#EDE7DC] text-[#202020] px-4 text-xs uppercase font-semibold hover:bg-[#202020] hover:text-white transition-colors"
                  >
                    Apply
                  </button>
                </div>
                {promoFeedback && (
                  <p className="text-[11px] text-[#B99A65]">{promoFeedback}</p>
                )}
              </form>

              <Link
                href="/checkout"
                className="w-full bg-[#202020] text-white py-4 text-center text-xs uppercase font-semibold tracking-[0.16em] hover:bg-[#B99A65] transition-colors block"
              >
                Proceed to Demo Checkout
              </Link>

              <div className="grid grid-cols-3 gap-2 pt-4 border-t border-[#EDE7DC] text-center">
                <div className="flex flex-col items-center gap-1">
                  <Lock className="w-4 h-4 text-[#B99A65]" />
                  <span className="text-[10px] text-[#77736D]">Demo Flow</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Truck className="w-4 h-4 text-[#B99A65]" />
                  <span className="text-[10px] text-[#77736D]">Sample Shipping</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-[#B99A65]" />
                  <span className="text-[10px] text-[#77736D]">Not Live</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
