"use client";

import { create } from "zustand";
import type { RoundAudioClip, VoiceSessionMetrics } from "@/lib/audio";

interface AudioClipState {
  metrics: VoiceSessionMetrics | null;
  setMetrics: (next: VoiceSessionMetrics | null) => void;
  clear: () => void;
}

function revokeClip(clip: RoundAudioClip | null | undefined) {
  if (clip?.blobUrl) {
    try {
      URL.revokeObjectURL(clip.blobUrl);
    } catch {
      // Ignore already revoked URLs
    }
  }
}

/**
 * In-memory store for local browser audio clips captured during the latest
 * practice session. Revokes old object URLs cleanly on replacement or clear.
 */
export const useAudioClipStore = create<AudioClipState>((set, get) => ({
  metrics: null,

  setMetrics: (next) => {
    const prev = get().metrics;
    if (prev && prev !== next) {
      if (prev.firstRoundClip?.blobUrl !== next?.firstRoundClip?.blobUrl) {
        revokeClip(prev.firstRoundClip);
      }
      if (prev.fastestRoundClip?.blobUrl !== next?.fastestRoundClip?.blobUrl) {
        revokeClip(prev.fastestRoundClip);
      }
    }
    set({ metrics: next });
  },

  clear: () => {
    const prev = get().metrics;
    if (prev) {
      revokeClip(prev.firstRoundClip);
      revokeClip(prev.fastestRoundClip);
    }
    set({ metrics: null });
  },
}));
