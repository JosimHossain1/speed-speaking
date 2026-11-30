"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  VoiceActivityMonitor,
  type VoiceLiveState,
  type VoiceSessionMetrics,
} from "@/lib/audio";

const INITIAL_STATE: VoiceLiveState = {
  status: "idle",
  volumeLevel: 0,
  isSpeaking: false,
  errorMessage: null,
};

/**
 * Reusable React hook binding the standalone VoiceActivityMonitor
 * (live mic volume pulse + Round 1 & Fastest Round local audio capture).
 */
export function useVoiceMonitor(autoEnable = false) {
  const monitorRef = useRef<VoiceActivityMonitor | null>(null);
  const [liveState, setLiveState] = useState<VoiceLiveState>(INITIAL_STATE);

  useEffect(() => {
    const monitor = new VoiceActivityMonitor();
    monitorRef.current = monitor;
    const unsub = monitor.subscribe(setLiveState);

    if (autoEnable) {
      void monitor.enable();
    }

    return () => {
      unsub();
      monitor.destroy();
      monitorRef.current = null;
    };
  }, [autoEnable]);

  const enableMic = useCallback(async () => {
    return (await monitorRef.current?.enable()) ?? false;
  }, []);

  const disableMic = useCallback(() => {
    monitorRef.current?.disable();
  }, []);

  const toggleMic = useCallback(async () => {
    const status = monitorRef.current?.getState().status;
    if (status === "active") {
      monitorRef.current?.disable();
      return false;
    }
    return (await monitorRef.current?.enable()) ?? false;
  }, []);

  const resetTracking = useCallback(() => {
    monitorRef.current?.resetSessionTracking();
  }, []);

  const notifyWordDisplayed = useCallback(
    (roundNumber: number, wordIndex: number, wordDurationMs: number) => {
      monitorRef.current?.onWordDisplayed(roundNumber, wordIndex, wordDurationMs);
    },
    []
  );

  const notifyRoundCompleted = useCallback(
    (roundNumber: number, wordDurationMs: number) => {
      monitorRef.current?.onRoundCompleted(roundNumber, wordDurationMs);
    },
    []
  );

  const finalizeSession = useCallback(async (): Promise<VoiceSessionMetrics | null> => {
    if (!monitorRef.current) return null;
    return monitorRef.current.finalizeSession();
  }, []);

  return {
    liveState,
    enableMic,
    disableMic,
    toggleMic,
    resetTracking,
    notifyWordDisplayed,
    notifyRoundCompleted,
    finalizeSession,
  };
}
