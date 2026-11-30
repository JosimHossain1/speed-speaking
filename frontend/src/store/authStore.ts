"use client";

import { create } from "zustand";
import { authApi } from "@/lib/api/services";
import type { User, UserSettings } from "@/types";

interface AuthState {
  user: User | null;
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
  isLoading: false,
  isInitialized: false,

  initialize: async () => {
    if (get().isInitialized) return;
    set({ isLoading: true });
    try {
      const user = await authApi.me();
      set({ user, isLoading: false, isInitialized: true });
    } catch {
      set({ user: null, isLoading: false, isInitialized: true });
    }
  },

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const { user } = await authApi.login({ email, password });
      set({ user, isLoading: false, isInitialized: true });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  register: async (name, email, password) => {
    set({ isLoading: true });
    try {
      const { user } = await authApi.register({ name, email, password });
      set({ user, isLoading: false, isInitialized: true });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session state even if network is offline
    }
    set({ user: null });
  },

  setUser: (user) => set({ user }),

  updateUserSettingsInStore: (settings) =>
    set((state) => ({
      user: state.user ? { ...state.user, settings } : null,
    })),
}));
