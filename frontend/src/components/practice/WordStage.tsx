"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EyeOff, Pause } from "lucide-react";
import type { SpeedEngineSnapshot } from "@/lib/speed-engine";

export function WordStage({
  snapshot,
}: {
  snapshot: SpeedEngineSnapshot | null;
}) {
  const isPaused = snapshot?.phase === "paused";
  const isTransition = snapshot?.phase === "round_transition";
  const speedDrop =
    snapshot && snapshot.nextRoundDurationMs !== null
      ? snapshot.currentWordDurationMs - snapshot.nextRoundDurationMs
      : 0;

  return (
    <main className="relative flex-1 flex flex-col items-center justify-center px-6 text-center">
      <AnimatePresence mode="wait">
        {isTransition ? (
          <motion.div
            key={`transition-${snapshot?.nextRound}`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className="space-y-3"
          >
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-blue-400">
              Round {snapshot?.currentRound} Complete
            </p>
            <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight text-white">
              Round {snapshot?.nextRound}
            </h1>
            <div className="flex items-center justify-center gap-2.5 font-mono text-sm sm:text-base text-zinc-400">
              <span>{snapshot?.nextRoundDurationMs} ms / word</span>
              {speedDrop > 0 && (
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-400">
                  -{speedDrop} ms faster
                </span>
              )}
            </div>
          </motion.div>
        ) : (
          <div className="w-full max-w-5xl flex flex-col items-center justify-center">
            <div className="min-h-[140px] sm:min-h-[190px] flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.span
                  key={`${snapshot?.currentRound}-${snapshot?.currentWordIndex}`}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: isPaused ? 0.35 : 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.02 }}
                  transition={{ duration: 0.08, ease: "easeOut" }}
                  className="text-5xl sm:text-7xl md:text-8xl lg:text-[96px] font-semibold tracking-tight leading-none text-zinc-50 break-words"
                >
                  {snapshot?.currentWord ?? ""}
                </motion.span>
              </AnimatePresence>
            </div>

            <div className="mt-10 w-44 sm:w-56 h-[2px] rounded-full bg-zinc-800/90 overflow-hidden">
              <div
                className="h-full bg-zinc-300 transition-[width] duration-75 ease-linear"
                style={{
                  width: `${Math.round((snapshot?.wordProgress ?? 0) * 100)}%`,
                }}
              />
            </div>

            <p className="mt-4 sm:hidden font-mono text-xs text-zinc-500">
              {(snapshot?.currentWordIndex ?? 0) + 1} of{" "}
              {snapshot?.totalWords ?? 1}
            </p>
          </div>
        )}
      </AnimatePresence>

      {isPaused && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-8 flex flex-col items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/95 px-6 py-4 shadow-2xl"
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
