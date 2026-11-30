"use client";

import React from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DifficultyBadge } from "@/components/ui/Badge";
import {
  formatDurationMs,
  formatRelativeDate,
  formatSpeedMs,
} from "@/lib/utils/cn";
import type { PracticeSession } from "@/types";

export function SessionHistoryItem({
  session,
  onReplay,
  detailed = false,
}: {
  session: PracticeSession;
  onReplay: (session: PracticeSession) => void;
  detailed?: boolean;
}) {
  return (
    <div className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1.5 min-w-0">
        <p
          className={`text-sm font-medium text-zinc-900 dark:text-zinc-100 ${
            detailed ? "" : "truncate"
          }`}
        >
          &ldquo;{session.sentenceText}&rdquo;
        </p>
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span className="font-medium text-zinc-700 dark:text-zinc-300">
            {session.topic?.name ?? "Custom"}
          </span>
          <DifficultyBadge difficulty={session.difficulty} />
          <span className="font-mono">
            {session.completedRounds}{" "}
            {detailed ? "rounds" : "rd"}
          </span>
          {detailed ? (
            <>
              <span className="font-mono">
                Start {session.initialDurationMs}ms → Best{" "}
                <strong className="text-blue-600 dark:text-blue-400">
                  {formatSpeedMs(session.fastestIntervalMs)}
                </strong>
              </span>
              <span className="font-mono">
                {formatDurationMs(session.totalDurationMs)}
              </span>
            </>
          ) : session.fastestIntervalMs ? (
            <span className="font-mono text-blue-600 dark:text-blue-400">
              {session.fastestIntervalMs} ms
            </span>
          ) : null}
          <span>· {formatRelativeDate(session.startedAt)}</span>
        </div>
      </div>

      <Button
        variant="outline"
        size="sm"
        onClick={() => onReplay(session)}
        className="shrink-0 self-start sm:self-center"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        {detailed ? "Practice Again" : "Replay"}
      </Button>
    </div>
  );
}
