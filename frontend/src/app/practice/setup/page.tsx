"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Mic, MicOff, Play, Sliders } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { SentencePicker } from "@/components/practice/SentencePicker";
import { WordTokensPreview } from "@/components/practice/WordTokensPreview";
import { SpeedProfileSelector } from "@/components/practice/SpeedProfileSelector";
import { SpeedParametersForm } from "@/components/practice/SpeedParametersForm";
import { RoundSchedulePreview } from "@/components/practice/RoundSchedulePreview";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/EmptyState";
import { sentencesApi, topicsApi } from "@/lib/api/services";
import { useAuthStore } from "@/store/authStore";
import { usePracticeStore } from "@/store/practiceStore";
import {
  SPEED_PROFILES,
  buildRoundSchedulePreview,
  tokenizeSentence,
} from "@/lib/speed-engine";
import { ApiError } from "@/lib/api/client";
import type { Difficulty, Sentence, Topic } from "@/types";

function PracticeSetupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const topicParam = searchParams.get("topic");

  const user = useAuthStore((s) => s.user);
  const { config, setConfig } = usePracticeStore();

  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopicSlug, setSelectedTopicSlug] = useState<string>(
    topicParam || config.topicSlug || "daily-life"
  );
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(true);
  const [loadingSentences, setLoadingSentences] = useState(true);
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | "ALL">(
    "ALL"
  );
  const [lengthFilter, setLengthFilter] = useState<
    "all" | "short" | "medium" | "long"
  >("all");

  const [mode, setMode] = useState<"library" | "custom">("library");
  const [customDraft, setCustomDraft] = useState("");
  const [savingCustom, setSavingCustom] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [difficulty, setDifficulty] = useState<Difficulty>(config.difficulty);
  const [initialDurationMs, setInitialDurationMs] = useState<number>(
    config.initialDurationMs
  );
  const [reductionMs, setReductionMs] = useState<number>(config.reductionMs);
  const [minDurationMs, setMinDurationMs] = useState<number>(
    config.minDurationMs
  );
  const [maxRounds, setMaxRounds] = useState<number>(config.maxRounds);
  const [micEnabled, setMicEnabled] = useState<boolean>(
    config.micEnabled ?? true
  );

  useEffect(() => {
    const s = user?.settings;
    if (s) {
      setDifficulty(s.defaultDifficulty);
      setInitialDurationMs(s.preferredInitialDurationMs);
      setReductionMs(s.speedReductionMs);
      setMinDurationMs(s.minDurationMs);
      setMaxRounds(s.maxRounds);
    }
  }, [user?.settings]);

  useEffect(() => {
    setLoadingTopics(true);
    topicsApi
      .list()
      .then((data) => {
        setTopics(data);
        if (topicParam && data.some((t) => t.slug === topicParam)) {
          setSelectedTopicSlug(topicParam);
        } else if (!selectedTopicSlug && data.length > 0) {
          setSelectedTopicSlug(data[0].slug);
        }
      })
      .catch(() => {
        setErrorMsg("Unable to load topics from the backend API.");
      })
      .finally(() => setLoadingTopics(false));
  }, [topicParam, selectedTopicSlug]);

  const activeTopic = useMemo(
    () => topics.find((t) => t.slug === selectedTopicSlug) ?? null,
    [topics, selectedTopicSlug]
  );

  const fetchTopicSentences = useCallback(async () => {
    if (!selectedTopicSlug) return;
    setLoadingSentences(true);
    setErrorMsg(null);
    try {
      const res = await topicsApi.getSentences(selectedTopicSlug, {
        difficulty: difficultyFilter === "ALL" ? undefined : difficultyFilter,
        length: lengthFilter === "all" ? undefined : lengthFilter,
      });
      setSentences(res.sentences);

      if (mode === "library" && res.sentences.length > 0) {
        const stillExists = res.sentences.some(
          (s) => s.text === config.sentenceText
        );
        if (!stillExists) {
          const first = res.sentences[0];
          setConfig({
            topicId: res.topic.id,
            topicName: res.topic.name,
            topicSlug: res.topic.slug,
            sentenceId: first.isCustom ? null : first.id,
            userSentenceId: first.isCustom ? first.id : null,
            sentenceText: first.text,
          });
        }
      }
    } catch {
      setErrorMsg("Unable to load sentences for this topic.");
    } finally {
      setLoadingSentences(false);
    }
  }, [
    selectedTopicSlug,
    difficultyFilter,
    lengthFilter,
    mode,
    config.sentenceText,
    setConfig,
  ]);

  useEffect(() => {
    void fetchTopicSentences();
  }, [fetchTopicSentences]);

  const activeSentenceText =
    mode === "custom" ? customDraft.trim() : config.sentenceText;
  const previewWords = useMemo(
    () => tokenizeSentence(activeSentenceText),
    [activeSentenceText]
  );

  const schedulePreview = useMemo(
    () =>
      buildRoundSchedulePreview({
        initialDurationMs: Math.max(1, initialDurationMs),
        reductionMs: Math.max(0, reductionMs),
        minDurationMs: Math.max(1, Math.min(minDurationMs, initialDurationMs)),
        maxRounds: Math.max(1, maxRounds),
      }),
    [initialDurationMs, reductionMs, minDurationMs, maxRounds]
  );

  const handleSelectProfile = (level: Difficulty) => {
    const profile = SPEED_PROFILES[level];
    setDifficulty(level);
    setInitialDurationMs(profile.initialDurationMs);
    setReductionMs(profile.reductionMs);
    setMinDurationMs(profile.minDurationMs);
    setMaxRounds(profile.maxRounds);
  };

  const handlePickRandom = () => {
    if (sentences.length === 0) return;
    setMode("library");
    const candidates =
      sentences.length > 1
        ? sentences.filter((s) => s.text !== config.sentenceText)
        : sentences;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    handleSelectSentence(chosen);
  };

  const handleSelectSentence = (s: Sentence) => {
    setMode("library");
    setConfig({
      topicId: activeTopic?.id ?? s.topicId,
      topicName: activeTopic?.name ?? "Practice",
      topicSlug: activeTopic?.slug ?? null,
      sentenceId: s.isCustom ? null : s.id,
      userSentenceId: s.isCustom ? s.id : null,
      sentenceText: s.text,
    });
  };

  const handleSaveCustomSentence = async () => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    if (!user || !activeTopic) return;
    if (previewWords.length < 2) {
      setErrorMsg("Please enter a sentence with at least 2 words.");
      return;
    }
    setSavingCustom(true);
    try {
      const created = await sentencesApi.create({
        topicId: activeTopic.id,
        text: customDraft.trim(),
        difficulty,
      });
      setFeedbackMsg(
        `Saved to your custom library under ${activeTopic.name}.`
      );
      setMode("library");
      setCustomDraft("");
      await fetchTopicSentences();
      setConfig({
        topicId: activeTopic.id,
        topicName: activeTopic.name,
        topicSlug: activeTopic.slug,
        sentenceId: null,
        userSentenceId: created.id,
        sentenceText: created.text,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : "Failed to save custom sentence."
      );
    } finally {
      setSavingCustom(false);
    }
  };

  const handleDeleteCustom = async (id: string) => {
    try {
      await sentencesApi.remove(id);
      await fetchTopicSentences();
    } catch {
      setErrorMsg("Failed to delete custom sentence.");
    }
  };

  const handleStartPractice = () => {
    setErrorMsg(null);
    if (previewWords.length < 2) {
      setErrorMsg("Please choose or enter a sentence with at least 2 words.");
      return;
    }

    const safeInitial = Math.max(
      1,
      Math.min(10000, Number(initialDurationMs) || 2000)
    );
    const safeMin = Math.max(
      200,
      Math.min(safeInitial, Number(minDurationMs) || 200)
    );
    const safeReduction = Math.max(0, Math.min(1000, Number(reductionMs) || 0));
    const safeRounds = Math.max(1, Math.min(100, Number(maxRounds) || 20));

    setConfig({
      topicId: activeTopic?.id ?? config.topicId,
      topicName: activeTopic?.name ?? config.topicName,
      topicSlug: activeTopic?.slug ?? config.topicSlug,
      ...(mode === "custom"
        ? {
            sentenceId: null,
            userSentenceId: null,
            sentenceText: customDraft.trim(),
          }
        : {}),
      difficulty,
      initialDurationMs: safeInitial,
      reductionMs: safeReduction,
      minDurationMs: safeMin,
      maxRounds: safeRounds,
      micEnabled,
    });

    router.push("/practice/session");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      <PageHeader
        eyebrow="Session Setup"
        title="Configure your speaking cadence"
        description="Select one sentence to repeat across accelerating rounds."
        action={
          <Button size="lg" onClick={handleStartPractice}>
            <Play className="h-4 w-4" />
            Start Practice
          </Button>
        }
      />

      {errorMsg && <Alert variant="error">{errorMsg}</Alert>}
      {feedbackMsg && <Alert variant="success">{feedbackMsg}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <SentencePicker
            topics={topics}
            selectedTopicSlug={selectedTopicSlug}
            onSelectTopic={setSelectedTopicSlug}
            loadingTopics={loadingTopics}
            mode={mode}
            onModeChange={setMode}
            sentences={sentences}
            loadingSentences={loadingSentences}
            selectedSentenceText={config.sentenceText}
            onSelectSentence={handleSelectSentence}
            onDeleteCustomSentence={(id) => void handleDeleteCustom(id)}
            onPickRandom={handlePickRandom}
            difficultyFilter={difficultyFilter}
            onDifficultyFilterChange={setDifficultyFilter}
            lengthFilter={lengthFilter}
            onLengthFilterChange={setLengthFilter}
            customDraft={customDraft}
            onCustomDraftChange={setCustomDraft}
            previewWordCount={previewWords.length}
            canSaveCustom={Boolean(user)}
            savingCustom={savingCustom}
            onSaveCustom={() => void handleSaveCustomSentence()}
          />

          <WordTokensPreview words={previewWords} />
        </div>

        <div className="lg:col-span-5">
          <Card className="p-5 sm:p-6 space-y-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
              <Sliders className="h-4 w-4" />
              2. Progressive Speed Profile
            </h2>

            <SpeedProfileSelector
              value={difficulty}
              onSelect={handleSelectProfile}
            />

            <SpeedParametersForm
              values={{
                initialDurationMs,
                reductionMs,
                minDurationMs,
                maxRounds,
              }}
              onChange={(patch) => {
                if (patch.initialDurationMs !== undefined)
                  setInitialDurationMs(patch.initialDurationMs);
                if (patch.reductionMs !== undefined)
                  setReductionMs(patch.reductionMs);
                if (patch.minDurationMs !== undefined)
                  setMinDurationMs(patch.minDurationMs);
                if (patch.maxRounds !== undefined) setMaxRounds(patch.maxRounds);
              }}
            />

            <RoundSchedulePreview schedule={schedulePreview} />

            {/* Live Mic & Local Audio Replay Toggle */}
            <button
              type="button"
              onClick={() => setMicEnabled((prev) => !prev)}
              className={`w-full flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                micEnabled
                  ? "border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/50 dark:bg-emerald-950/20"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    micEnabled
                      ? "bg-emerald-600 text-white"
                      : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500"
                  }`}
                >
                  {micEnabled ? (
                    <Mic className="h-4 w-4" />
                  ) : (
                    <MicOff className="h-4 w-4" />
                  )}
                </span>
                <div>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Live Mic Pulse &amp; Audio Replay
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    Hear your Round 1 vs. fastest round side-by-side. Stays 100%
                    local in your browser.
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                  micEnabled
                    ? "bg-emerald-600 text-white"
                    : "bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {micEnabled ? "On" : "Off"}
              </span>
            </button>

            <Button
              size="lg"
              className="w-full"
              onClick={handleStartPractice}
              disabled={previewWords.length < 2}
            >
              <Play className="h-4 w-4" />
              Enter Full-Screen Practice
            </Button>

            <p className="text-center text-xs text-zinc-500">
              Shortcuts inside session:{" "}
              <kbd className="rounded border border-zinc-300 dark:border-zinc-700 px-1.5 py-0.5 font-mono text-[10px]">
                Space
              </kbd>{" "}
              Pause ·{" "}
              <kbd className="rounded border border-zinc-300 dark:border-zinc-700 px-1.5 py-0.5 font-mono text-[10px]">
                R
              </kbd>{" "}
              Restart ·{" "}
              <kbd className="rounded border border-zinc-300 dark:border-zinc-700 px-1.5 py-0.5 font-mono text-[10px]">
                M
              </kbd>{" "}
              Mic ·{" "}
              <kbd className="rounded border border-zinc-300 dark:border-zinc-700 px-1.5 py-0.5 font-mono text-[10px]">
                Esc
              </kbd>{" "}
              Stop
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function PracticeSetupPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 space-y-6">
            <Skeleton className="h-10 w-64" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Skeleton className="lg:col-span-7 h-96 rounded-2xl" />
              <Skeleton className="lg:col-span-5 h-96 rounded-2xl" />
            </div>
          </div>
        }
      >
        <PracticeSetupContent />
      </Suspense>
    </AppShell>
  );
}
