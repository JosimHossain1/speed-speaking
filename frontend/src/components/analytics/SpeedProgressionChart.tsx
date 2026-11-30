import React from "react";
import { TrendingDown } from "lucide-react";
import { Card } from "@/components/ui/Card";
import type { StatisticsProgress } from "@/types";

export function SpeedProgressionChart({
  points,
}: {
  points: StatisticsProgress["speedProgression"];
}) {
  const maxSpeedInChart = points.length
    ? Math.max(...points.map((p) => p.initialDurationMs), 2500)
    : 2500;

  return (
    <Card className="p-6 space-y-5 h-full">
      <div>
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <TrendingDown className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          Speed Progression History
        </h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          Fastest achieved interval (ms) per recent session — shorter bars mean
          faster response speed.
        </p>
      </div>

      {points.length > 0 ? (
        <div className="h-44 flex items-end gap-2 pt-4">
          {points.map((point, idx) => {
            const heightPct = Math.max(
              12,
              Math.round((point.fastestIntervalMs / maxSpeedInChart) * 100)
            );
            return (
              <div
                key={point.sessionId}
                className="group relative flex-1 flex flex-col items-center justify-end h-full"
              >
                <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-9 z-10 whitespace-nowrap rounded-md bg-zinc-900 dark:bg-zinc-100 px-2 py-1 font-mono text-[10px] text-white dark:text-zinc-950 shadow-md">
                  {point.fastestIntervalMs} ms · {point.completedRounds} rd
                </div>
                <div
                  className="w-full max-w-[32px] rounded-t-md bg-zinc-900 dark:bg-blue-500 group-hover:bg-blue-600 dark:group-hover:bg-blue-400 transition-colors"
                  style={{ height: `${heightPct}%` }}
                />
                <span className="mt-2 font-mono text-[10px] text-zinc-400">
                  #{idx + 1}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="h-44 flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-sm text-zinc-500">
          Complete a few sessions to visualize your speed trend.
        </div>
      )}
    </Card>
  );
}
