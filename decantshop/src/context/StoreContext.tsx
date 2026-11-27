"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { DecantSizeLabel, PRODUCTS, Product } from "@/data/products";

export interface CartItem {
  productId: string;
  size: DecantSizeLabel;
  quantity: number;
}

interface StoreContextValue {
  cart: CartItem[];
  wishlist: string[];
  selectedSamples: string[];
  mobileMenuOpen: boolean;
  wishlistOpen: boolean;
  quizOpen: boolean;
  whatsappModalOpen: boolean;
  whatsappModalProduct: Product | null;
  toastMessage: string | null;
  addToCart: (productId: string, size?: DecantSizeLabel, quantity?: number) => void;
  updateCartQuantity: (productId: string, size: DecantSizeLabel, delta: number) => void;
  removeFromCart: (productId: string, size: DecantSizeLabel) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  toggleSample: (sample: string) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setWishlistOpen: (open: boolean) => void;
  setQuizOpen: (open: boolean) => void;
  openWhatsappModal: (product?: Product | null) => void;
  closeWhatsappModal: () => void;
  showToast: (message: string) => void;
  cartCount: number;
  cartSubtotal: number;
  cartTotal: number;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const STORAGE_KEYS = {
  cart: "ds_cart_v2",
  wishlist: "ds_wishlist_v2",
  samples: "ds_samples_v2",
} as const;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [selectedSamples, setSelectedSamples] = useState<string[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
  const [whatsappModalProduct, setWhatsappModalProduct] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      // Clear legacy v1 seeded demo storage once so fresh sessions start empty
      localStorage.removeItem("ds_demo_cart");
      localStorage.removeItem("ds_demo_wishlist");
      localStorage.removeItem("ds_demo_samples");

      const savedCart = localStorage.getItem(STORAGE_KEYS.cart);
      const savedWishlist = localStorage.getItem(STORAGE_KEYS.wishlist);
      const savedSamples = localStorage.getItem(STORAGE_KEYS.samples);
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
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
      localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlist));
      localStorage.setItem(STORAGE_KEYS.samples, JSON.stringify(selectedSamples));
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
    size: DecantSizeLabel = "10ml",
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
    size: DecantSizeLabel,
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

  const removeFromCart = (productId: string, size: DecantSizeLabel) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.size === size))
    );
    showToast("Item removed from bag");
  };

  const clearCart = () => {
    setCart([]);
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

  const cartTotal = cartSubtotal;

  return (
    <StoreContext.Provider
      value={{
        cart,
        wishlist,
        selectedSamples,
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
        setMobileMenuOpen,
        setWishlistOpen,
        setQuizOpen,
        openWhatsappModal,
        closeWhatsappModal,
        showToast,
        cartCount,
        cartSubtotal,
        cartTotal,
      }}
    >
      {children}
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
