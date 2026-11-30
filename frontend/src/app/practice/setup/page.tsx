"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  PenLine,
  Play,
  Plus,
  Shuffle,
  Sliders,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge, DifficultyBadge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/EmptyState";
import { TopicIcon } from "@/components/ui/TopicIcon";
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
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | "ALL">("ALL");
  const [lengthFilter, setLengthFilter] = useState<"all" | "short" | "medium" | "long">("all");

  const [mode, setMode] = useState<"library" | "custom">("library");
  const [customDraft, setCustomDraft] = useState("");
  const [savingCustom, setSavingCustom] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Local editable speed parameters
  const [difficulty, setDifficulty] = useState<Difficulty>(config.difficulty);
  const [initialDurationMs, setInitialDurationMs] = useState<number>(
    config.initialDurationMs
  );
  const [reductionMs, setReductionMs] = useState<number>(config.reductionMs);
  const [minDurationMs, setMinDurationMs] = useState<number>(config.minDurationMs);
  const [maxRounds, setMaxRounds] = useState<number>(config.maxRounds);

  // Sync defaults from signed-in user settings once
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

  // Load topics list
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

  // Load sentences for selected topic + filters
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
  }, [selectedTopicSlug, difficultyFilter, lengthFilter, mode, config.sentenceText, setConfig]);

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
        initialDurationMs: Math.max(200, initialDurationMs),
        reductionMs: Math.max(0, reductionMs),
        minDurationMs: Math.max(150, Math.min(minDurationMs, initialDurationMs)),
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
    setConfig({
      topicId: activeTopic?.id ?? null,
      topicName: activeTopic?.name ?? "Custom",
      topicSlug: activeTopic?.slug ?? null,
      sentenceId: chosen.isCustom ? null : chosen.id,
      userSentenceId: chosen.isCustom ? chosen.id : null,
      sentenceText: chosen.text,
    });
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
    if (!user) {
      setErrorMsg("Sign in to save custom sentences to your library, or start practicing immediately as a guest.");
      return;
    }
    if (!activeTopic) return;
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
      setFeedbackMsg("Saved to your custom library under " + activeTopic.name + ".");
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

    const safeInitial = Math.max(300, Math.min(10000, Number(initialDurationMs) || 2000));
    const safeMin = Math.max(150, Math.min(safeInitial, Number(minDurationMs) || 400));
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
    });

    router.push("/practice/session");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="font-mono text-xs uppercase tracking-widest text-blue-600 dark:text-blue-400">
            Session Setup
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
            Configure your speaking cadence
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Select one sentence to repeat across accelerating rounds.
          </p>
        </div>

        <Button size="lg" onClick={handleStartPractice} className="shrink-0">
          <Play className="h-4 w-4" />
          Start Practice
        </Button>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}
      {feedbackMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          <Check className="h-4 w-4" />
          {feedbackMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Topic & Sentence Picker */}
        <div className="lg:col-span-7 space-y-6">
          {/* Topic Selector */}
          <Card className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
                1. Topic & Sentence
              </h2>
              <div className="flex items-center gap-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 p-1">
                <button
                  type="button"
                  onClick={() => setMode("library")}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    mode === "library"
                      ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs"
                      : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                  }`}
                >
                  Library
                </button>
                <button
                  type="button"
                  onClick={() => setMode("custom")}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    mode === "custom"
                      ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs"
                      : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                  }`}
                >
                  <PenLine className="h-3 w-3" />
                  Custom
                </button>
              </div>
            </div>

            {loadingTopics ? (
              <Skeleton className="h-10 w-full" />
            ) : (
              <div className="flex flex-wrap gap-2">
                {topics.map((t) => {
                  const selected = t.slug === selectedTopicSlug;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTopicSlug(t.slug)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                        selected
                          ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                          : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400"
                      }`}
                    >
                      <TopicIcon name={t.icon} className="h-3.5 w-3.5" />
                      {t.name}
                    </button>
                  );
                })}
              </div>
            )}

            {mode === "custom" ? (
              <div className="space-y-3 pt-2">
                <textarea
                  rows={3}
                  value={customDraft}
                  onChange={(e) => setCustomDraft(e.target.value)}
                  placeholder="Write any English sentence you want to master aloud..."
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 p-3.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-zinc-500">
                    {previewWords.length} words detected
                  </span>
                  {user && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSaveCustomSentence}
                      isLoading={savingCustom}
                      disabled={previewWords.length < 2}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Save to Library
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4 pt-2">
                {/* Filters + Randomize */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(["ALL", "BEGINNER", "INTERMEDIATE", "ADVANCED"] as const).map(
                      (lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setDifficultyFilter(lvl)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                            difficultyFilter === lvl
                              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                          }`}
                        >
                          {lvl === "ALL"
                            ? "All"
                            : lvl.charAt(0) + lvl.slice(1).toLowerCase()}
                        </button>
                      )
                    )}
                    <span className="mx-1 text-zinc-300 dark:text-zinc-700">|</span>
                    {(
                      [
                        { id: "all", label: "Any length" },
                        { id: "short", label: "Short" },
                        { id: "medium", label: "Medium" },
                        { id: "long", label: "Long" },
                      ] as const
                    ).map((len) => (
                      <button
                        key={len.id}
                        type="button"
                        onClick={() => setLengthFilter(len.id)}
                        className={`rounded-md px-2 py-1 text-xs font-medium cursor-pointer transition-colors ${
                          lengthFilter === len.id
                            ? "bg-blue-600 text-white"
                            : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                        }`}
                      >
                        {len.label}
                      </button>
                    ))}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePickRandom}
                    disabled={sentences.length === 0}
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    Random
                  </Button>
                </div>

                {/* Sentences list */}
                {loadingSentences ? (
                  <div className="space-y-2.5">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full rounded-xl" />
                    ))}
                  </div>
                ) : sentences.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 p-6 text-center text-sm text-zinc-500">
                    No sentences match these filters. Try widening the difficulty or length filter.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                    {sentences.map((s) => {
                      const isSelected = config.sentenceText === s.text;
                      return (
                        <div
                          key={s.id}
                          onClick={() => handleSelectSentence(s)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleSelectSentence(s);
                            }
                          }}
                          className={`group rounded-xl border p-3.5 transition-all cursor-pointer ${
                            isSelected
                              ? "border-blue-600 bg-blue-50/50 dark:border-blue-500 dark:bg-blue-950/30"
                              : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 hover:border-zinc-400 dark:hover:border-zinc-600"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-sm font-medium leading-relaxed text-zinc-900 dark:text-zinc-100">
                              &ldquo;{s.text}&rdquo;
                            </p>
                            {s.isCustom && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleDeleteCustom(s.id);
                                }}
                                className="rounded p-1 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                                title="Delete custom sentence"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <DifficultyBadge difficulty={s.difficulty} />
                            <span className="font-mono text-[11px] text-zinc-500">
                              {s.wordCount} words
                            </span>
                            {s.isCustom && (
                              <Badge variant="accent">Custom</Badge>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Word Split Preview */}
          <Card className="p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Word-by-Word Breakdown Preview
              </h3>
              <span className="font-mono text-xs text-zinc-500">
                {previewWords.length} words / round
              </span>
            </div>
            {previewWords.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {previewWords.map((word, idx) => (
                  <span
                    key={`${word}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1 text-sm text-zinc-800 dark:text-zinc-200"
                  >
                    <span className="font-mono text-[10px] text-zinc-400">
                      {idx + 1}
                    </span>
                    {word}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-zinc-500">
                Enter or select a sentence above to preview each spoken word.
              </p>
            )}
          </Card>
        </div>

        {/* Right: Speed Engine Settings */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                <Sliders className="h-4 w-4" />
                2. Progressive Speed Profile
              </h2>
            </div>

            {/* Predefined Profiles */}
            <div className="grid grid-cols-3 gap-2">
              {(["BEGINNER", "INTERMEDIATE", "ADVANCED"] as Difficulty[]).map(
                (lvl) => {
                  const prof = SPEED_PROFILES[lvl];
                  const active = difficulty === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => handleSelectProfile(lvl)}
                      className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        active
                          ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                          : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-zinc-400"
                      }`}
                    >
                      <p className="text-xs font-semibold">{prof.name}</p>
                      <p
                        className={`mt-1 font-mono text-[11px] ${
                          active
                            ? "text-zinc-300 dark:text-zinc-700"
                            : "text-zinc-500"
                        }`}
                      >
                        {prof.initialDurationMs}ms
                      </p>
                      <p
                        className={`font-mono text-[10px] ${
                          active
                            ? "text-zinc-400 dark:text-zinc-600"
                            : "text-zinc-400"
                        }`}
                      >
                        -{prof.reductionMs}ms / rd
                      </p>
                    </button>
                  );
                }
              )}
            </div>

            {/* Custom Fine-tuning Inputs */}
            <div className="grid grid-cols-2 gap-3.5">
              <Input
                label="Initial duration (ms)"
                type="number"
                min={300}
                max={10000}
                step={50}
                value={initialDurationMs}
                onChange={(e) => setInitialDurationMs(Number(e.target.value))}
              />
              <Input
                label="Reduction / round (ms)"
                type="number"
                min={0}
                max={1000}
                step={10}
                value={reductionMs}
                onChange={(e) => setReductionMs(Number(e.target.value))}
              />
              <Input
                label="Minimum duration (ms)"
                type="number"
                min={150}
                max={5000}
                step={50}
                value={minDurationMs}
                onChange={(e) => setMinDurationMs(Number(e.target.value))}
              />
              <Input
                label="Maximum rounds"
                type="number"
                min={1}
                max={100}
                step={1}
                value={maxRounds}
                onChange={(e) => setMaxRounds(Number(e.target.value))}
              />
            </div>

            {/* Live Round Cadence Preview */}
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/70 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  Planned Progression
                </span>
                <span className="font-mono text-zinc-500">
                  {schedulePreview.length} rounds
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                {schedulePreview.slice(0, 5).map((item) => (
                  <span
                    key={item.round}
                    className="rounded-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-2 py-0.5 text-zinc-700 dark:text-zinc-300"
                  >
                    R{item.round}: {item.durationMs}ms
                  </span>
                ))}
                {schedulePreview.length > 6 && (
                  <span className="text-zinc-400 px-1">…</span>
                )}
                {schedulePreview.length > 5 && (
                  <span className="rounded-md bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 px-2 py-0.5 text-blue-700 dark:text-blue-300">
                    R{schedulePreview[schedulePreview.length - 1].round}:{" "}
                    {schedulePreview[schedulePreview.length - 1].durationMs}ms
                  </span>
                )}
              </div>
            </div>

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
                Esc
              </kbd>{" "}
              Exit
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
