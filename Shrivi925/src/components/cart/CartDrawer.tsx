"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function CartDrawer() {
  const {
    cart,
    isCartOpen,
    setCartOpen,
    updateQuantity,
    removeFromCart,
    cartCount,
  } = useStore();

  const cartSubtotal = cart.reduce(
    (sum, item) => sum + (item.product.illustrativeAmount || 1499) * item.quantity,
    0
  );

  return (
    <AnimatePresence>
      {isCartOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setCartOpen(false);
          }}
          className="fixed inset-0 z-50 bg-charcoal/50 flex justify-end"
        >
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            aria-label="Shopping Bag"
            className="w-full max-w-md bg-surface-container h-full flex flex-col border-l border-outline"
          >
            <div className="p-lg border-b border-outline flex items-center justify-between">
              <div className="flex items-center gap-sm">
                <ShoppingBag className="w-5 h-5 text-primary" strokeWidth={1.6} />
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Shopping Bag ({cartCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="p-xs text-on-surface hover:text-primary"
                aria-label="Close shopping bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-lg flex flex-col gap-md">
              {cart.length === 0 ? (
                <div className="my-auto text-center py-2xl flex flex-col items-center gap-md">
                  <ShoppingBag className="w-10 h-10 text-muted-grey" strokeWidth={1.3} />
                  <p className="font-headline text-headline-sm text-on-surface">
                    Your Shopping Bag Is Empty
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant max-w-xs">
                    Explore our 925 sterling silver collection to add your favourite pieces.
                  </p>
                  <Link
                    href="/collections"
                    onClick={() => setCartOpen(false)}
                    className="bg-primary text-on-primary hover:bg-primary-hover px-lg py-sm rounded-sm font-label text-label-md uppercase tracking-widest"
                  >
                    Explore Collection
                  </Link>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={`${item.product.id}-${item.selectedFinish}-${item.selectedSize ?? ""}`}
                    className="flex gap-md border-b border-outline pb-md"
                  >
                    <Link
                      href={`/products/${item.product.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="w-20 h-24 bg-surface-container-low rounded-sm overflow-hidden shrink-0 border border-outline"
                    >
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-sm">
                          <Link
                            href={`/products/${item.product.slug}`}
                            onClick={() => setCartOpen(false)}
                            className="font-title text-title-md text-on-surface hover:text-primary"
                          >
                            {item.product.name}
                          </Link>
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
                        <p className="font-body text-body-sm text-on-surface-variant">
                          {item.selectedFinish}
                          {item.selectedSize ? ` · ${item.selectedSize}` : ""}
                        </p>
                      </div>

                      <div className="flex items-center justify-between mt-sm">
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
                          <span className="px-sm font-body text-body-sm tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                item.product.id,
                                item.quantity + 1,
                                item.selectedFinish,
                                item.selectedSize
                              )
                            }
                            disabled={
                              typeof item.product.stock === "number" &&
                              item.quantity >= item.product.stock
                            }
                            className="p-xs px-sm text-on-surface hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="font-body text-body-sm text-on-surface tabular-nums">
                          {item.product.priceDisplay}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-lg border-t border-outline bg-surface flex flex-col gap-md">
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-on-surface-variant">
                    Estimated Subtotal
                  </span>
                  <span className="font-title text-title-md text-on-surface tabular-nums font-bold">
                    ₹{cartSubtotal.toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">
                  BIS Hallmark Certificate &amp; signature gift box included.
                </p>
                <div className="grid grid-cols-2 gap-sm">
                  <Link
                    href="/cart"
                    onClick={() => setCartOpen(false)}
                    className="inline-flex items-center justify-center border border-primary text-primary hover:bg-primary hover:text-on-primary py-md px-md rounded-sm font-label text-label-md uppercase tracking-widest transition-colors"
                  >
                    View Bag
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setCartOpen(false)}
                    className="inline-flex items-center justify-center bg-primary text-on-primary hover:bg-primary-hover py-md px-md rounded-sm font-label text-label-md uppercase tracking-widest transition-colors"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
