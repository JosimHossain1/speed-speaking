"use client";

import React from "react";
import { Award, EyeOff, Repeat, Square } from "lucide-react";
import type { Difficulty } from "@/types";

export function PracticeHud({
  currentRound,
  currentWordDurationMs,
  currentWordIndex,
  totalWords,
  overallProgress,
  isAtMaxSpeed,
  personalBestMs,
  playlistProgress,
  blindMaskPct,
  onExit,
}: {
  currentRound: number;
  currentWordDurationMs: number;
  currentWordIndex: number;
  totalWords: number;
  difficulty: Difficulty;
  overallProgress: number;
  isAtMaxSpeed: boolean;
  personalBestMs?: number | null;
  playlistProgress?: {
    current: number;
    total: number;
    title: string | null;
  } | null;
  blindMaskPct?: number;
  onExit: () => void;
}) {
  return (
    <>
      <div className="h-[2px] w-full bg-zinc-900">
        <div
          className={`h-full transition-[width] duration-150 ease-out ${
            isAtMaxSpeed ? "bg-emerald-500" : "bg-blue-500"
          }`}
          style={{ width: `${Math.round(overallProgress * 100)}%` }}
        />
      </div>

      <header className="flex items-center justify-between gap-3 px-6 sm:px-8 py-5">
        <div className="flex items-center gap-3 font-mono text-xs sm:text-sm">
          <span className="text-zinc-400">
            R<strong className="text-zinc-100 ml-0.5">{currentRound}</strong>
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium ${
              isAtMaxSpeed
                ? "bg-emerald-500/15 text-emerald-400"
                : "bg-zinc-900 text-blue-400"
            }`}
          >
            {isAtMaxSpeed && <Repeat className="h-3 w-3" />}
            {currentWordDurationMs}ms
          </span>

          <span className="text-zinc-500">
            {currentWordIndex + 1}/{totalWords}
          </span>

          {personalBestMs && (
            <span className="hidden md:inline-flex items-center gap-1 text-amber-400/80 text-xs">
              <Award className="h-3 w-3" />
              {personalBestMs}ms
            </span>
          )}

          {blindMaskPct && blindMaskPct > 0 ? (
            <span className="inline-flex items-center gap-1 text-violet-300 text-xs">
              <EyeOff className="h-3 w-3" />
              {blindMaskPct}%
            </span>
          ) : null}

          {playlistProgress && (
            <span className="hidden sm:inline text-zinc-500 text-xs">
              · {playlistProgress.current}/{playlistProgress.total}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white hover:border-zinc-700 transition-colors cursor-pointer"
          aria-label="Stop practice"
        >
          <Square className="h-3 w-3 fill-current" />
          Stop
        </button>
      </header>
    </>
  );
}
