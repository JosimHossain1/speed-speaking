"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Gauge,
  History as HistoryIcon,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthRequiredState } from "@/components/auth/AuthRequiredState";
import { SpeedProgressionChart } from "@/components/analytics/SpeedProgressionChart";
import { TopicProgressList } from "@/components/analytics/TopicProgressList";
import { SessionHistoryItem } from "@/components/practice/SessionHistoryItem";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";
import { statisticsApi, topicsApi } from "@/lib/api/services";
import { useAuthStore } from "@/store/authStore";
import { usePracticeStore } from "@/store/practiceStore";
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
      // Handled gracefully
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
      <AuthRequiredState
        icon={<HistoryIcon className="h-5 w-5" />}
        title="Sign in to view your practice history"
        description="Every progressive session you complete while signed in is logged here with speed trends and topic-wise progress."
      />
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-12 space-y-8">
        <PageHeader
          eyebrow="Practice Analytics"
          title="History & Speed Progression"
          description="Review previous sessions, track topic-wise fluency, and watch your word intervals drop over time."
          action={
            <Link href="/practice/setup">
              <Button>New Session</Button>
            </Link>
          }
        />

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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7">
                <SpeedProgressionChart
                  points={progress?.speedProgression ?? []}
                />
              </div>
              <div className="lg:col-span-5">
                <TopicProgressList items={progress?.topicProgress ?? []} />
              </div>
            </div>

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
                      <SessionHistoryItem
                        key={session.id}
                        session={session}
                        onReplay={handleReplay}
                        detailed
                      />
                    ))}
                  </div>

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
