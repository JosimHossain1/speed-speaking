import React from "react";

export function RoundSchedulePreview({
  schedule,
}: {
  schedule: Array<{ round: number; durationMs: number }>;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/70 p-4 space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-zinc-700 dark:text-zinc-300">
          Planned Progression
        </span>
        <span className="font-mono text-zinc-500">{schedule.length} rounds</span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
        {schedule.slice(0, 5).map((item) => (
          <span
            key={item.round}
            className="rounded-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-2 py-0.5 text-zinc-700 dark:text-zinc-300"
          >
            R{item.round}: {item.durationMs}ms
          </span>
        ))}
        {schedule.length > 6 && <span className="text-zinc-400 px-1">…</span>}
        {schedule.length > 5 && (
          <span className="rounded-md bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 px-2 py-0.5 text-blue-700 dark:text-blue-300">
            R{schedule[schedule.length - 1].round}:{" "}
            {schedule[schedule.length - 1].durationMs}ms
          </span>
        )}
      </div>
    </div>
  );
}
