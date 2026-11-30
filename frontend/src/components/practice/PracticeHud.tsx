"use client";

import React from "react";
import { Repeat, Square } from "lucide-react";
import { difficultyLabel } from "@/lib/utils/cn";
import type { Difficulty } from "@/types";

export function PracticeHud({
  currentRound,
  currentWordDurationMs,
  currentWordIndex,
  totalWords,
  difficulty,
  overallProgress,
  isAtMaxSpeed,
  onExit,
}: {
  currentRound: number;
  currentWordDurationMs: number;
  currentWordIndex: number;
  totalWords: number;
  difficulty: Difficulty;
  overallProgress: number;
  isAtMaxSpeed: boolean;
  onExit: () => void;
}) {
  return (
    <>
      <div className="h-[3px] w-full bg-zinc-900">
        <div
          className={`h-full transition-[width] duration-150 ease-out ${
            isAtMaxSpeed ? "bg-emerald-500" : "bg-blue-500"
          }`}
          style={{ width: `${Math.round(overallProgress * 100)}%` }}
        />
      </div>

      <header className="flex items-center justify-between px-5 sm:px-8 py-5">
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              Round
            </span>
            <span className="font-mono text-sm sm:text-base font-semibold text-zinc-100">
              {currentRound}
            </span>
          </div>

          <span className="h-4 w-px bg-zinc-800" />

          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              Speed
            </span>
            <span
              className={`rounded-md border px-2.5 py-0.5 font-mono text-sm font-medium ${
                isAtMaxSpeed
                  ? "border-emerald-800/80 bg-emerald-950/60 text-emerald-400"
                  : "border-zinc-800 bg-zinc-900/90 text-blue-400"
              }`}
            >
              {currentWordDurationMs} ms
            </span>
            {isAtMaxSpeed && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 font-mono text-[11px] text-emerald-400">
                <Repeat className="h-3 w-3" />
                Top Speed · Auto Repeat
              </span>
            )}
          </div>

          <span className="hidden sm:inline-block h-4 w-px bg-zinc-800" />

          <div className="hidden sm:flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              Word
            </span>
            <span className="font-mono text-sm text-zinc-300">
              {currentWordIndex + 1} of {totalWords}
            </span>
          </div>

          <span className="hidden md:inline-block rounded-full border border-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-400">
            {difficultyLabel(difficulty)}
          </span>
        </div>

        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white hover:border-zinc-700 transition-colors cursor-pointer"
          aria-label="Stop and exit practice"
        >
          <Square className="h-3 w-3 fill-current" />
          <span>Stop</span>
          <kbd className="hidden sm:inline font-mono text-[10px] text-zinc-500 ml-1">
            Esc
          </kbd>
        </button>
      </header>
    </>
  );
}
