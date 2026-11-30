"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Gauge,
  History as HistoryIcon,
  RotateCcw,
  TrendingDown,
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
import type {
  Difficulty,
  PaginationMeta,
  PracticeSession,
  StatisticsProgress,
  Topic,
} from "@/types";

export default function PracticeHistoryPage() {
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();
  const setConfig = usePracticeStore((s) => s.setConfig);

  const [progress, setProgress] = useState<StatisticsProgress | null>(null);
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [topics, setTopics] = useState<Topic[]>([]);
  const [topicFilter, setTopicFilter] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | "">("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [prog, hist, topicList] = await Promise.all([
        statisticsApi.getProgress(),
        statisticsApi.getHistory({
          page,
          limit: 10,
          topicId: topicFilter || undefined,
          difficulty: difficultyFilter || undefined,
        }),
        topicsApi.list(),
      ]);
      setProgress(prog);
      setSessions(hist.items);
      setPagination(hist.pagination);
      setTopics(topicList);
    } catch {
      // Handled by empty fallback
    } finally {
      setLoading(false);
    }
  }, [user, page, topicFilter, difficultyFilter]);

  useEffect(() => {
    if (!isInitialized) return;
    if (!user) {
      setLoading(false);
      return;
    }
    void loadHistory();
  }, [isInitialized, user, loadHistory]);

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

  if (isInitialized && !user) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl px-4 py-20">
          <EmptyState
            icon={<HistoryIcon className="h-5 w-5" />}
            title="Sign in to view your practice history"
            description="Every progressive session you complete while signed in is logged here with speed trends and topic-wise progress."
            action={
              <div className="flex gap-3">
                <Link href="/auth/login">
                  <Button>Sign In</Button>
                </Link>
                <Link href="/auth/signup">
                  <Button variant="outline">Create Free Account</Button>
                </Link>
              </div>
            }
          />
        </div>
      </AppShell>
    );
  }

  const maxSpeedInChart = progress?.speedProgression.length
    ? Math.max(...progress.speedProgression.map((p) => p.initialDurationMs), 2500)
    : 2500;

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-12 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-mono text-xs uppercase tracking-widest text-blue-600 dark:text-blue-400">
              Practice Analytics
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
              History & Speed Progression
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Review previous sessions, track topic-wise fluency, and watch your
              word intervals drop over time.
            </p>
          </div>
          <Link href="/practice/setup">
            <Button>New Session</Button>
          </Link>
        </div>

        {loading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Skeleton className="lg:col-span-7 h-64 rounded-2xl" />
              <Skeleton className="lg:col-span-5 h-64 rounded-2xl" />
            </div>
            <Skeleton className="h-80 rounded-2xl" />
          </div>
        ) : (
          <>
            {/* Analytics Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Speed Progression Chart */}
              <Card className="lg:col-span-7 p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                      <TrendingDown className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      Speed Progression History
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Fastest achieved interval (ms) per recent session — shorter
                      bars mean faster response speed.
                    </p>
                  </div>
                </div>

                {progress && progress.speedProgression.length > 0 ? (
                  <div className="h-44 flex items-end gap-2 pt-4">
                    {progress.speedProgression.map((point, idx) => {
                      const heightPct = Math.max(
                        12,
                        Math.round(
                          (point.fastestIntervalMs / maxSpeedInChart) * 100
                        )
                      );
                      return (
                        <div
                          key={point.sessionId}
                          className="group relative flex-1 flex flex-col items-center justify-end h-full"
                        >
                          <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-9 z-10 whitespace-nowrap rounded-md bg-zinc-900 dark:bg-zinc-100 px-2 py-1 font-mono text-[10px] text-white dark:text-zinc-950 shadow-md">
                            {point.fastestIntervalMs} ms · {point.completedRounds} rd
                          </div>
                          <div
                            className="w-full max-w-[32px] rounded-t-md bg-zinc-900 dark:bg-blue-500 group-hover:bg-blue-600 dark:group-hover:bg-blue-400 transition-colors"
                            style={{ height: `${heightPct}%` }}
                          />
                          <span className="mt-2 font-mono text-[10px] text-zinc-400">
                            #{idx + 1}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="h-44 flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-sm text-zinc-500">
                    Complete a few sessions to visualize your speed trend.
                  </div>
                )}
              </Card>

              {/* Topic-wise Progress */}
              <Card className="lg:col-span-5 p-6 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    Topic-Wise Progress
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Completed rounds and best interval across domains.
                  </p>
                </div>

                <div className="space-y-2.5 max-h-[215px] overflow-y-auto pr-1">
                  {(progress?.topicProgress ?? []).map((item) => (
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
            </div>

            {/* Session Log Table / Cards */}
            <Card className="p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Previous Sessions ({pagination.total})
                </h2>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={topicFilter}
                    onChange={(e) => {
                      setTopicFilter(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 text-xs text-zinc-800 dark:text-zinc-200"
                  >
                    <option value="">All Topics</option>
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={difficultyFilter}
                    onChange={(e) => {
                      setDifficultyFilter(e.target.value as Difficulty | "");
                      setPage(1);
                    }}
                    className="h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 text-xs text-zinc-800 dark:text-zinc-200"
                  >
                    <option value="">All Levels</option>
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </div>
              </div>

              {sessions.length === 0 ? (
                <EmptyState
                  icon={<Gauge className="h-5 w-5" />}
                  title="No matching sessions found"
                  description="Start a practice session or adjust your filters to see past records."
                  action={
                    <Link href="/practice/setup">
                      <Button size="sm">Start Practice</Button>
                    </Link>
                  }
                />
              ) : (
                <>
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {sessions.map((session) => (
                      <div
                        key={session.id}
                        className="py-4 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            &ldquo;{session.sentenceText}&rdquo;
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                            <span className="font-medium text-zinc-700 dark:text-zinc-300">
                              {session.topic?.name ?? "Custom"}
                            </span>
                            <DifficultyBadge difficulty={session.difficulty} />
                            <span className="font-mono">
                              {session.completedRounds} rounds
                            </span>
                            <span className="font-mono">
                              Start {session.initialDurationMs}ms → Best{" "}
                              <strong className="text-blue-600 dark:text-blue-400">
                                {formatSpeedMs(session.fastestIntervalMs)}
                              </strong>
                            </span>
                            <span className="font-mono">
                              {formatDurationMs(session.totalDurationMs)}
                            </span>
                            <span>· {formatRelativeDate(session.startedAt)}</span>
                          </div>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleReplay(session)}
                          className="shrink-0 self-start sm:self-center"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Practice Again
                        </Button>
                      </div>
                    ))}
                  </div>

                  {/* Pagination */}
                  {pagination.totalPages > 1 && (
                    <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500">
                      <span>
                        Page {pagination.page} of {pagination.totalPages}
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={page <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          Prev
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={page >= pagination.totalPages}
                          onClick={() => setPage((p) => p + 1)}
                        >
                          Next
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
