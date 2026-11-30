"use client";

import { create } from "zustand";
import { authApi } from "@/lib/api/services";
import { getStoredToken, setStoredToken } from "@/lib/api/client";
import type { User, UserSettings } from "@/types";

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isInitialized: boolean;
  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
  updateUserSettingsInStore: (settings: UserSettings) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: false,
  isInitialized: false,

  initialize: async () => {
    if (get().isInitialized) return;
    const stored = getStoredToken();
    if (!stored) {
      set({ user: null, token: null, isInitialized: true, isLoading: false });
      return;
    }

    set({ isLoading: true, token: stored });
    try {
      const user = await authApi.me();
      set({ user, token: stored, isLoading: false, isInitialized: true });
    } catch {
      setStoredToken(null);
      set({ user: null, token: null, isLoading: false, isInitialized: true });
    }
  },

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const { user, token } = await authApi.login({ email, password });
      setStoredToken(token);
      set({ user, token, isLoading: false, isInitialized: true });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  register: async (name, email, password) => {
    set({ isLoading: true });
    try {
      const { user, token } = await authApi.register({ name, email, password });
      setStoredToken(token);
      set({ user, token, isLoading: false, isInitialized: true });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      // Stateless logout continues locally even if server unreachable
    }
    setStoredToken(null);
    set({ user: null, token: null });
  },

  setUser: (user) => set({ user }),

  updateUserSettingsInStore: (settings) =>
    set((state) => ({
      user: state.user ? { ...state.user, settings } : null,
    })),
}));
