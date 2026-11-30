"use client";

import { useEffect } from "react";

interface ShortcutMap {
  [key: string]: () => void;
}

/**
 * Reusable global keyboard shortcut binder with optional scroll-key prevention.
 */
export function useKeyboardShortcuts(
  shortcuts: ShortcutMap,
  options: { enabled?: boolean; blockScrollKeys?: boolean } = {}
) {
  const { enabled = true, blockScrollKeys = false } = options;

  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      const key = e.code === "Space" ? "Space" : e.key;
      const lowerKey = key.toLowerCase();
      const handler = shortcuts[key] ?? shortcuts[lowerKey];

      if (handler) {
        e.preventDefault();
        handler();
        return;
      }

      if (
        blockScrollKeys &&
        (e.key === "ArrowDown" ||
          e.key === "ArrowUp" ||
          e.key === "PageDown" ||
          e.key === "PageUp")
      ) {
        e.preventDefault();
      }
    };

    window.addEventListener("keydown", onKeyDown, { passive: false });
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shortcuts, enabled, blockScrollKeys]);
}
