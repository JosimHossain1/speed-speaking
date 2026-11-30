"use client";

import React, { useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import { useThemeStore } from "@/store/themeStore";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const initialize = useAuthStore((s) => s.initialize);
  const userSettingsTheme = useAuthStore((s) => s.user?.settings?.theme);
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    if (userSettingsTheme) {
      setTheme(userSettingsTheme);
    }
  }, [userSettingsTheme, setTheme]);

  useEffect(() => {
    const root = document.documentElement;
    const apply = (isDark: boolean) => {
      root.classList.toggle("dark", isDark);
    };

    if (theme === "DARK") {
      apply(true);
      return;
    }

    if (theme === "LIGHT") {
      apply(false);
      return;
    }

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    apply(mq.matches);
    const onChange = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);

  return <>{children}</>;
}
