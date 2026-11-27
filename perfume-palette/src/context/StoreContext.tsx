"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { PRODUCTS, Product } from "@/data/products";

export interface CartItem {
  productId: string;
  size: "50ml" | "100ml";
  quantity: number;
}

interface StoreContextValue {
  cart: CartItem[];
  wishlist: string[];
  selectedSamples: string[];
  promoCode: string;
  promoDiscountRate: number;
  mobileMenuOpen: boolean;
  wishlistOpen: boolean;
  quizOpen: boolean;
  whatsappModalOpen: boolean;
  whatsappModalProduct: Product | null;
  toastMessage: string | null;
  addToCart: (productId: string, size?: "50ml" | "100ml", quantity?: number) => void;
  updateCartQuantity: (productId: string, size: "50ml" | "100ml", delta: number) => void;
  removeFromCart: (productId: string, size: "50ml" | "100ml") => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  toggleSample: (sample: string) => void;
  applyPromoCode: (code: string) => { ok: boolean; message: string };
  setMobileMenuOpen: (open: boolean) => void;
  setWishlistOpen: (open: boolean) => void;
  setQuizOpen: (open: boolean) => void;
  openWhatsappModal: (product?: Product | null) => void;
  closeWhatsappModal: () => void;
  showToast: (message: string) => void;
  cartCount: number;
  cartSubtotal: number;
  cartDiscount: number;
  cartTotal: number;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const DEFAULT_CART: CartItem[] = [
  { productId: "santal-noir-absolu", size: "100ml", quantity: 1 },
  { productId: "cedrat-eclat", size: "50ml", quantity: 1 },
];

const DEFAULT_WISHLIST: string[] = ["santal-noir-absolu", "rose-imperiale"];

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(DEFAULT_CART);
  const [wishlist, setWishlist] = useState<string[]>(DEFAULT_WISHLIST);
  const [selectedSamples, setSelectedSamples] = useState<string[]>([
    "Oud Impérial Extrait (2ml)",
    "Iris Noir (2ml)",
  ]);
  const [promoCode, setPromoCode] = useState<string>("");
  const [promoDiscountRate, setPromoDiscountRate] = useState<number>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
  const [whatsappModalProduct, setWhatsappModalProduct] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("pp_demo_cart");
      const savedWishlist = localStorage.getItem("pp_demo_wishlist");
      const savedSamples = localStorage.getItem("pp_demo_samples");
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
      if (savedWishlist) {
        const parsed = JSON.parse(savedWishlist);
        if (Array.isArray(parsed)) setWishlist(parsed);
      }
      if (savedSamples) {
        const parsed = JSON.parse(savedSamples);
        if (Array.isArray(parsed)) setSelectedSamples(parsed);
      }
    } catch {
      // ignore storage errors in restricted contexts
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("pp_demo_cart", JSON.stringify(cart));
      localStorage.setItem("pp_demo_wishlist", JSON.stringify(wishlist));
      localStorage.setItem("pp_demo_samples", JSON.stringify(selectedSamples));
    } catch {
      // ignore
    }
  }, [cart, wishlist, selectedSamples, hydrated]);

  const showToast = (message: string) => {
    setToastMessage(message);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const addToCart = (
    productId: string,
    size: "50ml" | "100ml" = "100ml",
    quantity = 1
  ) => {
    const product = PRODUCTS.find((p) => p.id === productId);
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === productId && i.size === size);
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [...prev, { productId, size, quantity }];
    });
    if (product) {
      showToast(`Added ${product.name} (${size}) to your bag`);
    }
  };

  const updateCartQuantity = (
    productId: string,
    size: "50ml" | "100ml",
    delta: number
  ) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId && item.size === size) {
            return { ...item, quantity: item.quantity + delta };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (productId: string, size: "50ml" | "100ml") => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.size === size))
    );
    showToast("Item removed from bag");
  };

  const clearCart = () => {
    setCart([]);
    setPromoCode("");
    setPromoDiscountRate(0);
  };

  const toggleWishlist = (productId: string) => {
    const product = PRODUCTS.find((p) => p.id === productId);
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      if (exists) {
        if (product) showToast(`Removed ${product.name} from wishlist`);
        return prev.filter((id) => id !== productId);
      }
      if (product) showToast(`Saved ${product.name} to wishlist`);
      return [...prev, productId];
    });
  };

  const toggleSample = (sample: string) => {
    setSelectedSamples((prev) => {
      if (prev.includes(sample)) {
        return prev.filter((s) => s !== sample);
      }
      if (prev.length >= 2) {
        return [prev[1], sample];
      }
      return [...prev, sample];
    });
  };

  const applyPromoCode = (raw: string) => {
    const code = raw.trim().toUpperCase();
    if (!code) {
      setPromoCode("");
      setPromoDiscountRate(0);
      return { ok: false, message: "Enter a sample code like ATELIER10." };
    }
    if (code === "ATELIER10" || code === "BRINGX10") {
      setPromoCode(code);
      setPromoDiscountRate(0.1);
      return { ok: true, message: `Demo code ${code} applied (10% off).` };
    }
    if (code === "PALETTE15") {
      setPromoCode(code);
      setPromoDiscountRate(0.15);
      return { ok: true, message: `Demo code ${code} applied (15% off).` };
    }
    return {
      ok: false,
      message: "Try demo code ATELIER10 or PALETTE15 for presentation.",
    };
  };

  const openWhatsappModal = (product: Product | null = null) => {
    setWhatsappModalProduct(product);
    setWhatsappModalOpen(true);
  };

  const closeWhatsappModal = () => {
    setWhatsappModalOpen(false);
  };

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(() => {
    return cart.reduce((acc, item) => {
      const product = PRODUCTS.find((p) => p.id === item.productId);
      const sizeObj = product?.sizes.find((s) => s.label === item.size) || product?.sizes[0];
      return acc + (sizeObj?.price ?? 0) * item.quantity;
    }, 0);
  }, [cart]);

  const cartDiscount = useMemo(
    () => Math.round(cartSubtotal * promoDiscountRate),
    [cartSubtotal, promoDiscountRate]
  );

  const cartTotal = useMemo(
    () => Math.max(0, cartSubtotal - cartDiscount),
    [cartSubtotal, cartDiscount]
  );

  return (
    <StoreContext.Provider
      value={{
        cart,
        wishlist,
        selectedSamples,
        promoCode,
        promoDiscountRate,
        mobileMenuOpen,
        wishlistOpen,
        quizOpen,
        whatsappModalOpen,
        whatsappModalProduct,
        toastMessage,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        toggleSample,
        applyPromoCode,
        setMobileMenuOpen,
        setWishlistOpen,
        setQuizOpen,
        openWhatsappModal,
        closeWhatsappModal,
        showToast,
        cartCount,
        cartSubtotal,
        cartDiscount,
        cartTotal,
      }}
    >
      {children}
      {/* Internal modal state marker */}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return ctx;
}
