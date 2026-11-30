"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Gauge,
  History,
  Layers,
  MessageSquareText,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { RoundProgressionBars } from "@/components/practice/RoundProgressionBars";
import { AudioComparisonCard } from "@/components/practice/AudioComparisonCard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge, DifficultyBadge } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/StatCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { usePracticeStore } from "@/store/practiceStore";
import { useAudioClipStore } from "@/store/audioClipStore";
import { useAuthStore } from "@/store/authStore";
import { formatDurationMs, formatSpeedMs } from "@/lib/utils/cn";

export default function SessionResultsPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const {
    lastResult,
    playlist,
    playlistIndex,
    playlistTitle,
    advancePlaylist,
    clearPlaylist,
  } = usePracticeStore();
  const audioMetrics = useAudioClipStore((s) => s.metrics);

  const hasNextInPlaylist =
    playlist.length > 0 && playlistIndex + 1 < playlist.length;

  if (!lastResult) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl px-4 py-20">
          <EmptyState
            icon={<Gauge className="h-5 w-5" />}
            title="No completed session yet"
            description="Complete a progressive speed speaking session to see your rounds, fastest word interval, and cadence breakdown."
            action={
              <Link href="/practice/setup">
                <Button>
                  Start a Session
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            }
          />
        </div>
      </AppShell>
    );
  }

  const performanceSummary =
    lastResult.status === "COMPLETED" && lastResult.completedRounds > 0
      ? `You completed all ${lastResult.completedRounds} progressive rounds and accelerated your speaking cadence from ${lastResult.initialDurationMs} ms down to ${lastResult.fastestIntervalMs ?? lastResult.initialDurationMs} ms per word.`
      : lastResult.completedRounds > 0
        ? `Strong effort — you completed ${lastResult.completedRounds} full ${lastResult.completedRounds === 1 ? "round" : "rounds"} and reached ${lastResult.fastestIntervalMs} ms per word before ending the session.`
        : `You warmed up on ${lastResult.totalWordsDisplayed} words. Try completing a full round to record your first speed benchmark.`;

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={
                  lastResult.status === "COMPLETED" ? "beginner" : "default"
                }
              >
                <CheckCircle2 className="h-3 w-3" />
                {lastResult.status === "COMPLETED"
                  ? "Session Completed"
                  : "Session Ended"}
              </Badge>
              <DifficultyBadge difficulty={lastResult.difficulty} />
              <span className="text-xs font-medium text-zinc-500">
                {lastResult.topicName}
              </span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
              Session Performance Summary
            </h1>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-2xl">
              {performanceSummary}
            </p>
          </div>

          {lastResult.savedToAccount ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 shrink-0">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Saved to history
            </span>
          ) : null}
        </div>

        <Card className="p-6 bg-white dark:bg-zinc-900/90">
          <p className="font-mono text-[11px] uppercase tracking-widest text-zinc-400 mb-2">
            Practiced Sentence
          </p>
          <p className="font-serif text-xl sm:text-2xl text-zinc-900 dark:text-zinc-100 leading-snug">
            &ldquo;{lastResult.sentence}&rdquo;
          </p>
          <p className="mt-2 font-mono text-xs text-zinc-500">
            {lastResult.words.length} words · Start {lastResult.initialDurationMs}
            ms · -{lastResult.reductionMs}ms/round · Min{" "}
            {lastResult.minDurationMs}ms
          </p>
        </Card>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard
            label="Completed Rounds"
            value={lastResult.completedRounds}
            icon={<Layers className="h-3.5 w-3.5" />}
          />
          <StatCard
            label="Fastest Interval"
            value={formatSpeedMs(lastResult.fastestIntervalMs)}
            icon={<Gauge className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />}
            accent
          />
          <StatCard
            label="Highest Round"
            value={
              lastResult.highestCompletedRound > 0
                ? `#${lastResult.highestCompletedRound}`
                : "—"
            }
            icon={<Award className="h-3.5 w-3.5" />}
          />
          <StatCard
            label="Words Displayed"
            value={lastResult.totalWordsDisplayed}
            icon={<MessageSquareText className="h-3.5 w-3.5" />}
          />
          <StatCard
            label="Active Duration"
            value={formatDurationMs(lastResult.totalDurationMs)}
            icon={<Clock className="h-3.5 w-3.5" />}
            className="col-span-2 lg:col-span-1"
          />
        </div>

        <AudioComparisonCard metrics={audioMetrics} />

        <RoundProgressionBars
          rounds={lastResult.rounds}
          initialDurationMs={lastResult.initialDurationMs}
          fastestIntervalMs={lastResult.fastestIntervalMs}
        />

        {!user && (
          <Card className="p-5 sm:p-6 border-blue-200 dark:border-blue-900/70 bg-blue-50/50 dark:bg-blue-950/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Save your speaking progress automatically
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Create a free account to keep your history, track fastest
                  intervals per topic, and store custom sentences.
                </p>
              </div>
            </div>
            <Link href="/auth/signup" className="shrink-0">
              <Button size="sm">Create Free Account</Button>
            </Link>
          </Card>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {hasNextInPlaylist && (
            <Button
              size="lg"
              onClick={() => {
                if (advancePlaylist()) {
                  router.push("/practice/session");
                }
              }}
            >
              Next in {playlistTitle ?? "Playlist"} ({playlistIndex + 2}/
              {playlist.length})
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
          <Button
            size="lg"
            variant={hasNextInPlaylist ? "outline" : "primary"}
            onClick={() => router.push("/practice/session")}
          >
            <RotateCcw className="h-4 w-4" />
            Practice Again
          </Button>
          <Link href="/practice/setup" onClick={() => clearPlaylist()}>
            <Button size="lg" variant="outline">
              Choose Another Sentence
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          {user && (
            <Link href="/history">
              <Button size="lg" variant="ghost">
                <History className="h-4 w-4" />
                View History
              </Button>
            </Link>
          )}
        </div>
      </div>
    </AppShell>
  );
}
