"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { CartItem, DemoAddress, Product, StoreCategory } from "@/types";
import { DEMO_ADDRESSES, DEMO_CUSTOMER } from "@/data/account";
import { shriviApi } from "@/lib/api-client";
import {
  isProductInStock,
  isPubliclyAvailableProduct,
  isValidApiCategory,
  isValidApiProduct,
  mapApiCategoryToStorefront,
  mapApiProductToStorefront,
} from "@/lib/catalog-mapper";

interface StoreContextValue {
  products: Product[];
  categories: StoreCategory[];
  catalogLoading: boolean;
  catalogError: string | null;
  refreshCatalog: () => Promise<void>;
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
  addToCart: (product: Product, quantity?: number, finish?: string, size?: string) => boolean;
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

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const inFlightRef = useRef<Promise<void> | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [addresses, setAddresses] = useState<DemoAddress[]>(DEMO_ADDRESSES);
  const [isSignedIn, setIsSignedIn] = useState<boolean>(true);
  const [isCartOpen, setCartOpen] = useState<boolean>(false);
  const [isSearchOpen, setSearchOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const refreshCatalog = useCallback(async () => {
    if (inFlightRef.current) {
      return inFlightRef.current;
    }

    const request = (async () => {
      setCatalogLoading(true);
      setCatalogError(null);
      try {
        const [prodRes, catRes] = await Promise.all([
          shriviApi.products.list({ status: "active", limit: 100 }),
          shriviApi.categories.list(),
        ]);

        if (!prodRes.success || !Array.isArray(prodRes.data)) {
          throw new Error(prodRes.error || "Unable to load live jewellery catalogue.");
        }

        const mappedProducts = prodRes.data
          .filter(isValidApiProduct)
          .map(mapApiProductToStorefront)
          .filter(isPubliclyAvailableProduct);

        const mappedCategories =
          catRes.success && Array.isArray(catRes.data)
            ? catRes.data
                .filter(isValidApiCategory)
                .map(mapApiCategoryToStorefront)
                .filter((c) => c.isActive)
            : [];

        setProducts(mappedProducts);
        if (catRes.success) {
          setCategories(mappedCategories);
        }

        // Synchronize cart items with live DB pricing, active status, and stock
        const productById = new Map(mappedProducts.map((p) => [p.id, p]));
        setCart((prevCart) =>
          prevCart.reduce<CartItem[]>((acc, item) => {
            const live = productById.get(item.product.id);
            if (!live || !isProductInStock(live)) {
              return acc;
            }
            const maxQty = live.stock ?? 0;
            const nextQty = Math.min(Math.max(1, item.quantity), maxQty);
            acc.push({
              ...item,
              product: live,
              quantity: nextQty,
            });
            return acc;
          }, [])
        );
      } catch (err) {
        setCatalogError(
          err instanceof Error ? err.message : "Failed to load catalogue."
        );
      } finally {
        setCatalogLoading(false);
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = request;
    return request;
  }, []);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("shrivi_preview_cart");
      const savedWish = localStorage.getItem("shrivi_preview_wishlist");
      if (savedCart) {
        const parsed = JSON.parse(savedCart) as CartItem[];
        if (Array.isArray(parsed)) {
          setCart(parsed.filter((item) => item?.product?.id && item.quantity > 0));
        }
      }
      if (savedWish) {
        const parsed = JSON.parse(savedWish) as string[];
        if (Array.isArray(parsed)) setWishlist(parsed);
      }
    } catch {
      // Ignore storage read errors
    }
    setHydrated(true);
    void refreshCatalog();
  }, [refreshCatalog]);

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

  const addToCart = (
    product: Product,
    quantity = 1,
    finish?: string,
    size?: string
  ): boolean => {
    if (!isPubliclyAvailableProduct(product)) {
      showToast("This piece is currently unavailable");
      return false;
    }

    const availableStock = product.stock ?? 0;
    if (availableStock <= 0) {
      showToast(`${product.name} is currently out of stock`);
      return false;
    }

    const selectedFinish = finish ?? product.finishOptions[0] ?? "925 Sterling Silver";
    const selectedSize = size ?? product.sizeOptions?.[0];

    let blockedByStock = false;
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.product.id === product.id &&
          item.selectedFinish === selectedFinish &&
          item.selectedSize === selectedSize
      );
      const currentQtyInCart = prev
        .filter((item) => item.product.id === product.id)
        .reduce((sum, item) => sum + item.quantity, 0);

      if (currentQtyInCart + quantity > availableStock) {
        blockedByStock = true;
        return prev;
      }

      if (idx > -1) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          product,
          quantity: next[idx].quantity + quantity,
        };
        return next;
      }
      return [...prev, { product, quantity, selectedFinish, selectedSize }];
    });

    if (blockedByStock) {
      showToast(`Only ${availableStock} available in stock`);
      return false;
    }

    showToast(`${product.name} added to bag`);
    return true;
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
      prev.map((item) => {
        if (item.product.id !== productId) return item;
        const maxStock = item.product.stock ?? 0;
        if (maxStock <= 0) return item;
        if (quantity > maxStock) {
          showToast(`Only ${maxStock} available in stock`);
          return { ...item, quantity: maxStock };
        }
        return { ...item, quantity };
      })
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
    showToast("Address saved successfully");
  };

  const removeAddress = (id: string) => {
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showToast("Address removed");
  };

  const setDefaultAddress = (id: string) => {
    setAddresses((prev) =>
      prev.map((a) => ({ ...a, isDefault: a.id === id }))
    );
    showToast("Default address updated");
  };

  const signInDemo = () => {
    setIsSignedIn(true);
    showToast("Signed in successfully");
  };

  const signOutDemo = () => {
    setIsSignedIn(false);
    showToast("Signed out successfully");
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.product.illustrativeAmount * item.quantity,
    0
  );

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        catalogLoading,
        catalogError,
        refreshCatalog,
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
