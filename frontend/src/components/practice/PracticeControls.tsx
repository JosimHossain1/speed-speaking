"use client";

import React from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { VoiceLiveState } from "@/lib/audio";
import { MicToggleButton } from "./VoiceActivityPulse";

export function PracticeControls({
  topicName,
  sentenceText,
  isPaused,
  completedRounds,
  voiceState,
  onTogglePause,
  onRestart,
  onToggleMic,
}: {
  topicName: string;
  sentenceText: string;
  isPaused: boolean;
  completedRounds: number;
  voiceState: VoiceLiveState;
  onTogglePause: () => void;
  onRestart: () => void;
  onToggleMic: () => void;
}) {
  return (
    <footer className="px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-zinc-900/90">
      <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-500 max-w-md truncate">
        <span className="font-medium text-zinc-400">{topicName}</span>
        <span>·</span>
        <span className="truncate">{sentenceText}</span>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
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
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:text-white hover:border-zinc-700 px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          <span className="hidden sm:inline">Restart</span>
          <kbd className="hidden sm:inline ml-1 font-mono text-[10px] text-zinc-500">
            R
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
