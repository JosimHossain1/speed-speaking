"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Gauge,
  History,
  Layers,
  Play,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DailyPracticeBanner } from "@/components/analytics/DailyPracticeBanner";
import { DailySprintCard } from "@/components/analytics/DailySprintCard";
import { RecommendedTopicsCard } from "@/components/analytics/RecommendedTopicsCard";
import { SessionHistoryItem } from "@/components/practice/SessionHistoryItem";
import { TopicCard } from "@/components/topics/TopicCard";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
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
        .catch(() => setError("Unable to load your dashboard metrics."))
        .finally(() => setLoading(false));
    } else {
      topicsApi
        .list()
        .then((data) => setGuestTopics(data.slice(0, 4)))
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
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-8">
          <Skeleton className="h-12 w-72" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Skeleton className="lg:col-span-7 h-72 rounded-2xl" />
            <Skeleton className="lg:col-span-5 h-72 rounded-2xl" />
          </div>
        </div>
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14 space-y-10">
          <PageHeader
            eyebrow="Guest Workspace"
            title="Ready to train your speaking pace?"
            description="Jump directly into a progressive speed speaking session, or sign in to unlock personal speed analytics, daily tracking, and full session history."
            action={
              <div className="flex flex-wrap gap-2.5">
                <Link href="/practice/setup">
                  <Button size="lg">
                    <Play className="h-4 w-4" />
                    Start Practicing
                  </Button>
                </Link>
                <Link href="/practice/quick-response">
                  <Button size="lg" variant="outline">
                    <Zap className="h-4 w-4 text-amber-500" />
                    Quick Response
                  </Button>
                </Link>
                <Link href="/auth/signup">
                  <Button size="lg" variant="outline">
                    Create Free Account
                  </Button>
                </Link>
              </div>
            }
          />

          <DailySprintCard />

          <Card className="p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-zinc-900/70">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Track your fastest intervals over time
                </h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Signed-in speakers automatically record completed rounds, daily
                  practice time, best speed per topic, and custom sentences.
                </p>
              </div>
            </div>
            <Link href="/auth/login" className="shrink-0">
              <Button variant="secondary">Sign in</Button>
            </Link>
          </Card>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                Recommended Topics to Try
              </h2>
              <Link
                href="/topics"
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Browse all 10 topics →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {guestTopics.map((topic) => (
                <TopicCard key={topic.id} topic={topic} compact />
              ))}
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-12 space-y-8">
        <PageHeader
          eyebrow="Dashboard"
          title={`Welcome back, ${user.name.split(" ")[0]}`}
          description="Consistency builds effortless speaking fluency. Ready for a quick progressive round?"
          action={
            <div className="flex flex-wrap gap-2.5">
              <Link href="/practice/quick-response">
                <Button size="lg" variant="outline">
                  <Zap className="h-4 w-4 text-amber-500" />
                  Quick Response
                </Button>
              </Link>
              <Link href="/practice/setup">
                <Button size="lg">
                  <Play className="h-4 w-4" />
                  Start Practicing
                </Button>
              </Link>
            </div>
          }
        />

        {error && <Alert variant="error">{error}</Alert>}

        <DailySprintCard />

        <DailyPracticeBanner dailyStats={overview?.dailyStats} />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Sessions"
            value={overview?.totalSessions ?? 0}
            icon={<Sparkles className="h-3.5 w-3.5" />}
          />
          <StatCard
            label="Completed Rounds"
            value={overview?.totalCompletedRounds ?? 0}
            icon={<Layers className="h-3.5 w-3.5" />}
          />
          <StatCard
            label="Best Achieved Speed"
            value={formatSpeedMs(overview?.bestAchievedSpeedMs)}
            icon={<Gauge className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />}
            accent
          />
          <StatCard
            label="Total Practice Time"
            value={formatDurationMs(overview?.totalPracticeDurationMs ?? 0)}
            icon={<Clock className="h-3.5 w-3.5" />}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-7 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Recent Practice History
              </h2>
              <Link
                href="/history"
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Full history
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {overview && overview.recentSessions.length > 0 ? (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {overview.recentSessions.map((session) => (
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
                title="No sessions recorded yet"
                description="Your completed rounds and speed benchmarks will appear here after your first session."
                action={
                  <Link href="/practice/setup">
                    <Button size="sm">Start First Session</Button>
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
