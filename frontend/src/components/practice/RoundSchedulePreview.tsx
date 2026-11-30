import React from "react";
import { Repeat } from "lucide-react";

export function RoundSchedulePreview({
  schedule,
}: {
  schedule: Array<{ round: number; durationMs: number }>;
}) {
  const topSpeedMs =
    schedule.length > 0 ? schedule[schedule.length - 1].durationMs : null;

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/70 p-4 space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-zinc-700 dark:text-zinc-300">
          Speed Progression
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-emerald-600 dark:text-emerald-400">
          <Repeat className="h-3 w-3" />
          Auto-repeats at top speed
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
        {schedule.slice(0, 4).map((item) => (
          <span
            key={item.round}
            className="rounded-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-2 py-0.5 text-zinc-700 dark:text-zinc-300"
          >
            R{item.round}: {item.durationMs}ms
          </span>
        ))}
        {schedule.length > 5 && <span className="text-zinc-400 px-1">…</span>}
        {topSpeedMs !== null && (
          <span className="rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 px-2 py-0.5 text-emerald-700 dark:text-emerald-300">
            {topSpeedMs}ms ∞ until stopped
          </span>
        )}
      </div>
    </div>
  );
}
