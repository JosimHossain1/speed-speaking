import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { TopicIcon } from "@/components/ui/TopicIcon";
import type { StatisticsOverview } from "@/types";

export function RecommendedTopicsCard({
  topics,
}: {
  topics: StatisticsOverview["recommendedTopics"];
}) {
  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          Recommended Topics
        </h2>
        <Link
          href="/topics"
          className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          All topics →
        </Link>
      </div>

      <div className="space-y-2.5">
        {topics.map((topic) => (
          <Link
            key={topic.id}
            href={`/practice/setup?topic=${topic.slug}`}
            className="group flex items-center justify-between gap-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 p-3.5 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 group-hover:bg-zinc-900 group-hover:text-white dark:group-hover:bg-zinc-100 dark:group-hover:text-zinc-950 transition-colors">
                <TopicIcon name={topic.icon} className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {topic.name}
                </p>
                <p className="text-xs text-zinc-500">
                  {topic.masteredCount ?? 0}/{topic.sentenceCount} mastered ·{" "}
                  {topic.sessionsCompleted} practiced
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 shrink-0" />
          </Link>
        ))}
      </div>
    </Card>
  );
}
