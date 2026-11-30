import React from "react";
import { Card } from "@/components/ui/Card";
import { TopicIcon } from "@/components/ui/TopicIcon";
import { formatSpeedMs } from "@/lib/utils/cn";
import type { StatisticsProgress } from "@/types";

export function TopicProgressList({
  items,
}: {
  items: StatisticsProgress["topicProgress"];
}) {
  return (
    <Card className="p-6 space-y-4 h-full">
      <div>
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          Topic-Wise Progress
        </h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          Completed rounds and best interval across domains.
        </p>
      </div>

      <div className="space-y-2.5 max-h-[215px] overflow-y-auto pr-1">
        {items.map((item) => (
          <div
            key={item.topicId}
            className="flex items-center justify-between gap-3 rounded-xl border border-zinc-100 dark:border-zinc-800/80 px-3 py-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                <TopicIcon name={item.icon} className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                  {item.name}
                </p>
                <p className="font-mono text-[11px] text-zinc-500">
                  {item.sessionsCount} sess · {item.totalRounds} rd
                </p>
              </div>
            </div>
            <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 shrink-0">
              {formatSpeedMs(item.bestSpeedMs)}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
