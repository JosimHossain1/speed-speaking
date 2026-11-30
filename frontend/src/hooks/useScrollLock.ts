"use client";

import { useEffect } from "react";

/**
 * Prevents accidental page scrolling while mounted (e.g., full-screen active practice).
 */
export function useScrollLock(locked = true) {
  useEffect(() => {
    if (!locked) return;

    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
    };
  }, [locked]);
}
