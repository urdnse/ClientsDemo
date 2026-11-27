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
    <div className="flex flex-col w-full min-h-[70vh] bg-surface text-on-surface">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-10 md:py-14">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-primary mb-1 block">
              Sample Selection
            </span>
            <h1 className="font-editorial text-3xl md:text-4xl text-on-surface">
              Your Shopping Bag{" "}
              <span className="text-primary font-sans text-lg font-normal">
                ({cartCount} {cartCount === 1 ? "item" : "items"})
              </span>
            </h1>
          </div>
          <Link
            href="/shop"
            className="text-xs uppercase tracking-wider text-on-surface-variant hover:text-primary transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Continue Exploring Collection
          </Link>
        </div>

        {cart.length === 0 ? (
          <div className="bg-surface-container-low border border-outline-variant/20 rounded-xl p-12 text-center space-y-5">
            <ShoppingBag className="w-12 h-12 text-primary mx-auto opacity-80" />
            <h2 className="font-editorial text-2xl text-on-surface">
              Your Shopping Bag is Empty
            </h2>
            <p className="text-sm text-on-surface-variant max-w-md mx-auto">
              Explore our curated collection of sample fragrances to preview the bag and checkout flow.
            </p>
            <Link
              href="/shop"
              className="inline-block bg-primary text-on-primary px-8 py-3.5 text-xs uppercase font-bold tracking-[0.15em] hover:bg-primary-fixed transition-colors"
            >
              Explore Collection
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Column: Cart Items */}
            <div className="lg:col-span-8 flex flex-col gap-5">
              {cart.map((item) => {
                const product = PRODUCTS.find((p) => p.id === item.productId);
                if (!product) return null;
                const sizeObj =
                  product.sizes.find((s) => s.label === item.size) ?? product.sizes[0];
                const lineSubtotal = sizeObj.price * item.quantity;

                return (
                  <div
                    key={`${item.productId}-${item.size}`}
                    className="bg-surface-container-low p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-outline-variant/15 hover:bg-surface-container transition-colors"
                  >
                    <div className="flex items-center gap-5 w-full sm:w-auto">
                      <Link
                        href={`/product/${product.slug}`}
                        className="w-20 h-28 sm:w-24 sm:h-32 bg-surface-container-high flex-shrink-0 overflow-hidden"
                      >
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-primary uppercase tracking-widest mb-1">
                          {product.collectionLabel}
                        </span>
                        <Link
                          href={`/product/${product.slug}`}
                          className="font-editorial text-lg text-on-surface hover:text-primary transition-colors mb-1"
                        >
                          {product.name}
                        </Link>
                        <p className="text-xs text-on-surface-variant mb-2">
                          Size: {item.size} Edition
                        </p>
                        <span className="text-sm font-medium text-on-surface">
                          {formatINR(sizeObj.price)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-6 sm:gap-8 border-t sm:border-t-0 border-outline-variant/15 pt-4 sm:pt-0">
                      {/* Quantity Controls */}
                      <div className="flex items-center bg-surface-container-high border border-outline-variant/20">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateCartQuantity(item.productId, item.size, -1)}
                          className="w-9 h-9 flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-medium text-on-surface">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateCartQuantity(item.productId, item.size, 1)}
                          className="w-9 h-9 flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Subtotal */}
                      <div className="text-right min-w-[90px]">
                        <span className="text-[10px] text-on-surface-variant uppercase block mb-0.5">
                          Subtotal
                        </span>
                        <span className="text-base font-medium text-primary">
                          {formatINR(lineSubtotal)}
                        </span>
                      </div>

                      {/* Remove */}
                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => removeFromCart(item.productId, item.size)}
                        className="p-2 text-on-surface-variant hover:text-error transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Complimentary Discovery Samples */}
              <div className="bg-surface-container-low p-5 sm:p-6 border border-outline-variant/15 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <Gift className="w-7 h-7 text-primary flex-shrink-0" />
                    <div>
                      <h4 className="text-base font-editorial text-on-surface">
                        Complimentary Discovery Samples ({selectedSamples.length}/2 selected)
                      </h4>
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {selectedSamples.length > 0
                          ? selectedSamples.join(" • ")
                          : "Select 2 free sample vials with your demo order."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSamplesOpen((o) => !o)}
                    className="px-4 py-2 text-xs uppercase tracking-wider border border-primary text-primary hover:bg-primary/10 transition-colors self-start sm:self-auto"
                  >
                    {samplesOpen ? "Done" : "Choose Samples"}
                  </button>
                </div>

                {samplesOpen && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-outline-variant/20">
                    {DISCOVERY_SAMPLES.map((sample) => {
                      const active = selectedSamples.includes(sample);
                      return (
                        <button
                          key={sample}
                          type="button"
                          onClick={() => toggleSample(sample)}
                          className={`p-3 text-left text-xs flex items-center justify-between border transition-colors ${
                            active
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-outline-variant/25 bg-surface-container text-on-surface-variant hover:text-on-surface"
                          }`}
                        >
                          <span>{sample}</span>
                          {active && <Check className="w-4 h-4" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Order Summary */}
            <div className="lg:col-span-4 bg-surface-container-low p-6 flex flex-col gap-6 sticky top-24 border border-outline-variant/15">
              <h3 className="font-editorial text-xl text-on-surface pb-4 border-b border-outline-variant/20">
                Order Summary
              </h3>

              <div className="flex flex-col gap-3.5">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-on-surface-variant">Bag Subtotal</span>
                  <span className="text-on-surface font-medium">
                    {formatINR(cartSubtotal)}
                  </span>
                </div>
                {cartDiscount > 0 && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-primary">Demo Promo ({promoCode})</span>
                    <span className="text-primary font-medium">
                      −{formatINR(cartDiscount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center text-sm">
                  <span className="text-on-surface-variant">Delivery</span>
                  <span className="text-primary text-[11px] uppercase tracking-wider font-bold">
                    Complimentary Express
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm pb-4 border-b border-outline-variant/20">
                  <span className="text-on-surface-variant">Estimated Tax / GST</span>
                  <span className="text-on-surface">Included</span>
                </div>
                <div className="flex justify-between items-center pt-1">
                  <span className="font-editorial text-lg text-on-surface">Total</span>
                  <span className="font-editorial text-2xl text-primary">
                    {formatINR(cartTotal)}
                  </span>
                </div>
              </div>

              {/* Promo Code */}
              <form onSubmit={handleApplyPromo} className="flex flex-col gap-2">
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider">
                  Have a demo code? (Try ATELIER10)
                </label>
                <div className="flex">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter promo code"
                    className="bg-surface-container px-3.5 py-2.5 text-xs text-on-surface outline-none w-full border border-outline-variant/30 focus:border-primary transition-colors"
                  />
                  <button
                    type="submit"
                    className="bg-surface-container-high text-on-surface px-4 text-xs uppercase font-bold hover:bg-primary hover:text-on-primary transition-colors"
                  >
                    Apply
                  </button>
                </div>
                {promoFeedback && (
                  <p className="text-[11px] text-primary">{promoFeedback}</p>
                )}
              </form>

              <Link
                href="/checkout"
                className="w-full bg-primary text-on-primary py-4 text-center text-xs uppercase font-bold tracking-[0.16em] hover:bg-primary-fixed transition-colors block"
              >
                Proceed to Demo Checkout
              </Link>

              <div className="grid grid-cols-3 gap-2 pt-4 border-t border-outline-variant/20 text-center">
                <div className="flex flex-col items-center gap-1">
                  <Lock className="w-4 h-4 text-primary" />
                  <span className="text-[10px] text-on-surface-variant">Demo Flow</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Truck className="w-4 h-4 text-primary" />
                  <span className="text-[10px] text-on-surface-variant">Insured Transit</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  <span className="text-[10px] text-on-surface-variant">Sample Content</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
