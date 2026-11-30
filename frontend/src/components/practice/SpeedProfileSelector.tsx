"use client";

import React from "react";
import { SPEED_PROFILES } from "@/lib/speed-engine";
import type { Difficulty } from "@/types";

export function SpeedProfileSelector({
  value,
  onSelect,
}: {
  value: Difficulty;
  onSelect: (level: Difficulty) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      {(["BEGINNER", "INTERMEDIATE", "ADVANCED"] as Difficulty[]).map((lvl) => {
        const prof = SPEED_PROFILES[lvl];
        const active = value === lvl;
        return (
          <button
            key={lvl}
            type="button"
            onClick={() => onSelect(lvl)}
            className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
              active
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-zinc-400"
            }`}
          >
            <p className="text-xs sm:text-sm font-semibold">{prof.name}</p>
            <p
              className={`mt-1 font-mono text-[11px] ${
                active
                  ? "text-zinc-300 dark:text-zinc-700"
                  : "text-zinc-500"
              }`}
            >
              {prof.initialDurationMs}ms
            </p>
            <p
              className={`font-mono text-[10px] ${
                active
                  ? "text-zinc-400 dark:text-zinc-600"
                  : "text-zinc-400"
              }`}
            >
              -{prof.reductionMs}ms / rd
            </p>
          </button>
        );
      })}
    </div>
  );
}
