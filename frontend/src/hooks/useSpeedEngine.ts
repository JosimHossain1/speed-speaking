"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ProgressiveSpeedEngine,
  type SpeedEngineCallbacks,
  type SpeedEngineConfig,
  type SpeedEngineSnapshot,
} from "@/lib/speed-engine";

interface UseSpeedEngineOptions {
  config: SpeedEngineConfig | null;
  autoStart?: boolean;
  callbacks?: SpeedEngineCallbacks;
}

/**
 * Reusable React hook binding the standalone ProgressiveSpeedEngine to React state.
 */
export function useSpeedEngine({
  config,
  autoStart = false,
  callbacks,
}: UseSpeedEngineOptions) {
  const engineRef = useRef<ProgressiveSpeedEngine | null>(null);
  const callbacksRef = useRef<SpeedEngineCallbacks | undefined>(callbacks);
  callbacksRef.current = callbacks;

  const [snapshot, setSnapshot] = useState<SpeedEngineSnapshot | null>(null);

  const sentence = config?.sentence ?? "";
  const initialDurationMs = config?.initialDurationMs ?? 2000;
  const reductionMs = config?.reductionMs ?? 200;
  const minDurationMs = config?.minDurationMs ?? 200;
  const maxRounds = config?.maxRounds ?? 20;
  const difficulty = config?.difficulty ?? "INTERMEDIATE";
  const chunkSize = config?.chunkSize ?? 1;
  const roundTransitionMs = config?.roundTransitionMs ?? 0;
  const stopAtMinDuration = config?.stopAtMinDuration ?? true;
  const continuousAtMinDuration = config?.continuousAtMinDuration ?? true;
  const autoPauseOnHidden = config?.autoPauseOnHidden ?? true;

  useEffect(() => {
    if (!sentence.trim()) return;

    const engine = new ProgressiveSpeedEngine(
      {
        sentence,
        initialDurationMs,
        reductionMs,
        minDurationMs,
        maxRounds,
        difficulty,
        chunkSize,
        roundTransitionMs,
        stopAtMinDuration,
        continuousAtMinDuration,
        autoPauseOnHidden,
      },
      {
        onWordChange: (...args) => callbacksRef.current?.onWordChange?.(...args),
        onRoundComplete: (...args) =>
          callbacksRef.current?.onRoundComplete?.(...args),
        onSessionEnd: (...args) => callbacksRef.current?.onSessionEnd?.(...args),
      }
    );

    engineRef.current = engine;
    const unsubscribe = engine.subscribe(setSnapshot);
    if (autoStart) {
      engine.start();
    }

    return () => {
      unsubscribe();
      engine.destroy();
      engineRef.current = null;
    };
  }, [
    sentence,
    initialDurationMs,
    reductionMs,
    minDurationMs,
    maxRounds,
    difficulty,
    chunkSize,
    roundTransitionMs,
    stopAtMinDuration,
    continuousAtMinDuration,
    autoPauseOnHidden,
    autoStart,
  ]);

  const start = useCallback(() => engineRef.current?.start(), []);
  const pause = useCallback(() => engineRef.current?.pause("manual"), []);
  const resume = useCallback(() => engineRef.current?.resume(), []);
  const togglePause = useCallback(() => engineRef.current?.togglePause(), []);
  const restart = useCallback(() => engineRef.current?.restart(), []);
  const stop = useCallback(() => engineRef.current?.stop() ?? null, []);
  const getEngine = useCallback(() => engineRef.current, []);

  return {
    snapshot,
    start,
    pause,
    resume,
    togglePause,
    restart,
    stop,
    getEngine,
  };
}
