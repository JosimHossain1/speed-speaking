"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Pause, Play, RotateCcw } from "lucide-react";
import {
  ProgressiveSpeedEngine,
  type SpeedEngineSnapshot,
} from "@/lib/speed-engine";
import { Button } from "@/components/ui/Button";

const DEMO_SENTENCE = "I want to improve my English speaking skills.";

export function InteractiveDemo() {
  const engineRef = useRef<ProgressiveSpeedEngine | null>(null);
  const [snapshot, setSnapshot] = useState<SpeedEngineSnapshot | null>(null);

  useEffect(() => {
    const engine = new ProgressiveSpeedEngine({
      sentence: DEMO_SENTENCE,
      initialDurationMs: 1400,
      reductionMs: 200,
      minDurationMs: 600,
      maxRounds: 5,
      difficulty: "INTERMEDIATE",
      roundTransitionMs: 900,
      autoPauseOnHidden: true,
    });
    engineRef.current = engine;
    const unsub = engine.subscribe(setSnapshot);

    return () => {
      unsub();
      engine.destroy();
    };
  }, []);

  const isRunning =
    snapshot?.phase === "running" || snapshot?.phase === "round_transition";
  const isPaused = snapshot?.phase === "paused";
  const isCompleted = snapshot?.phase === "completed";

  const handleToggle = () => {
    const engine = engineRef.current;
    if (!engine || !snapshot) return;
    if (snapshot.phase === "idle" || snapshot.phase === "completed" || snapshot.phase === "stopped") {
      engine.restart();
    } else if (snapshot.phase === "paused") {
      engine.resume();
    } else {
      engine.pause("manual");
    }
  };

  const handleRestart = () => {
    engineRef.current?.restart();
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-50 overflow-hidden shadow-lg">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-zinc-800/90 px-5 py-3.5 text-xs">
        <div className="flex items-center gap-2.5">
          <span
            className={`h-2 w-2 rounded-full ${
              isRunning
                ? "bg-emerald-400 animate-pulse"
                : isPaused
                  ? "bg-amber-400"
                  : "bg-zinc-600"
            }`}
          />
          <span className="font-mono uppercase tracking-wider text-zinc-400">
            Live Interactive Demo
          </span>
        </div>
        <div className="flex items-center gap-4 font-mono text-zinc-300">
          <span>
            Round{" "}
            <strong className="text-white">
              {snapshot?.currentRound ?? 1}
            </strong>
            <span className="text-zinc-500">/{snapshot?.plannedTotalRounds ?? 5}</span>
          </span>
          <span className="rounded-md bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-blue-400">
            {snapshot?.currentWordDurationMs ?? 1400} ms
          </span>
        </div>
      </div>

      {/* Stage */}
      <div className="relative flex flex-col items-center justify-center min-h-[240px] sm:min-h-[270px] px-6 py-10 text-center">
        {snapshot?.phase === "round_transition" ? (
          <motion.div
            key="transition"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-2"
          >
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-blue-400">
              Speed Increasing
            </p>
            <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              Round {snapshot.nextRound}
            </p>
            <p className="font-mono text-sm text-zinc-400">
              {snapshot.nextRoundDurationMs} ms per word
            </p>
          </motion.div>
        ) : isCompleted ? (
          <div className="space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-400">
              Demo Complete
            </p>
            <p className="text-2xl sm:text-3xl font-semibold text-white">
              Reached {snapshot?.fastestIntervalMs} ms/word
            </p>
            <p className="text-sm text-zinc-400 max-w-md">
              Notice how the exact same sentence felt faster and smoother by round five.
            </p>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center justify-center">
            <div className="h-24 sm:h-28 flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.span
                  key={`${snapshot?.currentRound}-${snapshot?.currentWordIndex}`}
                  initial={{ opacity: 0, scale: 0.94, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 1.02 }}
                  transition={{ duration: 0.085, ease: "easeOut" }}
                  className="text-4xl sm:text-6xl font-semibold tracking-tight text-white select-none"
                >
                  {snapshot?.phase === "idle"
                    ? "Ready?"
                    : snapshot?.currentWord ?? "I"}
                </motion.span>
              </AnimatePresence>
            </div>

            <p className="mt-4 font-mono text-xs text-zinc-500">
              {snapshot?.phase === "idle"
                ? "Press Play and speak each displayed word aloud"
                : `Word ${(snapshot?.currentWordIndex ?? 0) + 1} of ${snapshot?.totalWords ?? 8}`}
            </p>
          </div>
        )}

        {/* Word cadence hairline */}
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-zinc-900">
          <div
            className="h-full bg-blue-500 transition-[width] duration-75 ease-linear"
            style={{
              width: `${Math.round((snapshot?.roundProgress ?? 0) * 100)}%`,
            }}
          />
        </div>
      </div>

      {/* Sentence Strip & Controls */}
      <div className="border-t border-zinc-800/90 bg-zinc-900/50 px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 text-xs">
          {(snapshot?.words ?? DEMO_SENTENCE.split(" ")).map((word, idx) => {
            const active =
              snapshot?.phase === "running" && snapshot.currentWordIndex === idx;
            const passed =
              snapshot?.phase === "running" && snapshot.currentWordIndex > idx;
            return (
              <span
                key={`${word}-${idx}`}
                className={`rounded px-1.5 py-0.5 transition-colors ${
                  active
                    ? "bg-blue-500/20 text-blue-300 font-medium"
                    : passed
                      ? "text-zinc-500"
                      : "text-zinc-400"
                }`}
              >
                {word}
              </span>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggle}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            {isRunning ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                {isPaused ? "Resume" : isCompleted ? "Replay" : "Try Demo"}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-300 hover:text-white hover:bg-zinc-800 h-8 w-8 transition-colors cursor-pointer"
            aria-label="Restart demo"
            title="Restart demo"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <Link href="/practice/setup">
            <Button
              size="sm"
              variant="ghost"
              className="text-zinc-300 hover:text-white hover:bg-zinc-800"
            >
              Full screen
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
