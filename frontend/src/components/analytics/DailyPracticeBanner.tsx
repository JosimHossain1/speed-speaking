import React from "react";
import { Calendar, Flame, Target } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { formatDurationMs } from "@/lib/utils/cn";
import type { StatisticsOverview } from "@/types";

export function DailyPracticeBanner({
  dailyStats,
}: {
  dailyStats?: StatisticsOverview["dailyStats"];
}) {
  const sessionsToday = dailyStats?.sessionsToday ?? 0;
  const currentStreak = dailyStats?.currentStreakDays ?? 0;
  const longestStreak = dailyStats?.longestStreakDays ?? 0;
  const goalMinutes = dailyStats?.dailyGoalMinutes ?? 5;
  const goalPct = dailyStats?.dailyGoalProgressPct ?? 0;

  return (
    <Card className="p-5 sm:p-6 bg-zinc-950 text-zinc-50 border-zinc-800 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 text-blue-400">
            <Calendar className="h-4 w-4" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                Today&apos;s Practice
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/25 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                <Flame className="h-3 w-3" />
                {currentStreak}d streak
                {longestStreak > currentStreak ? ` (best ${longestStreak}d)` : ""}
              </span>
            </div>
            <p className="text-sm font-medium text-zinc-100 mt-0.5">
              {sessionsToday
                ? `${sessionsToday} ${sessionsToday === 1 ? "session" : "sessions"} completed today`
                : "No sessions recorded yet today — start your 3-min sprint"}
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

      {/* Daily Minutes Goal Progress Bar */}
      <div className="space-y-1.5 pt-1 border-t border-zinc-900">
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="inline-flex items-center gap-1.5 text-zinc-400">
            <Target className="h-3.5 w-3.5 text-emerald-400" />
            Daily Speaking Goal ({goalMinutes} min)
          </span>
          <span className={goalPct >= 100 ? "text-emerald-400" : "text-zinc-300"}>
            {goalPct}%{goalPct >= 100 ? " · Goal reached!" : ""}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${
              goalPct >= 100 ? "bg-emerald-500" : "bg-blue-500"
            }`}
            style={{ width: `${goalPct}%` }}
          />
        </div>
      </div>
    </Card>
  );
}
