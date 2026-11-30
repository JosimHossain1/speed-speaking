import React from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { CompletedRoundSummary } from "@/lib/speed-engine";

export function RoundProgressionBars({
  rounds,
  initialDurationMs,
  fastestIntervalMs,
}: {
  rounds: CompletedRoundSummary[];
  initialDurationMs: number;
  fastestIntervalMs: number | null;
}) {
  if (rounds.length === 0) return null;

  const speedGainMs =
    fastestIntervalMs !== null
      ? Math.max(0, initialDurationMs - fastestIntervalMs)
      : 0;
  const speedGainPct =
    fastestIntervalMs && initialDurationMs > 0
      ? Math.round((speedGainMs / initialDurationMs) * 100)
      : 0;

  return (
    <Card className="p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Round-by-Round Speed Progression
          </h2>
          <p className="text-xs text-zinc-500">
            Lower millisecond intervals indicate faster spoken responsiveness.
          </p>
        </div>
        {speedGainMs > 0 && (
          <Badge variant="accent">
            -{speedGainMs} ms ({speedGainPct}% faster)
          </Badge>
        )}
      </div>

      <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
        {rounds.map((r) => {
          const barPct = Math.max(
            12,
            Math.round((r.wordDurationMs / Math.max(1, initialDurationMs)) * 100)
          );
          return (
            <div
              key={r.roundNumber}
              className="grid grid-cols-12 items-center gap-3 text-xs"
            >
              <span className="col-span-3 sm:col-span-2 font-mono text-zinc-500">
                Round {r.roundNumber}
              </span>
              <div className="col-span-6 sm:col-span-7 h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    r.completed
                      ? "bg-zinc-900 dark:bg-blue-500"
                      : "bg-zinc-400 dark:bg-zinc-600"
                  }`}
                  style={{ width: `${barPct}%` }}
                />
              </div>
              <span className="col-span-3 text-right font-mono font-medium text-zinc-800 dark:text-zinc-200">
                {r.wordDurationMs} ms
                {!r.completed && (
                  <span className="ml-1 text-[10px] text-zinc-400">
                    (partial)
                  </span>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
