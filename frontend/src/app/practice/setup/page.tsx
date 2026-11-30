"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Play, Sliders, Zap } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  SentencePicker,
  type SentencePickerMode,
} from "@/components/practice/SentencePicker";
import { WordTokensPreview } from "@/components/practice/WordTokensPreview";
import { SpeedProfileSelector } from "@/components/practice/SpeedProfileSelector";
import { SpeedParametersForm } from "@/components/practice/SpeedParametersForm";
import { RoundSchedulePreview } from "@/components/practice/RoundSchedulePreview";
import { FluencyModesPanel } from "@/components/practice/FluencyModesPanel";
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
  chunkSentence,
  splitParagraphIntoSentences,
  type ChunkSize,
} from "@/lib/speed-engine";
import { ApiError } from "@/lib/api/client";
import type { Difficulty, Sentence, Topic } from "@/types";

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
  const [loadingTopics, setLoadingTopics] = useState(true);
  const [loadingSentences, setLoadingSentences] = useState(true);
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | "ALL">(
    "ALL"
  );
  const [lengthFilter, setLengthFilter] = useState<
    "all" | "short" | "medium" | "long"
  >("all");

  const [mode, setMode] = useState<SentencePickerMode>("library");
  const [customDraft, setCustomDraft] = useState("");
  const [scriptDraft, setScriptDraft] = useState("");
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

  // Fluency modes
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

  const schedulePreview = useMemo(
    () =>
      buildRoundSchedulePreview({
        initialDurationMs: Math.max(200, initialDurationMs),
        reductionMs: Math.max(0, reductionMs),
        minDurationMs: Math.max(200, Math.min(minDurationMs, initialDurationMs)),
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
    if (customDraft.trim().split(/\s+/).filter(Boolean).length < 2) {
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
        setErrorMsg("Please paste a paragraph containing at least one sentence.");
        return;
      }
      setConfig(sharedModes);
      startPlaylist(
        "Custom Script",
        parsedScriptSentences.map((sentenceText) => ({
          topicId: null,
          topicName: "Custom Script",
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
      setErrorMsg("Please choose or enter a sentence with at least 2 words.");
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
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      <PageHeader
        eyebrow="Session Setup"
        title="Configure your speaking cadence"
        description="Select a sentence, paste a full script, listen to pronunciation, and tailor your fluency modes."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/practice/quick-response">
              <Button variant="outline" size="lg">
                <Zap className="h-4 w-4 text-amber-500" />
                Quick Response Drill
              </Button>
            </Link>
            <Button size="lg" onClick={handleStartPractice}>
              <Play className="h-4 w-4" />
              {mode === "script" && parsedScriptSentences.length > 1
                ? `Drill ${parsedScriptSentences.length} Sentences`
                : "Start Practice"}
            </Button>
          </div>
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
            scriptDraft={scriptDraft}
            onScriptDraftChange={setScriptDraft}
            parsedScriptSentences={parsedScriptSentences}
            previewWordCount={previewBeats.length}
            canSaveCustom={Boolean(user)}
            savingCustom={savingCustom}
            onSaveCustom={() => void handleSaveCustomSentence()}
          />

          <WordTokensPreview
            sentence={activeSentenceText}
            words={previewBeats}
          />
        </div>

        <div className="lg:col-span-5">
          <Card className="p-5 sm:p-6 space-y-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
              <Sliders className="h-4 w-4" />
              2. Speed &amp; Fluency Modes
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

            <FluencyModesPanel
              values={{
                chunkSize,
                ghostPreviewEnabled,
                blindFadeOutEnabled,
                metronomeEnabled,
                shadowingRoundOne,
                micEnabled,
              }}
              onChange={(patch) => {
                if (patch.chunkSize !== undefined) setChunkSize(patch.chunkSize);
                if (patch.ghostPreviewEnabled !== undefined)
                  setGhostPreviewEnabled(patch.ghostPreviewEnabled);
                if (patch.blindFadeOutEnabled !== undefined)
                  setBlindFadeOutEnabled(patch.blindFadeOutEnabled);
                if (patch.metronomeEnabled !== undefined)
                  setMetronomeEnabled(patch.metronomeEnabled);
                if (patch.shadowingRoundOne !== undefined)
                  setShadowingRoundOne(patch.shadowingRoundOne);
                if (patch.micEnabled !== undefined)
                  setMicEnabled(patch.micEnabled);
              }}
            />

            <Button
              size="lg"
              className="w-full"
              onClick={handleStartPractice}
              disabled={previewBeats.length < 1}
            >
              <Play className="h-4 w-4" />
              {mode === "script" && parsedScriptSentences.length > 1
                ? `Start Script Drill (${parsedScriptSentences.length} Sentences)`
                : "Enter Full-Screen Practice"}
            </Button>

            <p className="text-center text-xs text-zinc-500">
              <kbd className="rounded border border-zinc-300 dark:border-zinc-700 px-1.5 py-0.5 font-mono text-[10px]">
                Space
              </kbd>{" "}
              Pause ·{" "}
              <kbd className="rounded border border-zinc-300 dark:border-zinc-700 px-1.5 py-0.5 font-mono text-[10px]">
                R
              </kbd>{" "}
              Restart ·{" "}
              <kbd className="rounded border border-zinc-300 dark:border-zinc-700 px-1.5 py-0.5 font-mono text-[10px]">
                B
              </kbd>{" "}
              Beat ·{" "}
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
