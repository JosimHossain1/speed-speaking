import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { TopicIcon } from "@/components/ui/TopicIcon";
import type { Topic } from "@/types";

export interface TopicCardProps {
  topic: Pick<
    Topic,
    "slug" | "name" | "description" | "icon" | "sentenceCount" | "customSentenceCount"
  >;
  compact?: boolean;
}

export function TopicCard({ topic, compact = false }: TopicCardProps) {
  return (
    <Link href={`/practice/setup?topic=${topic.slug}`} className="group block h-full">
      <Card className="p-5 h-full flex flex-col justify-between transition-all duration-150 hover:border-zinc-400 dark:hover:border-zinc-600 hover:-translate-y-0.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 group-hover:bg-zinc-900 group-hover:text-white dark:group-hover:bg-zinc-100 dark:group-hover:text-zinc-950 transition-colors">
              <TopicIcon name={topic.icon} className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 truncate">
                {topic.name}
              </h3>
              <p className="font-mono text-[11px] text-zinc-500">
                {topic.sentenceCount} sentences
                {topic.customSentenceCount ? ` · +${topic.customSentenceCount}` : ""}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-zinc-300 dark:text-zinc-700 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 transition-colors shrink-0 mt-1" />
        </div>

        {!compact && (
          <p className="mt-3 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400 line-clamp-2">
            {topic.description}
          </p>
        )}
      </Card>
    </Link>
  );
}
