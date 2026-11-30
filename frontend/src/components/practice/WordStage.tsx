"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EyeOff, Pause } from "lucide-react";
import type { SpeedEngineSnapshot } from "@/lib/speed-engine";
import type { VoiceLiveState } from "@/lib/audio";
import { VoiceActivityPulse } from "./VoiceActivityPulse";

export function WordStage({
  snapshot,
  voiceState,
  onEnableMic,
}: {
  snapshot: SpeedEngineSnapshot | null;
  voiceState: VoiceLiveState;
  onEnableMic: () => void;
}) {
  const isPaused = snapshot?.phase === "paused";
  const durationMs = snapshot?.currentWordDurationMs ?? 2000;
  const useInstantSwap = durationMs < 250;

  // Subtle ambient vocal glow scale driven by real mic volume (0..1)
  const haloScale =
    voiceState.status === "active"
      ? 1 + Math.min(0.35, voiceState.volumeLevel * 0.35)
      : 1;
  const haloOpacity =
    voiceState.status === "active" && voiceState.isSpeaking
      ? Math.min(0.28, 0.08 + voiceState.volumeLevel * 0.22)
      : 0;

  return (
    <main className="relative flex-1 flex flex-col items-center justify-center px-6 text-center">
      {/* Ambient subtle vocal pulse ring behind center word */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-64 w-64 sm:h-80 sm:w-80 rounded-full border border-emerald-400/40 bg-emerald-500/10 blur-2xl transition-all duration-100"
        style={{
          transform: `scale(${haloScale})`,
          opacity: haloOpacity,
        }}
      />

      <div className="relative z-10 w-full max-w-5xl flex flex-col items-center justify-center">
        <div className="min-h-[140px] sm:min-h-[190px] flex items-center justify-center">
          {useInstantSwap ? (
            <span
              className={`text-5xl sm:text-7xl md:text-8xl lg:text-[96px] font-semibold tracking-tight leading-none text-zinc-50 break-words transition-opacity duration-75 ${
                isPaused ? "opacity-35" : "opacity-100"
              }`}
            >
              {snapshot?.currentWord ?? ""}
            </span>
          ) : (
            <AnimatePresence mode="wait">
              <motion.span
                key={`${snapshot?.currentRound}-${snapshot?.currentWordIndex}`}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: isPaused ? 0.35 : 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.065, ease: "easeOut" }}
                className="text-5xl sm:text-7xl md:text-8xl lg:text-[96px] font-semibold tracking-tight leading-none text-zinc-50 break-words"
              >
                {snapshot?.currentWord ?? ""}
              </motion.span>
            </AnimatePresence>
          )}
        </div>

        <div className="mt-10 w-44 sm:w-56 h-[2px] rounded-full bg-zinc-800/90 overflow-hidden">
          <div
            className={`h-full transition-[width] duration-75 ease-linear ${
              snapshot?.isAtMaxSpeed ? "bg-emerald-400" : "bg-zinc-300"
            }`}
            style={{
              width: `${Math.round((snapshot?.wordProgress ?? 0) * 100)}%`,
            }}
          />
        </div>

        <VoiceActivityPulse voiceState={voiceState} onEnableMic={onEnableMic} />

        <p className="mt-4 sm:hidden font-mono text-xs text-zinc-500">
          {(snapshot?.currentWordIndex ?? 0) + 1} of {snapshot?.totalWords ?? 1}
        </p>
      </div>

      {isPaused && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-8 z-20 flex flex-col items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/95 px-6 py-4 shadow-2xl"
        >
          <div className="flex items-center gap-2 text-sm font-medium text-zinc-100">
            {snapshot?.pauseReason === "visibility" ? (
              <>
                <EyeOff className="h-4 w-4 text-amber-400" />
                Paused while tab was inactive
              </>
            ) : (
              <>
                <Pause className="h-4 w-4 text-blue-400" />
                Session Paused
              </>
            )}
          </div>
          <p className="text-xs text-zinc-400">
            Press <kbd className="font-mono text-zinc-200">Space</kbd> or click
            Resume to continue cleanly.
          </p>
        </motion.div>
      )}
    </main>
  );
}
