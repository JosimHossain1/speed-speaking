"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Flame, Play } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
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
    <Card className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-zinc-950 text-zinc-50 border-zinc-800">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-blue-400">
          <Flame className="h-3.5 w-3.5" />
          3-Min Daily Sprint
        </div>
        <p className="text-sm sm:text-base font-medium text-white">
          3 curated sentences ·{" "}
          <span className="text-zinc-400">
            {sprint.items.map((i) => i.topic.name).join(" · ")}
          </span>
        </p>
      </div>

      <Button
        onClick={handleLaunchSprint}
        className="bg-white text-zinc-950 hover:bg-zinc-200 dark:bg-white dark:text-zinc-950 shrink-0"
      >
        <Play className="h-4 w-4" />
        Start Sprint
        <ArrowRight className="h-4 w-4" />
      </Button>
    </Card>
  );
}
