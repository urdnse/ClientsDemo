"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AddressInput,
  AuthCustomer,
  CartItem,
  CustomerAddress,
  Product,
  StoreCategory,
} from "@/types";
import { shriviApi } from "@/lib/api-client";
import {
  isProductInStock,
  isPubliclyAvailableProduct,
  isValidApiCategory,
  isValidApiProduct,
  mapApiCategoryToStorefront,
  mapApiProductToStorefront,
} from "@/lib/catalog-mapper";

const CART_STORAGE_KEY = "shrivi_cart";
const LEGACY_CART_STORAGE_KEY = "shrivi_preview_cart";
const WISHLIST_STORAGE_KEY = "shrivi_preview_wishlist";

interface ActionResult {
  success: boolean;
  error?: string;
}

interface StoreContextValue {
  products: Product[];
  categories: StoreCategory[];
  catalogLoading: boolean;
  catalogError: string | null;
  refreshCatalog: () => Promise<Product[]>;
  cart: CartItem[];
  wishlist: string[];
  addresses: CustomerAddress[];
  addressesLoading: boolean;
  user: AuthCustomer | null;
  authLoading: boolean;
  isAuthenticated: boolean;
  isCartOpen: boolean;
  isSearchOpen: boolean;
  toastMessage: string | null;
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number, finish?: string, size?: string) => boolean;
  removeFromCart: (productId: string, selectedFinish?: string, selectedSize?: string) => void;
  updateQuantity: (
    productId: string,
    quantity: number,
    selectedFinish?: string,
    selectedSize?: string
  ) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  refreshAddresses: () => Promise<void>;
  addAddress: (address: AddressInput) => Promise<ActionResult>;
  updateAddress: (id: string, address: Partial<AddressInput>) => Promise<ActionResult>;
  removeAddress: (id: string) => Promise<ActionResult>;
  setDefaultAddress: (id: string) => Promise<ActionResult>;
  login: (email: string, password: string) => Promise<ActionResult>;
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<ActionResult>;
  logout: () => Promise<void>;
  updateProfile: (payload: { name: string; phone?: string }) => Promise<ActionResult>;
  showToast: (msg: string) => void;
  cartCount: number;
  cartSubtotal: number;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

function isSameCartLine(
  item: CartItem,
  productId: string,
  selectedFinish?: string,
  selectedSize?: string
): boolean {
  if (item.product.id !== productId) return false;
  if (selectedFinish === undefined && selectedSize === undefined) return true;
  return item.selectedFinish === selectedFinish && item.selectedSize === selectedSize;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const inFlightRef = useRef<Promise<Product[]> | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [addressesLoading, setAddressesLoading] = useState<boolean>(false);
  const [user, setUser] = useState<AuthCustomer | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [isCartOpen, setCartOpen] = useState<boolean>(false);
  const [isSearchOpen, setSearchOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const refreshAddresses = useCallback(async () => {
    setAddressesLoading(true);
    try {
      const res = await shriviApi.addresses.list();
      if (res.success && Array.isArray(res.data)) {
        setAddresses(res.data);
      } else {
        setAddresses([]);
      }
    } finally {
      setAddressesLoading(false);
    }
  }, []);

  const refreshCatalog = useCallback(async (): Promise<Product[]> => {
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

        // Synchronize cart items with live DB pricing, active status, and combined product stock
        const productById = new Map(mappedProducts.map((p) => [p.id, p]));
        let adjustmentMessage: string | null = null;

        setCart((prevCart) => {
          const remainingStockByProduct = new Map<string, number>();
          return prevCart.reduce<CartItem[]>((acc, item) => {
            const live = productById.get(item.product.id);
            if (!live || !isProductInStock(live)) {
              adjustmentMessage = `${item.product.name} is no longer available and was removed from your bag.`;
              return acc;
            }
            const remaining = remainingStockByProduct.get(live.id) ?? live.stock ?? 0;
            if (remaining <= 0) {
              adjustmentMessage = `Adjusted ${live.name} quantity to match available stock.`;
              return acc;
            }
            const safeQty = Math.min(Math.max(1, Math.floor(item.quantity)), remaining);
            if (safeQty < item.quantity) {
              adjustmentMessage = `Updated ${live.name} quantity to ${safeQty} based on live stock.`;
            }
            remainingStockByProduct.set(live.id, remaining - safeQty);
            acc.push({
              ...item,
              product: live,
              quantity: safeQty,
            });
            return acc;
          }, []);
        });

        if (adjustmentMessage) {
          showToast(adjustmentMessage);
        }

        return mappedProducts;
      } catch (err) {
        setCatalogError(
          err instanceof Error ? err.message : "Failed to load catalogue."
        );
        return [];
      } finally {
        setCatalogLoading(false);
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = request;
    return request;
  }, [showToast]);

  const hydrateAuthSession = useCallback(async () => {
    const token = shriviApi.auth.getToken();
    if (!token) {
      setUser(null);
      setAddresses([]);
      setAuthLoading(false);
      return;
    }

    try {
      const res = await shriviApi.auth.me();
      if (res.success && res.data?.user) {
        setUser(res.data.user);
        void refreshAddresses();
      } else if (res.status === 401 || res.status === 403 || res.status === 404) {
        shriviApi.auth.clearToken();
        setUser(null);
        setAddresses([]);
      }
    } catch {
      // Preserve token across aborted navigations / transient network blips
    } finally {
      setAuthLoading(false);
    }
  }, [refreshAddresses]);

  useEffect(() => {
    try {
      const savedCart =
        localStorage.getItem(CART_STORAGE_KEY) ||
        localStorage.getItem(LEGACY_CART_STORAGE_KEY);
      const savedWish = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart) as CartItem[];
        if (Array.isArray(parsed)) {
          setCart(
            parsed.filter(
              (item) =>
                item?.product?.id &&
                Number.isInteger(item.quantity) &&
                item.quantity > 0
            )
          );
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
    void hydrateAuthSession();
  }, [refreshCatalog, hydrateAuthSession]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const serialized = JSON.stringify(cart);
      localStorage.setItem(CART_STORAGE_KEY, serialized);
      localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
    } catch {
      // Ignore storage write errors
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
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

    if (!Number.isInteger(quantity) || quantity <= 0) {
      showToast("Please select a valid quantity");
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

  const removeFromCart = (
    productId: string,
    selectedFinish?: string,
    selectedSize?: string
  ) => {
    setCart((prev) =>
      prev.filter((item) => !isSameCartLine(item, productId, selectedFinish, selectedSize))
    );
  };

  const updateQuantity = (
    productId: string,
    quantity: number,
    selectedFinish?: string,
    selectedSize?: string
  ) => {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      removeFromCart(productId, selectedFinish, selectedSize);
      return;
    }

    setCart((prev) => {
      const otherLinesQty = prev
        .filter(
          (item) =>
            item.product.id === productId &&
            !isSameCartLine(item, productId, selectedFinish, selectedSize)
        )
        .reduce((sum, item) => sum + item.quantity, 0);

      return prev.map((item) => {
        if (!isSameCartLine(item, productId, selectedFinish, selectedSize)) return item;
        const maxForProduct = Math.max(0, (item.product.stock ?? 0) - otherLinesQty);
        if (maxForProduct <= 0) return item;
        if (quantity > maxForProduct) {
          showToast(`Only ${item.product.stock ?? 0} available in stock`);
          return { ...item, quantity: maxForProduct };
        }
        return { ...item, quantity };
      });
    });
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

  const login = async (email: string, password: string): Promise<ActionResult> => {
    const res = await shriviApi.auth.login({ email, password });
    if (!res.success || !res.data?.token || !res.data?.user) {
      return { success: false, error: res.error || "Invalid email or password" };
    }
    shriviApi.auth.setToken(res.data.token);
    setUser(res.data.user);
    void refreshAddresses();
    showToast("Signed in successfully");
    return { success: true };
  };

  const register = async (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<ActionResult> => {
    const res = await shriviApi.auth.register(payload);
    if (!res.success || !res.data?.token || !res.data?.user) {
      return { success: false, error: res.error || "Unable to create account" };
    }
    shriviApi.auth.setToken(res.data.token);
    setUser(res.data.user);
    setAddresses([]);
    showToast("Account created successfully");
    return { success: true };
  };

  const logout = async () => {
    await shriviApi.auth.logout();
    setUser(null);
    setAddresses([]);
    showToast("Signed out successfully");
  };

  const updateProfile = async (payload: {
    name: string;
    phone?: string;
  }): Promise<ActionResult> => {
    const res = await shriviApi.auth.updateProfile(payload);
    if (!res.success || !res.data?.user) {
      return { success: false, error: res.error || "Unable to update profile" };
    }
    setUser(res.data.user);
    void refreshAddresses();
    showToast("Profile updated successfully");
    return { success: true };
  };

  const addAddress = async (address: AddressInput): Promise<ActionResult> => {
    const res = await shriviApi.addresses.create(address);
    if (!res.success || !res.data) {
      return { success: false, error: res.error || "Failed to save address" };
    }
    await refreshAddresses();
    showToast("Address saved successfully");
    return { success: true };
  };

  const updateAddress = async (
    id: string,
    address: Partial<AddressInput>
  ): Promise<ActionResult> => {
    const res = await shriviApi.addresses.update(id, address);
    if (!res.success || !res.data) {
      return { success: false, error: res.error || "Failed to update address" };
    }
    await refreshAddresses();
    showToast("Address updated successfully");
    return { success: true };
  };

  const removeAddress = async (id: string): Promise<ActionResult> => {
    const res = await shriviApi.addresses.remove(id);
    if (!res.success) {
      return { success: false, error: res.error || "Failed to delete address" };
    }
    await refreshAddresses();
    showToast("Address removed");
    return { success: true };
  };

  const setDefaultAddress = async (id: string): Promise<ActionResult> => {
    const res = await shriviApi.addresses.update(id, { isDefault: true });
    if (!res.success) {
      return { success: false, error: res.error || "Failed to update default address" };
    }
    await refreshAddresses();
    showToast("Default address updated");
    return { success: true };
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
        addressesLoading,
        user,
        authLoading,
        isAuthenticated: Boolean(user),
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
        refreshAddresses,
        addAddress,
        updateAddress,
        removeAddress,
        setDefaultAddress,
        login,
        register,
        logout,
        updateProfile,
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
  if (!ctx) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return ctx;
}
