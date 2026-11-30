"use client";

import React from "react";
import { X } from "lucide-react";
import { difficultyLabel } from "@/lib/utils/cn";
import type { Difficulty } from "@/types";

export function PracticeHud({
  currentRound,
  plannedTotalRounds,
  currentWordDurationMs,
  currentWordIndex,
  totalWords,
  difficulty,
  overallProgress,
  onExit,
}: {
  currentRound: number;
  plannedTotalRounds: number;
  currentWordDurationMs: number;
  currentWordIndex: number;
  totalWords: number;
  difficulty: Difficulty;
  overallProgress: number;
  onExit: () => void;
}) {
  return (
    <>
      <div className="h-[3px] w-full bg-zinc-900">
        <div
          className="h-full bg-blue-500 transition-[width] duration-150 ease-out"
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
              <span className="text-zinc-600">/{plannedTotalRounds}</span>
            </span>
          </div>

          <span className="h-4 w-px bg-zinc-800" />

          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">
              Speed
            </span>
            <span className="rounded-md border border-zinc-800 bg-zinc-900/90 px-2.5 py-0.5 font-mono text-sm font-medium text-blue-400">
              {currentWordDurationMs} ms
            </span>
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
    </>
  );
}
