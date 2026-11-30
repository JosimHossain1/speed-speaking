"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Pause, Play, Repeat, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useSpeedEngine } from "@/hooks/useSpeedEngine";

const DEMO_SENTENCE = "I want to improve my English speaking skills.";

export function InteractiveDemo() {
  const { snapshot, pause, resume, restart } = useSpeedEngine({
    config: {
      sentence: DEMO_SENTENCE,
      initialDurationMs: 1400,
      reductionMs: 200,
      minDurationMs: 600,
      maxRounds: 5,
      difficulty: "INTERMEDIATE",
      roundTransitionMs: 0,
      continuousAtMinDuration: true,
      autoPauseOnHidden: true,
    },
    autoStart: false,
  });

  const isRunning = snapshot?.phase === "running";
  const isPaused = snapshot?.phase === "paused";
  const isAtMaxSpeed = snapshot?.isAtMaxSpeed ?? false;

  const handleToggle = () => {
    if (!snapshot) return;
    if (
      snapshot.phase === "idle" ||
      snapshot.phase === "completed" ||
      snapshot.phase === "stopped"
    ) {
      restart();
    } else if (snapshot.phase === "paused") {
      resume();
    } else {
      pause();
    }
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-50 overflow-hidden shadow-lg">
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
        <div className="flex items-center gap-3 font-mono text-zinc-300">
          <span>
            Round <strong className="text-white">{snapshot?.currentRound ?? 1}</strong>
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 ${
              isAtMaxSpeed
                ? "bg-emerald-950/60 border-emerald-800 text-emerald-400"
                : "bg-zinc-900 border-zinc-800 text-blue-400"
            }`}
          >
            {isAtMaxSpeed && <Repeat className="h-3 w-3" />}
            {snapshot?.currentWordDurationMs ?? 1400} ms
          </span>
        </div>
      </div>

      <div className="relative flex flex-col items-center justify-center min-h-[240px] sm:min-h-[270px] px-6 py-10 text-center">
        <div className="w-full flex flex-col items-center justify-center">
          <div className="h-24 sm:h-28 flex items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.span
                key={`${snapshot?.currentRound}-${snapshot?.currentWordIndex}`}
                initial={{ opacity: 0, scale: 0.94, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.075, ease: "easeOut" }}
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
              : isAtMaxSpeed
                ? `Top speed · repeating automatically · Word ${(snapshot?.currentWordIndex ?? 0) + 1} of ${snapshot?.totalWords ?? 8}`
                : `Word ${(snapshot?.currentWordIndex ?? 0) + 1} of ${snapshot?.totalWords ?? 8}`}
          </p>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-zinc-900">
          <div
            className={`h-full transition-[width] duration-75 ease-linear ${
              isAtMaxSpeed ? "bg-emerald-500" : "bg-blue-500"
            }`}
            style={{
              width: `${Math.round((snapshot?.roundProgress ?? 0) * 100)}%`,
            }}
          />
        </div>
      </div>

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
                {isPaused ? "Resume" : "Try Demo"}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={restart}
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
