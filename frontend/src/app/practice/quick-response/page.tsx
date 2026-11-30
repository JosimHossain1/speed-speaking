"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Square,
  Volume2,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { FilterPills } from "@/components/ui/FilterPills";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  QUICK_RESPONSE_PROMPTS,
  type PromptCategory,
} from "@/lib/prompts/quickResponsePrompts";
import { useVoiceMonitor } from "@/hooks/useVoiceMonitor";
import { speakText, stopSpeaking } from "@/lib/audio";

type DrillPhase = "ready" | "countdown" | "speaking" | "review";

const CATEGORY_OPTIONS: Array<{ value: PromptCategory | "ALL"; label: string }> = [
  { value: "ALL", label: "All Prompts" },
  { value: "Everyday", label: "Everyday" },
  { value: "Interview", label: "Interview" },
  { value: "Workplace", label: "Workplace" },
  { value: "Storytelling", label: "Storytelling" },
];

const DURATION_OPTIONS = [10, 15, 30] as const;

export default function QuickResponsePage() {
  const [category, setCategory] = useState<PromptCategory | "ALL">("ALL");
  const [durationSec, setDurationSec] = useState<number>(15);
  const [promptIdx, setPromptIdx] = useState(0);
  const [phase, setPhase] = useState<DrillPhase>("ready");
  const [countdown, setCountdown] = useState(3);
  const [remainingMs, setRemainingMs] = useState(15000);

  // Real-time vocal continuity metrics
  const [activeSpeakingPct, setActiveSpeakingPct] = useState<number | null>(null);
  const [replayUrl, setReplayUrl] = useState<string | null>(null);
  const [isReplaying, setIsReplaying] = useState(false);

  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const sampleCountRef = useRef(0);
  const speakingSamplesRef = useRef(0);

  const {
    liveState: voiceState,
    enableMic,
    resetTracking,
    notifyWordDisplayed,
    notifyRoundCompleted,
    finalizeSession,
  } = useVoiceMonitor(false);

  const filteredPrompts = useMemo(() => {
    if (category === "ALL") return QUICK_RESPONSE_PROMPTS;
    return QUICK_RESPONSE_PROMPTS.filter((p) => p.category === category);
  }, [category]);

  const activePrompt =
    filteredPrompts[promptIdx % Math.max(1, filteredPrompts.length)] ??
    QUICK_RESPONSE_PROMPTS[0];

  const stopReplayAudio = useCallback(() => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
      audioPlayerRef.current = null;
    }
    setIsReplaying(false);
  }, []);

  const clearReplayBlob = useCallback(() => {
    stopReplayAudio();
    setReplayUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, [stopReplayAudio]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopReplayAudio();
    };
  }, [stopReplayAudio]);

  const finishSpeaking = useCallback(async () => {
    notifyRoundCompleted(1, durationSec * 1000);
    const metrics = await finalizeSession();
    const pct =
      sampleCountRef.current > 0
        ? Math.round((speakingSamplesRef.current / sampleCountRef.current) * 100)
        : null;
    setActiveSpeakingPct(pct);

    const clipUrl = metrics?.firstRoundClip?.blobUrl ?? null;
    setReplayUrl(clipUrl);
    setPhase("review");
  }, [durationSec, notifyRoundCompleted, finalizeSession]);

  // Countdown phase timer (3 -> 2 -> 1 -> speaking)
  useEffect(() => {
    if (phase !== "countdown") return;
    if (countdown <= 0) {
      sampleCountRef.current = 0;
      speakingSamplesRef.current = 0;
      setRemainingMs(durationSec * 1000);
      notifyWordDisplayed(1, 0, durationSec * 1000);
      setPhase("speaking");
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, countdown, durationSec, notifyWordDisplayed]);

  // Speaking phase timer & live speaking-continuity sampling
  useEffect(() => {
    if (phase !== "speaking") return;
    const endAt = performance.now() + durationSec * 1000;

    const interval = setInterval(() => {
      const left = Math.max(0, endAt - performance.now());
      setRemainingMs(left);
      if (left <= 0) {
        clearInterval(interval);
        void finishSpeaking();
      }
    }, 80);

    return () => clearInterval(interval);
  }, [phase, durationSec, finishSpeaking]);

  useEffect(() => {
    if (phase !== "speaking" || voiceState.status !== "active") return;
    sampleCountRef.current += 1;
    if (voiceState.isSpeaking) {
      speakingSamplesRef.current += 1;
    }
  }, [phase, voiceState.status, voiceState.volumeLevel, voiceState.isSpeaking]);

  const handleStartDrill = async () => {
    stopSpeaking();
    clearReplayBlob();
    resetTracking();
    setActiveSpeakingPct(null);
    await enableMic();
    setCountdown(3);
    setPhase("countdown");
  };

  const handleNextPrompt = () => {
    stopSpeaking();
    clearReplayBlob();
    setActiveSpeakingPct(null);
    setPhase("ready");
    setPromptIdx((idx) => (idx + 1) % Math.max(1, filteredPrompts.length));
  };

  const handleShuffle = () => {
    stopSpeaking();
    clearReplayBlob();
    setActiveSpeakingPct(null);
    setPhase("ready");
    if (filteredPrompts.length <= 1) return;
    let next = Math.floor(Math.random() * filteredPrompts.length);
    if (next === promptIdx % filteredPrompts.length) {
      next = (next + 1) % filteredPrompts.length;
    }
    setPromptIdx(next);
  };

  const handleToggleReplay = () => {
    if (!replayUrl) return;
    if (isReplaying) {
      stopReplayAudio();
      return;
    }
    const audio = new Audio(replayUrl);
    audioPlayerRef.current = audio;
    setIsReplaying(true);
    audio.onended = () => {
      setIsReplaying(false);
      audioPlayerRef.current = null;
    };
    void audio.play().catch(() => stopReplayAudio());
  };

  const progressPct =
    phase === "speaking"
      ? Math.max(0, Math.min(100, Math.round((remainingMs / (durationSec * 1000)) * 100)))
      : 100;

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-12 space-y-8">
        <div>
          <Link
            href="/practice/setup"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 mb-4"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Practice Setup
          </Link>
          <PageHeader
            eyebrow="Zero-Script Fluency"
            title="Quick Response Speaking Drill"
            description="Train your brain to respond immediately in English without mental translation. Read the question, count down 3-2-1, and keep speaking steadily until the timer ends."
          />
        </div>

        {/* Category & Duration Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <FilterPills
            options={CATEGORY_OPTIONS}
            value={category}
            onChange={(next) => {
              setCategory(next);
              setPromptIdx(0);
              clearReplayBlob();
              setPhase("ready");
            }}
          />

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-zinc-500 mr-1">Timer:</span>
            {DURATION_OPTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                disabled={phase === "speaking" || phase === "countdown"}
                onClick={() => setDurationSec(sec)}
                className={`rounded-lg px-2.5 py-1 font-mono text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                  durationSec === sec
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                    : "border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400"
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Stage Card */}
        <Card className="overflow-hidden border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-50">
          {/* Countdown hairline */}
          <div className="h-1 w-full bg-zinc-900">
            <div
              className={`h-full transition-[width] duration-75 ${
                phase === "speaking" ? "bg-emerald-500" : "bg-blue-500"
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="p-6 sm:p-10 space-y-8 text-center">
            <div className="flex items-center justify-between text-xs">
              <Badge variant="accent">{activePrompt.category}</Badge>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakText(activePrompt.question)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-zinc-300 hover:text-white cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Hear Question
                </button>
                <button
                  type="button"
                  onClick={handleShuffle}
                  disabled={phase === "speaking" || phase === "countdown"}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-zinc-300 hover:text-white cursor-pointer disabled:opacity-40"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  Shuffle
                </button>
              </div>
            </div>

            <div className="space-y-3 py-4">
              <h2 className="font-serif text-2xl sm:text-4xl font-medium tracking-tight leading-snug text-white max-w-2xl mx-auto">
                &ldquo;{activePrompt.question}&rdquo;
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400">
                Starter phrase:{" "}
                <span className="italic text-zinc-300">
                  {activePrompt.starterHint}
                </span>
              </p>
            </div>

            {/* Live Stage Area */}
            <div className="min-h-[120px] flex flex-col items-center justify-center gap-4">
              {phase === "ready" && (
                <Button
                  size="lg"
                  onClick={() => void handleStartDrill()}
                  className="bg-white text-zinc-950 hover:bg-zinc-200 dark:bg-white dark:text-zinc-950"
                >
                  <Zap className="h-4 w-4" />
                  Start {durationSec}s Response (3-2-1)
                </Button>
              )}

              {phase === "countdown" && (
                <div className="space-y-1">
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-blue-400">
                    Get Ready to Speak
                  </p>
                  <p className="font-mono text-6xl font-semibold text-white">
                    {countdown}
                  </p>
                </div>
              )}

              {phase === "speaking" && (
                <div className="space-y-4 w-full max-w-sm">
                  <div className="flex items-center justify-center gap-3">
                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-full transition-transform duration-75 ${
                        voiceState.isSpeaking
                          ? "bg-emerald-500/20 text-emerald-400 ring-2 ring-emerald-400/60 scale-105"
                          : "bg-zinc-900 text-zinc-500 ring-1 ring-zinc-800"
                      }`}
                    >
                      <Mic className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-4xl font-semibold text-white">
                      {(remainingMs / 1000).toFixed(1)}s
                    </span>
                  </div>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-emerald-400">
                    {voiceState.status === "active"
                      ? voiceState.isSpeaking
                        ? "Speaking — keep the flow going!"
                        : "Keep speaking — avoid long pauses"
                      : "Timer running — speak aloud now"}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void finishSpeaking()}
                    className="border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    Finish Early
                  </Button>
                </div>
              )}

              {phase === "review" && (
                <div className="space-y-4 w-full max-w-md">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Badge variant="beginner">Response Captured</Badge>
                    {activeSpeakingPct !== null && (
                      <Badge variant="accent">
                        Vocal Flow: {activeSpeakingPct}% active speaking
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    {replayUrl && (
                      <Button
                        onClick={handleToggleReplay}
                        className="bg-emerald-600 text-white hover:bg-emerald-500"
                      >
                        {isReplaying ? (
                          <>
                            <Pause className="h-4 w-4" />
                            Stop Playback
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4" />
                            Hear Your Answer
                          </>
                        )}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      onClick={() => void handleStartDrill()}
                      className="border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Retry Same Prompt
                    </Button>
                    <Button
                      onClick={handleNextPrompt}
                      className="bg-white text-zinc-950 hover:bg-zinc-200"
                    >
                      Next Question →
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
