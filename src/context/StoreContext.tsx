import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { testFirestoreConnection } from '../lib/firebase';
import {
  fetchCatalogFromApi,
  fetchAdminSession,
  loginAdminWithPasscode,
  logoutAdminSession,
} from '../lib/storeApi';
import {
  fetchProductsFromFirestore,
  fetchStoreSettingsFromFirestore,
} from '../lib/storeService';
import { DEFAULT_STORE_SETTINGS, SEED_PRODUCTS } from '../data/seedData';
import type { CartItem, Product, StoreSettings } from '../types/store';

interface StoreContextValue {
  products: Product[];
  isUsingLiveCatalog: boolean;
  loadingCatalog: boolean;
  refreshCatalog: () => Promise<void>;
  setProductsLocal: React.Dispatch<React.SetStateAction<Product[]>>;

  settings: StoreSettings;
  refreshSettings: () => Promise<void>;
  setSettingsLocal: React.Dispatch<React.SetStateAction<StoreSettings>>;

  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, qty?: number, openDrawer?: boolean) => void;
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;

  viewingModalProduct: Product | null;
  viewingModalOpen: boolean;
  openViewingModal: (product?: Product | null) => void;
  closeViewingModal: () => void;

  authReady: boolean;
  isAdmin: boolean;
  loginWithPasscode: (passcode: string) => Promise<void>;
  logoutAdmin: () => Promise<void>;
}

const CART_STORAGE_KEY = 'toshal_watches_cart_v1';

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [isUsingLiveCatalog, setIsUsingLiveCatalog] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);

  const [viewingModalOpen, setViewingModalOpen] = useState(false);
  const [viewingModalProduct, setViewingModalProduct] = useState<Product | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues in restricted frames
    }
  }, [cart]);

  const refreshCatalog = useCallback(async () => {
    try {
      const apiData = await fetchCatalogFromApi();
      if (apiData.products.length > 0) {
        setProducts(apiData.products);
        setSettings(apiData.settings);
        setIsUsingLiveCatalog(apiData.isLiveCatalog);
        setLoadingCatalog(false);
        return;
      }
    } catch {
      // Fallback to Firestore if backend API is unavailable
    }

    try {
      const liveProducts = await fetchProductsFromFirestore();
      if (liveProducts.length > 0) {
        setProducts(liveProducts);
        setIsUsingLiveCatalog(true);
      } else {
        setProducts(SEED_PRODUCTS);
        setIsUsingLiveCatalog(false);
      }
    } catch {
      setProducts((prev) => (prev.length > 0 ? prev : SEED_PRODUCTS));
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const apiData = await fetchCatalogFromApi();
      if (apiData.settings) {
        setSettings(apiData.settings);
        return;
      }
    } catch {
      // Fallback to Firestore
    }

    try {
      const liveSettings = await fetchStoreSettingsFromFirestore();
      if (liveSettings) {
        setSettings(liveSettings);
      }
    } catch {
      // Fallback to default brand settings
    }
  }, []);

  useEffect(() => {
    testFirestoreConnection();
    refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    let active = true;
    fetchAdminSession()
      .then((res) => {
        if (active) setIsAdmin(Boolean(res.authenticated));
      })
      .catch(() => {
        if (active) setIsAdmin(false);
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const addToCart = useCallback((product: Product, qty = 1, openDrawer = true) => {
    if (product.stockQuantity <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(product.stockQuantity, existing.quantity + qty);
        return prev.map((i) => (i.product.id === product.id ? { ...i, quantity: nextQty } : i));
      }
      return [...prev, { product, quantity: Math.min(product.stockQuantity, Math.max(1, qty)) }];
    });
    if (openDrawer) {
      setCartOpen(true);
    }
  }, []);

  const updateCartQty = useCallback((productId: string, qty: number) => {
    setCart((prev) => {
      if (qty <= 0) return prev.filter((i) => i.product.id !== productId);
      return prev.map((i) =>
        i.product.id === productId
          ? { ...i, quantity: Math.min(Math.max(1, i.product.stockQuantity || 1), qty) }
          : i,
      );
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const openViewingModal = useCallback((product: Product | null = null) => {
    setViewingModalProduct(product);
    setViewingModalOpen(true);
  }, []);

  const closeViewingModal = useCallback(() => {
    setViewingModalOpen(false);
  }, []);

  const loginWithPasscode = useCallback(async (passcode: string) => {
    const res = await loginAdminWithPasscode(passcode);
    setIsAdmin(Boolean(res.authenticated));
  }, []);

  const logoutAdmin = useCallback(async () => {
    await logoutAdminSession();
    setIsAdmin(false);
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      products,
      isUsingLiveCatalog,
      loadingCatalog,
      refreshCatalog,
      setProductsLocal: setProducts,
      settings,
      refreshSettings,
      setSettingsLocal: setSettings,
      cart,
      cartOpen,
      setCartOpen,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      viewingModalProduct,
      viewingModalOpen,
      openViewingModal,
      closeViewingModal,
      authReady,
      isAdmin,
      loginWithPasscode,
      logoutAdmin,
    }),
    [
      products,
      isUsingLiveCatalog,
      loadingCatalog,
      refreshCatalog,
      settings,
      refreshSettings,
      cart,
      cartOpen,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      viewingModalProduct,
      viewingModalOpen,
      openViewingModal,
      closeViewingModal,
      authReady,
      isAdmin,
      loginWithPasscode,
      logoutAdmin,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
}
