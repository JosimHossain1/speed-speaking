import React from "react";
import { Calendar } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { formatDurationMs } from "@/lib/utils/cn";
import type { StatisticsOverview } from "@/types";

export function DailyPracticeBanner({
  dailyStats,
}: {
  dailyStats?: StatisticsOverview["dailyStats"];
}) {
  const sessionsToday = dailyStats?.sessionsToday ?? 0;

  return (
    <Card className="p-5 sm:p-6 bg-zinc-950 text-zinc-50 border-zinc-800">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 text-blue-400">
            <Calendar className="h-4 w-4" />
          </span>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Today&apos;s Practice
            </p>
            <p className="text-sm font-medium text-zinc-100">
              {sessionsToday
                ? `${sessionsToday} ${sessionsToday === 1 ? "session" : "sessions"} completed today`
                : "No sessions recorded yet today — start your first warm-up"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 font-mono text-sm">
          <div>
            <p className="text-[11px] text-zinc-500">Rounds</p>
            <p className="text-lg font-semibold text-white">
              {dailyStats?.roundsToday ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500">Words</p>
            <p className="text-lg font-semibold text-white">
              {dailyStats?.wordsToday ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500">Time</p>
            <p className="text-lg font-semibold text-white">
              {formatDurationMs(dailyStats?.durationTodayMs ?? 0)}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
