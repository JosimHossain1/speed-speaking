import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { TopicIcon } from "@/components/ui/TopicIcon";
import type { Topic } from "@/types";

export interface TopicCardProps {
  topic: Pick<
    Topic,
    | "slug"
    | "name"
    | "description"
    | "icon"
    | "sentenceCount"
    | "customSentenceCount"
    | "difficultyCounts"
  >;
  compact?: boolean;
}

export function TopicCard({ topic, compact = false }: TopicCardProps) {
  return (
    <Link href={`/practice/setup?topic=${topic.slug}`} className="group block h-full">
      <Card className="p-6 h-full flex flex-col justify-between transition-all duration-150 hover:border-zinc-400 dark:hover:border-zinc-600 hover:-translate-y-0.5">
        <div>
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 group-hover:bg-zinc-900 group-hover:text-white dark:group-hover:bg-zinc-100 dark:group-hover:text-zinc-950 transition-colors">
              <TopicIcon name={topic.icon} className="h-5 w-5" />
            </div>
            <div className="text-right">
              <span className="font-mono text-xs font-medium text-zinc-600 dark:text-zinc-300">
                {topic.sentenceCount} sentences
              </span>
              {topic.customSentenceCount ? (
                <p className="text-[11px] text-blue-600 dark:text-blue-400">
                  +{topic.customSentenceCount} custom
                </p>
              ) : null}
            </div>
          </div>

          <h3 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {topic.name}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {topic.description}
          </p>
        </div>

        {!compact && (
          <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {topic.difficultyCounts?.BEGINNER ? (
                <Badge variant="beginner">B: {topic.difficultyCounts.BEGINNER}</Badge>
              ) : null}
              {topic.difficultyCounts?.INTERMEDIATE ? (
                <Badge variant="intermediate">
                  I: {topic.difficultyCounts.INTERMEDIATE}
                </Badge>
              ) : null}
              {topic.difficultyCounts?.ADVANCED ? (
                <Badge variant="advanced">A: {topic.difficultyCounts.ADVANCED}</Badge>
              ) : null}
            </div>

            <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100">
              Practice
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        )}
      </Card>
    </Link>
  );
}
