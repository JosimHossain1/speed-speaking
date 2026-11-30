"use client";

import React from "react";
import { Mic, MicOff } from "lucide-react";
import type { VoiceLiveState } from "@/lib/audio";

const BAR_WEIGHTS = [0.45, 0.8, 1, 0.75, 0.5];

/**
 * Editorial, distraction-free live voice activity meter displayed under the word.
 * Reacts smoothly to live RMS microphone level without pulling eyes away from the word.
 */
export function VoiceActivityPulse({
  voiceState,
  onEnableMic,
}: {
  voiceState: VoiceLiveState;
  onEnableMic: () => void;
}) {
  if (voiceState.status === "active") {
    const level = voiceState.volumeLevel;
    const speaking = voiceState.isSpeaking;

    return (
      <div className="mt-7 flex flex-col items-center gap-2">
        <div
          className="flex items-center justify-center gap-1 h-6"
          aria-label={speaking ? "Voice detected" : "Listening for voice"}
        >
          {BAR_WEIGHTS.map((weight, i) => {
            const heightPx = Math.round(4 + Math.min(1, level * weight * 1.4) * 20);
            return (
              <span
                key={i}
                className={`w-[3px] rounded-full transition-[height,background-color] duration-75 ${
                  speaking ? "bg-emerald-400" : "bg-zinc-700"
                }`}
                style={{ height: `${heightPx}px` }}
              />
            );
          })}
        </div>
        <span
          className={`font-mono text-[10px] uppercase tracking-widest transition-colors ${
            speaking ? "text-emerald-400" : "text-zinc-600"
          }`}
        >
          {speaking ? "Speaking" : "Listening"}
        </span>
      </div>
    );
  }

  if (voiceState.status === "requesting") {
    return (
      <p className="mt-7 font-mono text-[11px] text-zinc-500 animate-pulse">
        Requesting microphone access…
      </p>
    );
  }

  if (voiceState.status === "denied" || voiceState.status === "unsupported") {
    return (
      <p className="mt-7 text-xs text-zinc-500 max-w-xs">
        {voiceState.errorMessage}
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={onEnableMic}
      className="mt-7 inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/60 px-3 py-1 text-[11px] font-medium text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition-colors cursor-pointer"
    >
      <Mic className="h-3 w-3" />
      Enable mic pulse &amp; replay
    </button>
  );
}

/**
 * Compact mic toggle button for the Active Practice bottom control bar.
 */
export function MicToggleButton({
  voiceState,
  onToggle,
}: {
  voiceState: VoiceLiveState;
  onToggle: () => void;
}) {
  const isActive = voiceState.status === "active";

  return (
    <button
      type="button"
      onClick={onToggle}
      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
        isActive
          ? "border-emerald-800/80 bg-emerald-950/50 text-emerald-300 hover:bg-emerald-950"
          : "border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
      }`}
      title={isActive ? "Mute microphone (M)" : "Enable microphone (M)"}
    >
      {isActive ? (
        <span className="relative flex items-center">
          <Mic className="h-4 w-4" />
          {voiceState.isSpeaking && (
            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
          )}
        </span>
      ) : (
        <MicOff className="h-4 w-4" />
      )}
      <span className="hidden sm:inline">{isActive ? "Mic On" : "Mic Off"}</span>
      <kbd className="hidden sm:inline ml-0.5 font-mono text-[10px] opacity-60">
        M
      </kbd>
    </button>
  );
}
