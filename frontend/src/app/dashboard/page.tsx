"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Flame,
  Gauge,
  History,
  Layers,
  Play,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DailySprintCard } from "@/components/analytics/DailySprintCard";
import { RecommendedTopicsCard } from "@/components/analytics/RecommendedTopicsCard";
import { SessionHistoryItem } from "@/components/practice/SessionHistoryItem";
import { TopicCard } from "@/components/topics/TopicCard";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";
import { statisticsApi, topicsApi } from "@/lib/api/services";
import { useAuthStore } from "@/store/authStore";
import { usePracticeStore } from "@/store/practiceStore";
import { formatDurationMs, formatSpeedMs } from "@/lib/utils/cn";
import type { PracticeSession, StatisticsOverview, Topic } from "@/types";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();
  const setConfig = usePracticeStore((s) => s.setConfig);

  const [overview, setOverview] = useState<StatisticsOverview | null>(null);
  const [guestTopics, setGuestTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isInitialized) return;
    setLoading(true);
    setError(null);

    if (user) {
      statisticsApi
        .getOverview()
        .then(setOverview)
        .catch(() => setError("Unable to load dashboard."))
        .finally(() => setLoading(false));
    } else {
      topicsApi
        .list()
        .then((data) => setGuestTopics(data.slice(0, 6)))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [user, isInitialized]);

  const handleReplay = (session: PracticeSession) => {
    setConfig({
      topicId: session.topicId ?? null,
      topicName: session.topic?.name ?? "Custom",
      topicSlug: session.topic?.slug ?? null,
      sentenceId: session.sentenceId ?? null,
      userSentenceId: session.userSentenceId ?? null,
      sentenceText: session.sentenceText,
      difficulty: session.difficulty,
      initialDurationMs: session.initialDurationMs,
      reductionMs: session.reductionMs,
      minDurationMs: session.minDurationMs,
      maxRounds: session.maxRounds,
    });
    router.push("/practice/session");
  };

  if (!isInitialized || loading) {
    return (
      <AppShell>
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 space-y-6">
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-24 rounded-2xl" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell>
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 sm:py-14 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
                Start speaking
              </h1>
              <p className="text-sm text-zinc-500 mt-1">
                Practice freely as a guest, or sign in to save your progress.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/practice/quick-response">
                <Button variant="outline">
                  <Zap className="h-4 w-4 text-amber-500" />
                  Quick Drill
                </Button>
              </Link>
              <Link href="/practice/setup">
                <Button>
                  <Play className="h-4 w-4" />
                  Practice
                </Button>
              </Link>
            </div>
          </div>

          <DailySprintCard />

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
                Topics
              </h2>
              <Link
                href="/topics"
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                All 12 topics →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {guestTopics.map((topic) => (
                <TopicCard key={topic.id} topic={topic} compact />
              ))}
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  const streak = overview?.dailyStats.currentStreakDays ?? 0;
  const goalPct = overview?.dailyStats.dailyGoalProgressPct ?? 0;

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 sm:py-12 space-y-7">
        {/* Clean Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
            Hi, {user.name.split(" ")[0]}
          </h1>
          <div className="flex flex-wrap gap-2">
            <Link href="/practice/quick-response">
              <Button variant="outline">
                <Zap className="h-4 w-4 text-amber-500" />
                Quick Drill
              </Button>
            </Link>
            <Link href="/practice/setup">
              <Button>
                <Play className="h-4 w-4" />
                Practice
              </Button>
            </Link>
          </div>
        </div>

        {error && <Alert variant="error">{error}</Alert>}

        <DailySprintCard />

        {/* Single Clean 4-Metric Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Streak"
            value={`${streak}d`}
            icon={<Flame className="h-3.5 w-3.5 text-amber-500" />}
          />
          <StatCard
            label={`Today (${goalPct}% goal)`}
            value={formatDurationMs(overview?.dailyStats.durationTodayMs ?? 0)}
            icon={<Clock className="h-3.5 w-3.5" />}
          />
          <StatCard
            label="Best Speed"
            value={formatSpeedMs(overview?.bestAchievedSpeedMs)}
            icon={<Gauge className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />}
            accent
          />
          <StatCard
            label="Total Rounds"
            value={overview?.totalCompletedRounds ?? 0}
            icon={<Layers className="h-3.5 w-3.5" />}
          />
        </div>

        {/* Lower Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-7 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
                Recent
              </h2>
              <Link
                href="/history"
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                All history
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {overview && overview.recentSessions.length > 0 ? (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {overview.recentSessions.slice(0, 5).map((session) => (
                  <SessionHistoryItem
                    key={session.id}
                    session={session}
                    onReplay={handleReplay}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<History className="h-5 w-5" />}
                title="No sessions yet"
                description="Complete a round to track your speed here."
                action={
                  <Link href="/practice/setup">
                    <Button size="sm">Start Practicing</Button>
                  </Link>
                }
              />
            )}
          </Card>

          <div className="lg:col-span-5">
            <RecommendedTopicsCard topics={overview?.recommendedTopics ?? []} />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
