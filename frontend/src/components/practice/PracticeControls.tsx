"use client";

import React from "react";
import { Drum, Pause, Play, RotateCcw } from "lucide-react";
import type { VoiceLiveState } from "@/lib/audio";
import { MicToggleButton } from "./VoiceActivityPulse";

export function PracticeControls({
  isPaused,
  voiceState,
  metronomeEnabled,
  onTogglePause,
  onRestart,
  onToggleMic,
  onToggleMetronome,
}: {
  topicName: string;
  sentenceText: string;
  isPaused: boolean;
  completedRounds: number;
  voiceState: VoiceLiveState;
  metronomeEnabled: boolean;
  onTogglePause: () => void;
  onRestart: () => void;
  onToggleMic: () => void;
  onToggleMetronome: () => void;
}) {
  return (
    <footer className="px-6 py-6 flex items-center justify-center gap-2.5">
      <button
        type="button"
        onClick={onTogglePause}
        className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 text-zinc-950 hover:bg-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
      >
        {isPaused ? (
          <>
            <Play className="h-4 w-4" />
            Resume
          </>
        ) : (
          <>
            <Pause className="h-4 w-4" />
            Pause
          </>
        )}
      </button>

      <button
        type="button"
        onClick={onRestart}
        className="inline-flex items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:text-white hover:border-zinc-700 h-10 w-10 transition-colors cursor-pointer"
        title="Restart (R)"
        aria-label="Restart"
      >
        <RotateCcw className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onToggleMetronome}
        className={`inline-flex items-center justify-center rounded-xl border h-10 w-10 transition-colors cursor-pointer ${
          metronomeEnabled
            ? "border-blue-800/80 bg-blue-950/50 text-blue-300"
            : "border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:text-zinc-200"
        }`}
        title="Toggle Beat (B)"
        aria-label="Toggle Beat"
      >
        <Drum className="h-4 w-4" />
      </button>

      <MicToggleButton voiceState={voiceState} onToggle={onToggleMic} />
    </footer>
  );
}
