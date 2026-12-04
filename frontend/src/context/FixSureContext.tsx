"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, getStoredToken, setStoredToken } from "@/lib/api";
import type { City, DeviceIssuePrice, DeviceModel, SiteConfig, User } from "@/lib/types";

export interface CartState {
  deviceModel: DeviceModel | null;
  items: DeviceIssuePrice[];
}

interface FixSureContextValue {
  cities: City[];
  selectedCity: City | null;
  setSelectedCity: (city: City) => void;
  isCityModalOpen: boolean;
  setCityModalOpen: (open: boolean) => void;

  cart: CartState;
  addIssueToCart: (model: DeviceModel, issue: DeviceIssuePrice) => void;
  removeIssueFromCart: (issueId: number) => void;
  clearCart: () => void;
  cartSubtotal: number;

  user: User | null;
  authLoading: boolean;
  isAuthModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  openAuthWithCallback: (cb: () => void) => void;
  completeAuth: (user: User, token: string) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;

  siteConfig: SiteConfig | null;
}

const FixSureContext = createContext<FixSureContextValue | undefined>(undefined);

const CART_STORAGE_KEY = "fixsure_cart_v1";
const CITY_STORAGE_KEY = "fixsure_city_slug_v1";

export function FixSureProvider({ children }: { children: React.ReactNode }) {
  const [cities, setCities] = useState<City[]>([]);
  const [selectedCity, setSelectedCityState] = useState<City | null>(null);
  const [isCityModalOpen, setCityModalOpen] = useState(false);

  const [cart, setCart] = useState<CartState>({ deviceModel: null, items: [] });
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [pendingCallback, setPendingCallback] = useState<(() => void) | null>(null);
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);

  const refreshUser = useCallback(async () => {
    try {
      if (!getStoredToken()) {
        setUser(null);
        setAuthLoading(false);
        return;
      }
      const me = await apiFetch<User>("/auth/me");
      setUser(me);
    } catch {
      setUser(null);
      setStoredToken(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(CART_STORAGE_KEY);
      if (rawCart) {
        const parsed = JSON.parse(rawCart) as CartState;
        if (parsed && Array.isArray(parsed.items)) setCart(parsed);
      }
    } catch {
      // ignore storage errors
    }

    apiFetch<City[]>("/locations/cities")
      .then((list) => {
        setCities(list);
        const savedSlug = localStorage.getItem(CITY_STORAGE_KEY);
        const found = list.find((c) => c.slug === savedSlug) || list[0] || null;
        setSelectedCityState(found);
      })
      .catch(() => {});

    apiFetch<SiteConfig>("/content/config")
      .then(setSiteConfig)
      .catch(() => {});

    refreshUser();
  }, [refreshUser]);

  const setSelectedCity = useCallback((city: City) => {
    setSelectedCityState(city);
    try {
      localStorage.setItem(CITY_STORAGE_KEY, city.slug);
    } catch {
      // ignore
    }
  }, []);

  const persistCart = useCallback((next: CartState) => {
    setCart(next);
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const addIssueToCart = useCallback(
    (model: DeviceModel, issue: DeviceIssuePrice) => {
      if (cart.deviceModel && cart.deviceModel.id !== model.id) {
        // Switching device resets cart cleanly to the new device
        persistCart({ deviceModel: model, items: [issue] });
        return;
      }
      const exists = cart.items.some((i) => i.issue_id === issue.issue_id);
      if (exists) return;
      persistCart({
        deviceModel: model,
        items: [...cart.items, issue],
      });
    },
    [cart, persistCart]
  );

  const removeIssueFromCart = useCallback(
    (issueId: number) => {
      const remaining = cart.items.filter((i) => i.issue_id !== issueId);
      persistCart({
        deviceModel: remaining.length > 0 ? cart.deviceModel : null,
        items: remaining,
      });
    },
    [cart, persistCart]
  );

  const clearCart = useCallback(() => {
    persistCart({ deviceModel: null, items: [] });
  }, [persistCart]);

  const openAuthWithCallback = useCallback(
    (cb: () => void) => {
      if (user) {
        cb();
        return;
      }
      setPendingCallback(() => cb);
      setAuthModalOpen(true);
    },
    [user]
  );

  const completeAuth = useCallback(
    (authedUser: User, token: string) => {
      setStoredToken(token);
      setUser(authedUser);
      setAuthModalOpen(false);
      if (pendingCallback) {
        const fn = pendingCallback;
        setPendingCallback(null);
        fn();
      }
    },
    [pendingCallback]
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
  }, []);

  const cartSubtotal = cart.items.reduce((sum, item) => sum + Number(item.sale_price_inr), 0);

  return (
    <FixSureContext.Provider
      value={{
        cities,
        selectedCity,
        setSelectedCity,
        isCityModalOpen,
        setCityModalOpen,
        cart,
        addIssueToCart,
        removeIssueFromCart,
        clearCart,
        cartSubtotal,
        user,
        authLoading,
        isAuthModalOpen,
        setAuthModalOpen,
        openAuthWithCallback,
        completeAuth,
        logout,
        refreshUser,
        siteConfig,
      }}
    >
      {children}
    </FixSureContext.Provider>
  );
}

export function useFixSure() {
  const ctx = useContext(FixSureContext);
  if (!ctx) throw new Error("useFixSure must be used inside FixSureProvider");
  return ctx;
}
