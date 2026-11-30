"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  Clock,
  Gauge,
  History,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DifficultyBadge } from "@/components/ui/Badge";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";
import { TopicIcon } from "@/components/ui/TopicIcon";
import { statisticsApi, topicsApi } from "@/lib/api/services";
import { useAuthStore } from "@/store/authStore";
import { usePracticeStore } from "@/store/practiceStore";
import {
  formatDurationMs,
  formatRelativeDate,
  formatSpeedMs,
} from "@/lib/utils/cn";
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

  // Guest Dashboard View
  if (!user) {
    return (
      <AppShell>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-widest text-blue-600 dark:text-blue-400">
                Guest Workspace
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
                Ready to train your speaking pace?
              </h1>
              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-xl">
                Jump directly into a progressive speed speaking session, or sign
                in to unlock personal speed analytics, daily tracking, and full
                session history.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link href="/practice/setup">
                <Button size="lg">
                  <Play className="h-4 w-4" />
                  Start Practicing
                </Button>
              </Link>
              <Link href="/auth/signup">
                <Button size="lg" variant="outline">
                  Create Free Account
                </Button>
              </Link>
            </div>
          </div>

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
                <Link
                  key={topic.id}
                  href={`/practice/setup?topic=${topic.slug}`}
                  className="group"
                >
                  <Card className="p-5 h-full hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors space-y-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                      <TopicIcon name={topic.icon} className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {topic.name}
                      </h3>
                      <p className="mt-1 text-xs text-zinc-500 line-clamp-2">
                        {topic.description}
                      </p>
                    </div>
                  </Card>
                </Link>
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
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-mono text-xs uppercase tracking-widest text-blue-600 dark:text-blue-400">
              Dashboard
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
              Welcome back, {user.name.split(" ")[0]}
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Consistency builds effortless speaking fluency. Ready for a quick
              progressive round?
            </p>
          </div>
          <Link href="/practice/setup">
            <Button size="lg">
              <Play className="h-4 w-4" />
              Start Practicing
            </Button>
          </Link>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Daily Practice Strip */}
        <Card className="p-5 sm:p-6 bg-zinc-950 text-zinc-50 border-zinc-800">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 text-blue-400">
                <Calendar className="h-4 w-4" />
              </span>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  Today&apos;s Practice
                </p>
                <p className="text-sm font-medium text-zinc-100">
                  {overview?.dailyStats.sessionsToday
                    ? `${overview.dailyStats.sessionsToday} ${overview.dailyStats.sessionsToday === 1 ? "session" : "sessions"} completed today`
                    : "No sessions recorded yet today — start your first warm-up"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 font-mono text-sm">
              <div>
                <p className="text-[11px] text-zinc-500">Rounds</p>
                <p className="text-lg font-semibold text-white">
                  {overview?.dailyStats.roundsToday ?? 0}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-500">Words</p>
                <p className="text-lg font-semibold text-white">
                  {overview?.dailyStats.wordsToday ?? 0}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-500">Time</p>
                <p className="text-lg font-semibold text-white">
                  {formatDurationMs(overview?.dailyStats.durationTodayMs ?? 0)}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* All-Time Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <Sparkles className="h-3.5 w-3.5" />
              Total Sessions
            </div>
            <p className="font-mono text-3xl font-semibold text-zinc-900 dark:text-zinc-50">
              {overview?.totalSessions ?? 0}
            </p>
          </Card>

          <Card className="p-5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <Layers className="h-3.5 w-3.5" />
              Completed Rounds
            </div>
            <p className="font-mono text-3xl font-semibold text-zinc-900 dark:text-zinc-50">
              {overview?.totalCompletedRounds ?? 0}
            </p>
          </Card>

          <Card className="p-5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <Gauge className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              Best Achieved Speed
            </div>
            <p className="font-mono text-3xl font-semibold text-blue-600 dark:text-blue-400">
              {formatSpeedMs(overview?.bestAchievedSpeedMs)}
            </p>
          </Card>

          <Card className="p-5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <Clock className="h-3.5 w-3.5" />
              Total Practice Time
            </div>
            <p className="font-mono text-3xl font-semibold text-zinc-900 dark:text-zinc-50">
              {formatDurationMs(overview?.totalPracticeDurationMs ?? 0)}
            </p>
          </Card>
        </div>

        {/* Lower Split: Recent History + Recommended Topics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Recent Practice History */}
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
                  <div
                    key={session.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        &ldquo;{session.sentenceText}&rdquo;
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                        <span>{session.topic?.name ?? "Custom"}</span>
                        <span>·</span>
                        <DifficultyBadge difficulty={session.difficulty} />
                        <span className="font-mono">
                          {session.completedRounds} rd
                        </span>
                        {session.fastestIntervalMs && (
                          <span className="font-mono text-blue-600 dark:text-blue-400">
                            {session.fastestIntervalMs} ms
                          </span>
                        )}
                        <span>· {formatRelativeDate(session.startedAt)}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleReplay(session)}
                      className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      title="Practice this sentence again"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Replay
                    </button>
                  </div>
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

          {/* Recommended Topics */}
          <Card className="lg:col-span-5 p-6 space-y-4">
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
              {(overview?.recommendedTopics ?? []).map((topic) => (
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
                        {topic.sentenceCount} sentences ·{" "}
                        {topic.sessionsCompleted} practiced
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 shrink-0" />
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
