"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { EyeOff, Pause, Play, RotateCcw, X } from "lucide-react";
import {
  ProgressiveSpeedEngine,
  type SessionSummary,
  type SpeedEngineSnapshot,
} from "@/lib/speed-engine";
import { practiceApi } from "@/lib/api/services";
import { useAuthStore } from "@/store/authStore";
import { usePracticeStore } from "@/store/practiceStore";
import { difficultyLabel } from "@/lib/utils/cn";

export default function ActivePracticePage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { config, setLastResult } = usePracticeStore();

  const engineRef = useRef<ProgressiveSpeedEngine | null>(null);
  const backendSessionIdRef = useRef<string | null>(null);
  const finalizingRef = useRef(false);

  const [snapshot, setSnapshot] = useState<SpeedEngineSnapshot | null>(null);

  const finalizeAndNavigate = useCallback(
    async (summary: SessionSummary) => {
      if (finalizingRef.current) return;
      finalizingRef.current = true;

      let savedToAccount = false;
      const sessionId = backendSessionIdRef.current;

      if (user && sessionId) {
        try {
          await practiceApi.completeSession(sessionId, {
            completedRounds: summary.completedRounds,
            totalWordsDisplayed: summary.totalWordsDisplayed,
            fastestIntervalMs: summary.fastestIntervalMs,
            totalDurationMs: summary.totalDurationMs,
            status: summary.status,
            rounds: summary.rounds,
          });
          savedToAccount = true;
        } catch {
          // Still display full results locally even if network hiccups
        }
      }

      setLastResult({
        ...summary,
        topicName: config.topicName,
        topicSlug: config.topicSlug,
        savedSessionId: sessionId,
        savedToAccount,
        completedAtIso: new Date().toISOString(),
      });

      router.replace("/practice/results");
    },
    [user, config.topicName, config.topicSlug, setLastResult, router]
  );

  // Lock body scroll during active full-screen practice
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
    };
  }, []);

  // Initialize standalone ProgressiveSpeedEngine & optional backend session
  useEffect(() => {
    if (!config.sentenceText || config.sentenceText.trim().length < 2) {
      router.replace("/practice/setup");
      return;
    }

    finalizingRef.current = false;
    backendSessionIdRef.current = null;

    if (user) {
      practiceApi
        .createSession({
          topicId: config.topicId,
          sentenceId: config.sentenceId,
          userSentenceId: config.userSentenceId,
          sentenceText: config.sentenceText,
          initialDurationMs: config.initialDurationMs,
          reductionMs: config.reductionMs,
          minDurationMs: config.minDurationMs,
          maxRounds: config.maxRounds,
          difficulty: config.difficulty,
        })
        .then((session) => {
          backendSessionIdRef.current = session.id;
        })
        .catch(() => {
          // Graceful fallback to local session if backend unavailable
        });
    }

    const engine = new ProgressiveSpeedEngine(
      {
        sentence: config.sentenceText,
        initialDurationMs: config.initialDurationMs,
        reductionMs: config.reductionMs,
        minDurationMs: config.minDurationMs,
        maxRounds: config.maxRounds,
        difficulty: config.difficulty,
        roundTransitionMs: config.roundTransitionMs ?? 1200,
        stopAtMinDuration: true,
        autoPauseOnHidden: true,
      },
      {
        onRoundComplete: (round) => {
          const sessionId = backendSessionIdRef.current;
          if (user && sessionId) {
            void practiceApi
              .updateSession(sessionId, {
                completedRounds: round.roundNumber,
                rounds: [round],
              })
              .catch(() => {});
          }
        },
        onSessionEnd: (summary) => {
          void finalizeAndNavigate(summary);
        },
      }
    );

    engineRef.current = engine;
    const unsubscribe = engine.subscribe(setSnapshot);
    engine.start();

    return () => {
      unsubscribe();
      engine.destroy();
      engineRef.current = null;
    };
  }, [config, user, router, finalizeAndNavigate]);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleRestart = useCallback(() => {
    engineRef.current?.restart();
  }, []);

  const handleExit = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) {
      router.push("/practice/setup");
      return;
    }

    const current = engine.getSnapshot();
    if (current.completedRounds === 0 && current.totalWordsDisplayed <= 1) {
      engine.destroy();
      router.push("/practice/setup");
      return;
    }

    engine.stop();
  }, [router]);

  // Keyboard shortcuts: Space (Pause/Resume), R (Restart), Escape (Exit)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.code === "Space" || e.key === " ") {
        e.preventDefault();
        handleTogglePause();
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        handleRestart();
      } else if (e.key === "Escape") {
        e.preventDefault();
        handleExit();
      } else if (
        e.key === "ArrowDown" ||
        e.key === "ArrowUp" ||
        e.key === "PageDown" ||
        e.key === "PageUp"
      ) {
        e.preventDefault();
      }
    };

    window.addEventListener("keydown", onKeyDown, { passive: false });
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleTogglePause, handleRestart, handleExit]);

  const isPaused = snapshot?.phase === "paused";
  const isTransition = snapshot?.phase === "round_transition";
  const speedDrop =
    snapshot && snapshot.nextRoundDurationMs !== null
      ? snapshot.currentWordDurationMs - snapshot.nextRoundDurationMs
      : 0;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#09090b] text-zinc-50 select-none overflow-hidden">
      {/* Hairline Overall Session Progress Bar */}
      <div className="h-[3px] w-full bg-zinc-900">
        <div
          className="h-full bg-blue-500 transition-[width] duration-150 ease-out"
          style={{
            width: `${Math.round((snapshot?.overallProgress ?? 0) * 100)}%`,
          }}
        />
      </div>

      {/* Minimal Top HUD */}
      <header className="flex items-center justify-between px-5 sm:px-8 py-5">
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              Round
            </span>
            <span className="font-mono text-sm sm:text-base font-semibold text-zinc-100">
              {snapshot?.currentRound ?? 1}
              <span className="text-zinc-600">
                /{snapshot?.plannedTotalRounds ?? config.maxRounds}
              </span>
            </span>
          </div>

          <span className="h-4 w-px bg-zinc-800" />

          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              Speed
            </span>
            <span className="rounded-md border border-zinc-800 bg-zinc-900/90 px-2.5 py-0.5 font-mono text-sm font-medium text-blue-400">
              {snapshot?.currentWordDurationMs ?? config.initialDurationMs} ms
            </span>
          </div>

          <span className="hidden sm:inline-block h-4 w-px bg-zinc-800" />

          <div className="hidden sm:flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              Word
            </span>
            <span className="font-mono text-sm text-zinc-300">
              {(snapshot?.currentWordIndex ?? 0) + 1} of{" "}
              {snapshot?.totalWords ?? 1}
            </span>
          </div>

          <span className="hidden md:inline-block rounded-full border border-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-400">
            {difficultyLabel(config.difficulty)}
          </span>
        </div>

        <button
          type="button"
          onClick={handleExit}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:border-zinc-700 transition-colors cursor-pointer"
          aria-label="Exit practice"
        >
          <X className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Exit</span>
          <kbd className="hidden sm:inline font-mono text-[10px] text-zinc-500 ml-1">
            Esc
          </kbd>
        </button>
      </header>

      {/* Main Centered Word Stage */}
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

              {/* Subtle Single-Word Cadence Bar */}
              <div className="mt-10 w-44 sm:w-56 h-[2px] rounded-full bg-zinc-800/90 overflow-hidden">
                <div
                  className="h-full bg-zinc-300 transition-[width] duration-75 ease-linear"
                  style={{
                    width: `${Math.round((snapshot?.wordProgress ?? 0) * 100)}%`,
                  }}
                />
              </div>

              {/* Mobile word position indicator */}
              <p className="mt-4 sm:hidden font-mono text-xs text-zinc-500">
                {(snapshot?.currentWordIndex ?? 0) + 1} of{" "}
                {snapshot?.totalWords ?? 1}
              </p>
            </div>
          )}
        </AnimatePresence>

        {/* Paused Overlay Pill */}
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
              Press <kbd className="font-mono text-zinc-200">Space</kbd> or click Resume to continue cleanly.
            </p>
          </motion.div>
        )}
      </main>

      {/* Minimal Bottom Controls */}
      <footer className="px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-zinc-900/90">
        <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-500 max-w-md truncate">
          <span className="font-medium text-zinc-400">{config.topicName}</span>
          <span>·</span>
          <span className="truncate">{config.sentenceText}</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleTogglePause}
            className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 text-zinc-950 hover:bg-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
          >
            {isPaused ? (
              <>
                <Play className="h-4 w-4" />
                Resume
              </>
            ) : (
              <>
                <Pause className="h-4 w-4" />
                Pause
              </>
            )}
            <kbd className="ml-1 rounded bg-zinc-950/10 px-1.5 py-0.5 font-mono text-[10px]">
              Space
            </kbd>
          </button>

          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:text-white hover:border-zinc-700 px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Restart
            <kbd className="hidden sm:inline ml-1 font-mono text-[10px] text-zinc-500">
              R
            </kbd>
          </button>
        </div>

        <div className="hidden sm:block font-mono text-xs text-zinc-500">
          {snapshot?.completedRounds ?? 0} rounds done
        </div>
      </footer>
    </div>
  );
}
