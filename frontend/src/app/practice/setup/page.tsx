"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Drum,
  Eye,
  EyeOff,
  Headphones,
  Mic,
  Play,
  Plus,
  Shuffle,
  SlidersHorizontal,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { SpeedParametersForm } from "@/components/practice/SpeedParametersForm";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge, DifficultyBadge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/EmptyState";
import { sentencesApi, topicsApi } from "@/lib/api/services";
import { useAuthStore } from "@/store/authStore";
import { usePracticeStore } from "@/store/practiceStore";
import {
  SPEED_PROFILES,
  chunkSentence,
  splitParagraphIntoSentences,
  type ChunkSize,
} from "@/lib/speed-engine";
import {
  isSpeechSupported,
  speakText,
  speakWord,
  stopSpeaking,
} from "@/lib/audio";
import { ApiError } from "@/lib/api/client";
import type { Difficulty, Sentence, Topic } from "@/types";

type ContentMode = "library" | "custom" | "script";

function ModePill({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
        active
          ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
          : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function PracticeSetupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const topicParam = searchParams.get("topic");

  const user = useAuthStore((s) => s.user);
  const { config, setConfig, startPlaylist, clearPlaylist } = usePracticeStore();

  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopicSlug, setSelectedTopicSlug] = useState<string>(
    topicParam || config.topicSlug || "daily-life"
  );
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [loadingSentences, setLoadingSentences] = useState(true);
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | "ALL">(
    "ALL"
  );
  const [showAllSentences, setShowAllSentences] = useState(false);

  const [mode, setMode] = useState<ContentMode>("library");
  const [customDraft, setCustomDraft] = useState("");
  const [scriptDraft, setScriptDraft] = useState("");
  const [savingCustom, setSavingCustom] = useState(false);
  const [speakingFull, setSpeakingFull] = useState(false);
  const [showAdvancedSpeed, setShowAdvancedSpeed] = useState(false);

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

  const [chunkSize, setChunkSize] = useState<ChunkSize>(config.chunkSize ?? 1);
  const [ghostPreviewEnabled, setGhostPreviewEnabled] = useState<boolean>(
    config.ghostPreviewEnabled ?? true
  );
  const [blindFadeOutEnabled, setBlindFadeOutEnabled] = useState<boolean>(
    config.blindFadeOutEnabled ?? false
  );
  const [metronomeEnabled, setMetronomeEnabled] = useState<boolean>(
    config.metronomeEnabled ?? false
  );
  const [shadowingRoundOne, setShadowingRoundOne] = useState<boolean>(
    config.shadowingRoundOne ?? false
  );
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
      .catch(() => setErrorMsg("Unable to load topics."));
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
      setErrorMsg("Unable to load sentences.");
    } finally {
      setLoadingSentences(false);
    }
  }, [selectedTopicSlug, difficultyFilter, mode, config.sentenceText, setConfig]);

  useEffect(() => {
    void fetchTopicSentences();
  }, [fetchTopicSentences]);

  useEffect(() => () => stopSpeaking(), []);

  const parsedScriptSentences = useMemo(
    () => splitParagraphIntoSentences(scriptDraft),
    [scriptDraft]
  );

  const activeSentenceText =
    mode === "script"
      ? parsedScriptSentences[0] ?? ""
      : mode === "custom"
        ? customDraft.trim()
        : config.sentenceText;

  const previewBeats = useMemo(
    () => chunkSentence(activeSentenceText, chunkSize),
    [activeSentenceText, chunkSize]
  );

  const speechAvailable = isSpeechSupported();

  const handleSelectProfile = (level: Difficulty) => {
    const profile = SPEED_PROFILES[level];
    setDifficulty(level);
    setInitialDurationMs(profile.initialDurationMs);
    setReductionMs(profile.reductionMs);
    setMinDurationMs(profile.minDurationMs);
    setMaxRounds(profile.maxRounds);
  };

  const handleSelectSentence = (s: Sentence) => {
    setMode("library");
    setShowAllSentences(false);
    setConfig({
      topicId: activeTopic?.id ?? s.topicId,
      topicName: activeTopic?.name ?? "Practice",
      topicSlug: activeTopic?.slug ?? null,
      sentenceId: s.isCustom ? null : s.id,
      userSentenceId: s.isCustom ? s.id : null,
      sentenceText: s.text,
    });
  };

  const handlePickRandom = () => {
    if (sentences.length === 0) return;
    setMode("library");
    const candidates =
      sentences.length > 1
        ? sentences.filter((s) => s.text !== config.sentenceText)
        : sentences;
    handleSelectSentence(
      candidates[Math.floor(Math.random() * candidates.length)]
    );
  };

  const handleListen = () => {
    if (!activeSentenceText) return;
    if (speakingFull) {
      stopSpeaking();
      setSpeakingFull(false);
      return;
    }
    speakText(activeSentenceText, {
      onStart: () => setSpeakingFull(true),
      onEnd: () => setSpeakingFull(false),
    });
  };

  const handleSaveCustom = async () => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    if (!user || !activeTopic) return;
    if (customDraft.trim().split(/\s+/).filter(Boolean).length < 2) {
      setErrorMsg("Enter at least 2 words.");
      return;
    }
    setSavingCustom(true);
    try {
      const created = await sentencesApi.create({
        topicId: activeTopic.id,
        text: customDraft.trim(),
        difficulty,
      });
      setFeedbackMsg("Saved to library.");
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
      setErrorMsg(err instanceof ApiError ? err.message : "Could not save.");
    } finally {
      setSavingCustom(false);
    }
  };

  const handleDeleteCustom = async (id: string) => {
    try {
      await sentencesApi.remove(id);
      await fetchTopicSentences();
    } catch {
      setErrorMsg("Could not delete sentence.");
    }
  };

  const handleStartPractice = () => {
    stopSpeaking();
    setErrorMsg(null);

    const safeInitial = Math.max(
      200,
      Math.min(10000, Number(initialDurationMs) || 2000)
    );
    const safeMin = Math.max(
      200,
      Math.min(safeInitial, Number(minDurationMs) || 200)
    );
    const safeReduction = Math.max(0, Math.min(2000, Number(reductionMs) || 0));
    const safeRounds = Math.max(1, Math.min(100, Number(maxRounds) || 20));

    const sharedModes = {
      difficulty,
      initialDurationMs: safeInitial,
      reductionMs: safeReduction,
      minDurationMs: safeMin,
      maxRounds: safeRounds,
      chunkSize,
      ghostPreviewEnabled,
      blindFadeOutEnabled,
      metronomeEnabled,
      shadowingRoundOne,
      micEnabled,
    };

    if (mode === "script") {
      if (parsedScriptSentences.length === 0) {
        setErrorMsg("Paste at least one sentence.");
        return;
      }
      setConfig(sharedModes);
      startPlaylist(
        "Script",
        parsedScriptSentences.map((sentenceText) => ({
          topicId: null,
          topicName: "Script",
          topicSlug: null,
          sentenceId: null,
          userSentenceId: null,
          sentenceText,
          difficulty,
        }))
      );
      router.push("/practice/session");
      return;
    }

    if (activeSentenceText.trim().split(/\s+/).filter(Boolean).length < 2) {
      setErrorMsg("Choose or enter at least 2 words.");
      return;
    }

    clearPlaylist();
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
      ...sharedModes,
    });

    router.push("/practice/session");
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      {/* Clean Header */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
          Practice
        </h1>
        <div className="flex items-center gap-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 p-1">
          {(
            [
              { id: "library", label: "Library" },
              { id: "custom", label: "Custom" },
              { id: "script", label: "Script" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                mode === tab.id
                  ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && <Alert variant="error">{errorMsg}</Alert>}
      {feedbackMsg && <Alert variant="success">{feedbackMsg}</Alert>}

      {/* Step 1: Sentence Card */}
      <Card className="p-6 sm:p-7 space-y-5">
        {mode === "library" && (
          <>
            {/* Compact selectors row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Topic"
                value={selectedTopicSlug}
                onChange={(e) => setSelectedTopicSlug(e.target.value)}
                className="h-9 flex-1 min-w-[170px] rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 text-sm font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {topics.map((t) => (
                  <option key={t.id} value={t.slug}>
                    {t.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Difficulty"
                value={difficultyFilter}
                onChange={(e) =>
                  setDifficultyFilter(e.target.value as Difficulty | "ALL")
                }
                className="h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                <option value="ALL">All Levels</option>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>

              <Button
                variant="outline"
                size="sm"
                className="h-9"
                onClick={handlePickRandom}
                disabled={sentences.length === 0}
              >
                <Shuffle className="h-3.5 w-3.5" />
                Shuffle
              </Button>
            </div>

            {/* Selected Sentence Hero Display */}
            {loadingSentences ? (
              <Skeleton className="h-24 w-full rounded-xl" />
            ) : (
              <div className="rounded-xl bg-zinc-50/80 dark:bg-zinc-950/70 border border-zinc-200/70 dark:border-zinc-800/80 p-5 space-y-4">
                <p className="font-serif text-xl sm:text-2xl leading-snug text-zinc-900 dark:text-zinc-100">
                  &ldquo;{activeSentenceText}&rdquo;
                </p>

                {/* Clickable word pronunciation chips + Listen button */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {previewBeats.map((beat, idx) => (
                      <button
                        key={`${beat}-${idx}`}
                        type="button"
                        onClick={() => speakWord(beat)}
                        title="Click to hear"
                        className="rounded-md border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 py-0.5 text-xs text-zinc-700 dark:text-zinc-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                      >
                        {beat}
                      </button>
                    ))}
                  </div>

                  {speechAvailable && activeSentenceText && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={handleListen}
                      className="shrink-0"
                    >
                      {speakingFull ? (
                        <>
                          <Square className="h-3 w-3 fill-current" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" />
                          Listen
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Collapsible sentence picker */}
            <div>
              <button
                type="button"
                onClick={() => setShowAllSentences((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                {showAllSentences ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
                {showAllSentences
                  ? "Hide sentences"
                  : `Browse ${sentences.length} sentences`}
              </button>

              {showAllSentences && (
                <div className="mt-3 space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {sentences.map((s) => {
                    const selected = config.sentenceText === s.text;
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
                        className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition-colors cursor-pointer ${
                          selected
                            ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/30 text-zinc-900 dark:text-zinc-50"
                            : "border-zinc-200/80 dark:border-zinc-800 hover:border-zinc-400 text-zinc-700 dark:text-zinc-300"
                        }`}
                      >
                        <span className="truncate">{s.text}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <DifficultyBadge difficulty={s.difficulty} />
                          {s.isCustom && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleDeleteCustom(s.id);
                              }}
                              className="text-zinc-400 hover:text-red-500 cursor-pointer"
                              aria-label="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {mode === "custom" && (
          <div className="space-y-3">
            <textarea
              rows={3}
              value={customDraft}
              onChange={(e) => setCustomDraft(e.target.value)}
              placeholder="Type any English sentence to practice…"
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 text-base text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-zinc-500">
                {previewBeats.length} beats
              </span>
              {user && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleSaveCustom()}
                  isLoading={savingCustom}
                  disabled={previewBeats.length < 1}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Save
                </Button>
              )}
            </div>
          </div>
        )}

        {mode === "script" && (
          <div className="space-y-3">
            <textarea
              rows={4}
              value={scriptDraft}
              onChange={(e) => setScriptDraft(e.target.value)}
              placeholder="Paste an interview answer or paragraph. Each sentence will be drilled in order…"
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            {parsedScriptSentences.length > 0 && (
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>Sequential script drill ready</span>
                <Badge variant="accent">
                  {parsedScriptSentences.length} sentences
                </Badge>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Step 2: Speed & Modes Card (Clean & Compact) */}
      <Card className="p-6 sm:p-7 space-y-5">
        {/* Speed Preset Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-3 gap-2 flex-1">
            {(["BEGINNER", "INTERMEDIATE", "ADVANCED"] as Difficulty[]).map(
              (lvl) => {
                const prof = SPEED_PROFILES[lvl];
                const active = difficulty === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => handleSelectProfile(lvl)}
                    className={`rounded-xl border px-3 py-2.5 text-center transition-colors cursor-pointer ${
                      active
                        ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                        : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400"
                    }`}
                  >
                    <p className="text-xs font-semibold">{prof.name}</p>
                    <p
                      className={`font-mono text-[11px] mt-0.5 ${
                        active ? "opacity-75" : "text-zinc-400"
                      }`}
                    >
                      {prof.initialDurationMs}→{prof.minDurationMs}ms
                    </p>
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* Compact 1-Line Fluency Mode Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {/* Chunk size pill switcher */}
          <div className="inline-flex items-center rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-0.5">
            {([1, 2, 3] as ChunkSize[]).map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setChunkSize(size)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  chunkSize === size
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                {size}w
              </button>
            ))}
          </div>

          <ModePill
            active={ghostPreviewEnabled}
            icon={<Eye className="h-3.5 w-3.5" />}
            label="Ghost Next"
            onClick={() => setGhostPreviewEnabled((v) => !v)}
          />
          <ModePill
            active={blindFadeOutEnabled}
            icon={<EyeOff className="h-3.5 w-3.5" />}
            label="Blind Recall"
            onClick={() => setBlindFadeOutEnabled((v) => !v)}
          />
          <ModePill
            active={metronomeEnabled}
            icon={<Drum className="h-3.5 w-3.5" />}
            label="Beat"
            onClick={() => setMetronomeEnabled((v) => !v)}
          />
          <ModePill
            active={shadowingRoundOne}
            icon={<Headphones className="h-3.5 w-3.5" />}
            label="Shadow R1"
            onClick={() => setShadowingRoundOne((v) => !v)}
          />
          <ModePill
            active={micEnabled}
            icon={<Mic className="h-3.5 w-3.5" />}
            label="Mic Replay"
            onClick={() => setMicEnabled((v) => !v)}
          />
        </div>

        {/* Collapsible Custom Speed Inputs */}
        <div className="pt-1 border-t border-zinc-100 dark:border-zinc-800/80">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-zinc-500">
              {initialDurationMs}ms → {minDurationMs}ms (−{reductionMs}ms / round,
              auto-repeats)
            </span>
            <button
              type="button"
              onClick={() => setShowAdvancedSpeed((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              <SlidersHorizontal className="h-3 w-3" />
              {showAdvancedSpeed ? "Hide" : "Customize"}
            </button>
          </div>

          {showAdvancedSpeed && (
            <div className="mt-4">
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
                  if (patch.maxRounds !== undefined)
                    setMaxRounds(patch.maxRounds);
                }}
              />
            </div>
          )}
        </div>
      </Card>

      {/* Single Primary CTA */}
      <Button
        size="lg"
        className="w-full h-13 text-base rounded-xl"
        onClick={handleStartPractice}
        disabled={previewBeats.length < 1}
      >
        <Play className="h-4 w-4" />
        {mode === "script" && parsedScriptSentences.length > 1
          ? `Start Script (${parsedScriptSentences.length} sentences)`
          : "Start Practice"}
      </Button>
    </div>
  );
}

export default function PracticeSetupPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 space-y-6">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-56 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
          </div>
        }
      >
        <PracticeSetupContent />
      </Suspense>
    </AppShell>
  );
}
