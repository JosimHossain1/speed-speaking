"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Flame, Play } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DifficultyBadge } from "@/components/ui/Badge";
import { statisticsApi } from "@/lib/api/services";
import { usePracticeStore } from "@/store/practiceStore";
import type { DailySprint } from "@/types";

export function DailySprintCard() {
  const router = useRouter();
  const startPlaylist = usePracticeStore((s) => s.startPlaylist);
  const [sprint, setSprint] = useState<DailySprint | null>(null);

  useEffect(() => {
    statisticsApi
      .getDailySprint()
      .then(setSprint)
      .catch(() => {});
  }, []);

  if (!sprint || sprint.items.length === 0) {
    return null;
  }

  const handleLaunchSprint = () => {
    startPlaylist(
      "Daily Sprint",
      sprint.items.map((item) => ({
        topicId: item.topicId,
        topicName: item.topic.name,
        topicSlug: item.topic.slug,
        sentenceId: item.id,
        userSentenceId: null,
        sentenceText: item.text,
        difficulty: item.difficulty,
      }))
    );
    router.push("/practice/session");
  };

  return (
    <Card className="p-6 border-blue-200/80 dark:border-blue-900/60 bg-white dark:bg-zinc-900/80 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-blue-600 dark:text-blue-400">
            <Flame className="h-3.5 w-3.5" />
            Today&apos;s Guided Drill · {sprint.date}
          </div>
          <h2 className="font-serif text-2xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
            3-Minute Daily Fluency Sprint
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Zero setup friction — drill 3 curated sentences back-to-back from
            warm-up to executive fluency.
          </p>
        </div>

        <Button size="lg" onClick={handleLaunchSprint} className="shrink-0">
          <Play className="h-4 w-4" />
          Start Daily Sprint
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {sprint.items.map((item, idx) => (
          <div
            key={item.id}
            className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 p-3.5 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-zinc-400">
                0{idx + 1} · {item.topic.name}
              </span>
              <DifficultyBadge difficulty={item.difficulty} />
            </div>
            <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 line-clamp-2">
              &ldquo;{item.text}&rdquo;
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}
