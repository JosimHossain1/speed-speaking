"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Headphones, Lock, Mic, Pause, Play, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { RoundAudioClip, VoiceSessionMetrics } from "@/lib/audio";

type ActiveClipId = "first" | "fastest" | null;

function formatClipSeconds(ms: number): string {
  return `${(Math.max(0, ms) / 1000).toFixed(1)}s`;
}

function ClipPlayerTile({
  label,
  eyebrow,
  clip,
  isPlaying,
  progress,
  accent = false,
  deltaLabel,
  onToggle,
}: {
  label: string;
  eyebrow: string;
  clip: RoundAudioClip;
  isPlaying: boolean;
  progress: number;
  accent?: boolean;
  deltaLabel?: string;
  onToggle: () => void;
}) {
  return (
    <div
      className={`rounded-xl border p-4 space-y-3 transition-colors ${
        isPlaying
          ? accent
            ? "border-emerald-500/70 bg-emerald-50/40 dark:bg-emerald-950/20"
            : "border-blue-500/70 bg-blue-50/40 dark:bg-blue-950/20"
          : "border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
            {eyebrow}
          </p>
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
            {label}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {deltaLabel && <Badge variant="beginner">{deltaLabel}</Badge>}
          <span className="font-mono text-xs font-medium text-zinc-600 dark:text-zinc-300">
            {clip.wordDurationMs} ms
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggle}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
            accent
              ? "bg-emerald-600 text-white hover:bg-emerald-500"
              : "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
          }`}
          aria-label={isPlaying ? `Pause ${label}` : `Play ${label}`}
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5" />
          ) : (
            <Play className="h-3.5 w-3.5 ml-0.5" />
          )}
        </button>

        <div className="flex-1 space-y-1">
          <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width] duration-75 ${
                accent ? "bg-emerald-500" : "bg-zinc-900 dark:bg-blue-500"
              }`}
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
          <div className="flex justify-between font-mono text-[10px] text-zinc-500">
            <span>{isPlaying ? "Playing…" : "Ready"}</span>
            <span>{formatClipSeconds(clip.durationMs)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AudioComparisonCard({
  metrics,
}: {
  metrics: VoiceSessionMetrics | null;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queueFastestNextRef = useRef(false);

  const [activeClip, setActiveClip] = useState<ActiveClipId>(null);
  const [progress, setProgress] = useState(0);

  const firstClip = metrics?.firstRoundClip ?? null;
  const fastestClip = metrics?.fastestRoundClip ?? null;

  const stopPlayback = useCallback(() => {
    queueFastestNextRef.current = false;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setActiveClip(null);
    setProgress(0);
  }, []);

  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, [stopPlayback]);

  const playClip = useCallback(
    (which: "first" | "fastest", clip: RoundAudioClip, chainNext = false) => {
      stopPlayback();
      queueFastestNextRef.current = chainNext;

      const audio = new Audio(clip.blobUrl);
      audioRef.current = audio;
      setActiveClip(which);
      setProgress(0);

      audio.ontimeupdate = () => {
        if (audio.duration && Number.isFinite(audio.duration)) {
          setProgress(Math.min(1, audio.currentTime / audio.duration));
        }
      };

      audio.onended = () => {
        setProgress(1);
        if (which === "first" && queueFastestNextRef.current && fastestClip) {
          queueFastestNextRef.current = false;
          playClip("fastest", fastestClip, false);
          return;
        }
        setActiveClip(null);
        setProgress(0);
        audioRef.current = null;
      };

      void audio.play().catch(() => {
        stopPlayback();
      });
    },
    [fastestClip, stopPlayback]
  );

  if (!metrics || (!firstClip && !fastestClip && metrics.voiceCoveragePct === null)) {
    return null;
  }

  const speedGainMs =
    firstClip && fastestClip
      ? Math.max(0, firstClip.wordDurationMs - fastestClip.wordDurationMs)
      : 0;

  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Headphones className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Hear Yourself Accelerate
            </h2>
            {metrics.voiceCoveragePct !== null && (
              <Badge variant="beginner">
                <Mic className="h-3 w-3" />
                {metrics.voiceCoveragePct}% words spoken aloud
              </Badge>
            )}
          </div>
          <p className="text-xs text-zinc-500">
            Compare your Round 1 warm-up voice directly against your fastest
            round.
          </p>
        </div>

        {firstClip && fastestClip && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              if (activeClip !== null) {
                stopPlayback();
              } else {
                playClip("first", firstClip, true);
              }
            }}
          >
            {activeClip !== null ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Stop Replay
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Play Back-to-Back
              </>
            )}
          </Button>
        )}
      </div>

      {(firstClip || fastestClip) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {firstClip && (
            <ClipPlayerTile
              eyebrow="Baseline"
              label={`Round ${firstClip.roundNumber} (Starting Pace)`}
              clip={firstClip}
              isPlaying={activeClip === "first"}
              progress={activeClip === "first" ? progress : 0}
              onToggle={() =>
                activeClip === "first"
                  ? stopPlayback()
                  : playClip("first", firstClip)
              }
            />
          )}

          {fastestClip && (
            <ClipPlayerTile
              eyebrow="Peak Fluency"
              label={`Round ${fastestClip.roundNumber} (Fastest Pace)`}
              clip={fastestClip}
              accent
              deltaLabel={speedGainMs > 0 ? `-${speedGainMs} ms` : undefined}
              isPlaying={activeClip === "fastest"}
              progress={activeClip === "fastest" ? progress : 0}
              onToggle={() =>
                activeClip === "fastest"
                  ? stopPlayback()
                  : playClip("fastest", fastestClip)
              }
            />
          )}
        </div>
      )}

      <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
        <Lock className="h-3 w-3 shrink-0" />
        Audio clips stay 100% local in your browser session and are never
        uploaded to any server.
      </p>
    </Card>
  );
}
