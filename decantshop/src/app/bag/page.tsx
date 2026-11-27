"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import { PRODUCTS, formatINR } from "@/data/products";
import { useStore } from "@/context/StoreContext";
import { buildCartEnquiryUrl } from "@/lib/whatsapp";

export default function ShoppingBagPage() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartTotal,
    updateCartQuantity,
    removeFromCart,
  } = useStore();

  return (
    <div className="flex flex-col w-full min-h-[70vh] bg-[#131314] text-[#F5F1E9]">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-10 md:py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#C9A66B] font-semibold mb-1 block">
              Decant Shop Cart Demo
            </span>
            <h1 className="font-editorial text-3xl md:text-4xl text-[#F5F1E9]">
              Your Shopping Bag{" "}
              <span className="text-[#E6C184] font-sans text-lg font-normal">
                ({cartCount} {cartCount === 1 ? "decant" : "decants"})
              </span>
            </h1>
          </div>
          <Link
            href="/shop"
            className="text-xs uppercase tracking-wider text-[#B8B0A2] hover:text-[#E6C184] transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Continue Browsing Decants
          </Link>
        </div>

        {cart.length === 0 ? (
          <div className="bg-[#1C1B1C] border border-[#33302B] p-12 text-center space-y-5">
            <ShoppingBag className="w-12 h-12 text-[#C9A66B] mx-auto" />
            <h2 className="font-editorial text-2xl text-[#F5F1E9]">
              Your bag is waiting for something special.
            </h2>
            <p className="text-sm text-[#B8B0A2] max-w-md mx-auto">
              Explore our 3ml, 5ml, 10ml, and 20ml perfume decants to begin your selection.
            </p>
            <Link
              href="/shop"
              className="inline-block bg-[#C9A66B] text-[#131314] px-8 py-3.5 text-xs uppercase font-bold tracking-[0.15em] hover:bg-[#E6C184] transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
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
                    className="bg-[#1C1B1C] p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border border-[#33302B]"
                  >
                    <div className="flex items-center gap-5 w-full sm:w-auto">
                      <Link
                        href={`/product/${product.slug}`}
                        className="w-20 h-28 sm:w-24 sm:h-28 bg-[#131314] flex-shrink-0 overflow-hidden border border-[#33302B]"
                      >
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-[#C9A66B] uppercase tracking-widest font-semibold mb-1">
                          {product.collectionLabel}
                        </span>
                        <Link
                          href={`/product/${product.slug}`}
                          className="font-editorial text-lg text-[#F5F1E9] hover:text-[#E6C184] transition-colors mb-1"
                        >
                          {product.name}
                        </Link>
                        <p className="text-xs text-[#B8B0A2] mb-2">
                          Size: {item.size} ({sizeObj.spraysApprox})
                        </p>
                        <span className="text-sm font-medium text-[#E6C184]">
                          {formatINR(sizeObj.price)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-6 sm:gap-8 border-t sm:border-t-0 border-[#33302B] pt-4 sm:pt-0">
                      <div className="flex items-center bg-[#131314] border border-[#33302B]">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateCartQuantity(item.productId, item.size, -1)}
                          className="w-9 h-9 flex items-center justify-center text-[#B8B0A2] hover:text-[#F5F1E9]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-medium text-[#F5F1E9]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateCartQuantity(item.productId, item.size, 1)}
                          className="w-9 h-9 flex items-center justify-center text-[#B8B0A2] hover:text-[#F5F1E9]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right min-w-[90px]">
                        <span className="text-[10px] text-[#B8B0A2] uppercase block mb-0.5">
                          Subtotal
                        </span>
                        <span className="text-base font-semibold text-[#E6C184]">
                          {formatINR(lineSubtotal)}
                        </span>
                      </div>

                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => removeFromCart(item.productId, item.size)}
                        className="p-2 text-[#B8B0A2] hover:text-[#FFB4AB] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-4 bg-[#1C1B1C] p-6 flex flex-col gap-6 sticky top-24 border border-[#33302B]">
              <h3 className="font-editorial text-xl text-[#F5F1E9] pb-4 border-b border-[#33302B]">
                Order Summary (Demo)
              </h3>

              <div className="flex flex-col gap-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-[#B8B0A2]">Bag Subtotal</span>
                  <span className="text-[#F5F1E9] font-medium">
                    {formatINR(cartSubtotal)}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm pb-4 border-b border-[#33302B]">
                  <span className="text-[#B8B0A2]">Shipping</span>
                  <span className="text-[#E6C184] text-[11px] uppercase tracking-wider font-semibold">
                    Pan-India (Demo)
                  </span>
                </div>
                <div className="flex justify-between items-center pt-1">
                  <span className="font-editorial text-lg text-[#F5F1E9]">Total</span>
                  <span className="font-editorial text-2xl text-[#E6C184]">
                    {formatINR(cartTotal)}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <a
                  href={buildCartEnquiryUrl(cart, PRODUCTS, cartTotal)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-[#25D366]/10 border border-[#25D366]/45 text-[#25D366] py-3.5 text-center text-xs uppercase font-bold tracking-[0.14em] hover:bg-[#25D366]/20 transition-colors flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Enquire on WhatsApp</span>
                </a>

                <Link
                  href="/checkout"
                  className="w-full bg-[#C9A66B] text-[#131314] py-4 text-center text-xs uppercase font-bold tracking-[0.16em] hover:bg-[#E6C184] transition-colors block"
                >
                  Proceed to Demo Checkout
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-4 border-t border-[#33302B] text-center">
                <div className="flex flex-col items-center gap-1">
                  <Lock className="w-4 h-4 text-[#C9A66B]" />
                  <span className="text-[10px] text-[#B8B0A2]">Demo Flow</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Truck className="w-4 h-4 text-[#C9A66B]" />
                  <span className="text-[10px] text-[#B8B0A2]">Pan-India</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-[#C9A66B]" />
                  <span className="text-[10px] text-[#B8B0A2]">Not Live</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
