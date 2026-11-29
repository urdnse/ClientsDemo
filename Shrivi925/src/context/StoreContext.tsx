"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { CartItem, DemoAddress, Product } from "@/types";
import { PRODUCTS } from "@/data/products";
import { DEMO_ADDRESSES, DEMO_CUSTOMER } from "@/data/account";

interface StoreContextValue {
  cart: CartItem[];
  wishlist: string[];
  addresses: DemoAddress[];
  demoUser: typeof DEMO_CUSTOMER;
  isSignedIn: boolean;
  isCartOpen: boolean;
  isSearchOpen: boolean;
  toastMessage: string | null;
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number, finish?: string, size?: string) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  addAddress: (address: Omit<DemoAddress, "id">) => void;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  signInDemo: () => void;
  signOutDemo: () => void;
  showToast: (msg: string) => void;
  cartCount: number;
  cartSubtotal: number;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const DEFAULT_CART: CartItem[] = [
  {
    product: PRODUCTS[0],
    quantity: 1,
    selectedFinish: PRODUCTS[0].finishOptions[0],
  },
  {
    product: PRODUCTS[2],
    quantity: 1,
    selectedFinish: PRODUCTS[2].finishOptions[0],
    selectedSize: "18 in",
  },
];

const DEFAULT_WISHLIST: string[] = [PRODUCTS[2].id, PRODUCTS[1].id];

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(DEFAULT_CART);
  const [wishlist, setWishlist] = useState<string[]>(DEFAULT_WISHLIST);
  const [addresses, setAddresses] = useState<DemoAddress[]>(DEMO_ADDRESSES);
  const [isSignedIn, setIsSignedIn] = useState<boolean>(true);
  const [isCartOpen, setCartOpen] = useState<boolean>(false);
  const [isSearchOpen, setSearchOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("shrivi_preview_cart");
      const savedWish = localStorage.getItem("shrivi_preview_wishlist");
      if (savedCart) {
        const parsed = JSON.parse(savedCart) as CartItem[];
        if (Array.isArray(parsed)) setCart(parsed);
      }
      if (savedWish) {
        const parsed = JSON.parse(savedWish) as string[];
        if (Array.isArray(parsed)) setWishlist(parsed);
      }
    } catch {
      // Ignore storage read errors in preview mode
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("shrivi_preview_cart", JSON.stringify(cart));
    } catch {
      // Ignore storage write errors
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("shrivi_preview_wishlist", JSON.stringify(wishlist));
    } catch {
      // Ignore storage write errors
    }
  }, [wishlist, hydrated]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const addToCart = (
    product: Product,
    quantity = 1,
    finish?: string,
    size?: string
  ) => {
    const selectedFinish = finish ?? product.finishOptions[0];
    const selectedSize = size ?? product.sizeOptions?.[0];
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.product.id === product.id &&
          item.selectedFinish === selectedFinish &&
          item.selectedSize === selectedSize
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [...prev, { product, quantity, selectedFinish, selectedSize }];
    });
    showToast(`${product.name} added to bag`);
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => setCart([]);

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      const next = exists
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      showToast(exists ? "Removed from wishlist" : "Saved to wishlist");
      return next;
    });
  };

  const isWishlisted = (productId: string) => wishlist.includes(productId);

  const addAddress = (address: Omit<DemoAddress, "id">) => {
    const newAddr: DemoAddress = {
      ...address,
      id: `addr-${Date.now()}`,
    };
    setAddresses((prev) =>
      address.isDefault
        ? [newAddr, ...prev.map((a) => ({ ...a, isDefault: false }))]
        : [...prev, newAddr]
    );
    showToast("Address saved (Preview)");
  };

  const removeAddress = (id: string) => {
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showToast("Address removed (Preview)");
  };

  const setDefaultAddress = (id: string) => {
    setAddresses((prev) =>
      prev.map((a) => ({ ...a, isDefault: a.id === id }))
    );
    showToast("Default address updated");
  };

  const signInDemo = () => {
    setIsSignedIn(true);
    showToast("Signed in to SHRIVI Preview");
  };

  const signOutDemo = () => {
    setIsSignedIn(false);
    showToast("Signed out of SHRIVI Preview");
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.product.illustrativeAmount * item.quantity,
    0
  );

  return (
    <StoreContext.Provider
      value={{
        cart,
        wishlist,
        addresses,
        demoUser: DEMO_CUSTOMER,
        isSignedIn,
        isCartOpen,
        isSearchOpen,
        toastMessage,
        setCartOpen,
        setSearchOpen,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        toggleWishlist,
        isWishlisted,
        addAddress,
        removeAddress,
        setDefaultAddress,
        signInDemo,
        signOutDemo,
        showToast,
        cartCount,
        cartSubtotal,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
