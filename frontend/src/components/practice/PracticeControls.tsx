"use client";

import React from "react";
import { Drum, Pause, Play, RotateCcw } from "lucide-react";
import type { VoiceLiveState } from "@/lib/audio";
import { MicToggleButton } from "./VoiceActivityPulse";

export function PracticeControls({
  topicName,
  sentenceText,
  isPaused,
  completedRounds,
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
    <footer className="px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-zinc-900/90">
      <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-500 max-w-sm truncate">
        <span className="font-medium text-zinc-400">{topicName}</span>
        <span>·</span>
        <span className="truncate">{sentenceText}</span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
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
          <kbd className="ml-1 rounded bg-zinc-950/10 px-1.5 py-0.5 font-mono text-[10px]">
            Space
          </kbd>
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:text-white hover:border-zinc-700 px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer"
          title="Restart (R)"
        >
          <RotateCcw className="h-4 w-4" />
          <span className="hidden md:inline">Restart</span>
          <kbd className="hidden md:inline ml-0.5 font-mono text-[10px] text-zinc-500">
            R
          </kbd>
        </button>

        <button
          type="button"
          onClick={onToggleMetronome}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
            metronomeEnabled
              ? "border-blue-800/80 bg-blue-950/50 text-blue-300 hover:bg-blue-950"
              : "border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
          }`}
          title="Toggle Metronome Beat (B)"
        >
          <Drum className="h-4 w-4" />
          <span className="hidden md:inline">
            {metronomeEnabled ? "Beat On" : "Beat Off"}
          </span>
          <kbd className="hidden md:inline ml-0.5 font-mono text-[10px] opacity-60">
            B
          </kbd>
        </button>

        <MicToggleButton voiceState={voiceState} onToggle={onToggleMic} />
      </div>

      <div className="hidden sm:block font-mono text-xs text-zinc-500">
        {completedRounds} rounds done
      </div>
    </footer>
  );
}
