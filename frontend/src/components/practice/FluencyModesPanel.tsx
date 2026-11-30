"use client";

import React from "react";
import {
  Drum,
  Eye,
  EyeOff,
  Headphones,
  Layers,
  Mic,
  MicOff,
} from "lucide-react";
import type { ChunkSize } from "@/lib/speed-engine";

export interface FluencyModesState {
  chunkSize: ChunkSize;
  ghostPreviewEnabled: boolean;
  blindFadeOutEnabled: boolean;
  metronomeEnabled: boolean;
  shadowingRoundOne: boolean;
  micEnabled: boolean;
}

function ModeToggleRow({
  icon,
  title,
  description,
  enabled,
  onToggle,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`w-full flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
        enabled
          ? "border-blue-200 dark:border-blue-900/70 bg-blue-50/40 dark:bg-blue-950/20"
          : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-zinc-300 dark:hover:border-zinc-700"
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <span
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
            enabled
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500"
          }`}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            {title}
          </p>
          <p className="text-[11px] text-zinc-500 leading-snug mt-0.5">
            {description}
          </p>
        </div>
      </div>
      <span
        className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
          enabled
            ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
            : "bg-zinc-200 dark:bg-zinc-800 text-zinc-500"
        }`}
      >
        {enabled ? "On" : "Off"}
      </span>
    </button>
  );
}

export function FluencyModesPanel({
  values,
  onChange,
}: {
  values: FluencyModesState;
  onChange: (patch: Partial<FluencyModesState>) => void;
}) {
  return (
    <div className="space-y-3 pt-1">
      {/* Display Chunk Size */}
      <div className="space-y-1.5">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
          <Layers className="h-3.5 w-3.5 text-zinc-400" />
          Display Chunking (Connected Speech)
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { size: 1 as ChunkSize, label: "1 Word" },
              { size: 2 as ChunkSize, label: "2-Word Chunks" },
              { size: 3 as ChunkSize, label: "3-Word Phrases" },
            ] as const
          ).map((opt) => {
            const active = values.chunkSize === opt.size;
            return (
              <button
                key={opt.size}
                type="button"
                onClick={() => onChange({ chunkSize: opt.size })}
                className={`rounded-lg border py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                    : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <ModeToggleRow
          icon={<Eye className="h-3.5 w-3.5" />}
          title="Ghost Next-Word Preview"
          description="Show upcoming word faintly below so eyes stay 1 beat ahead."
          enabled={values.ghostPreviewEnabled}
          onToggle={() =>
            onChange({ ghostPreviewEnabled: !values.ghostPreviewEnabled })
          }
        />

        <ModeToggleRow
          icon={<EyeOff className="h-3.5 w-3.5" />}
          title="Blind Fade-Out Recall"
          description="Gradually masks words from Round 3+ to build direct English recall."
          enabled={values.blindFadeOutEnabled}
          onToggle={() =>
            onChange({ blindFadeOutEnabled: !values.blindFadeOutEnabled })
          }
        />

        <ModeToggleRow
          icon={<Drum className="h-3.5 w-3.5" />}
          title="Soft Metronome Beat"
          description="Subtle rhythmic click on each beat (accented on Round start)."
          enabled={values.metronomeEnabled}
          onToggle={() =>
            onChange({ metronomeEnabled: !values.metronomeEnabled })
          }
        />

        <ModeToggleRow
          icon={<Headphones className="h-3.5 w-3.5" />}
          title="Shadowing Round 1"
          description="Speaks the sentence aloud on Round 1, then mutes and speeds up."
          enabled={values.shadowingRoundOne}
          onToggle={() =>
            onChange({ shadowingRoundOne: !values.shadowingRoundOne })
          }
        />

        <ModeToggleRow
          icon={
            values.micEnabled ? (
              <Mic className="h-3.5 w-3.5" />
            ) : (
              <MicOff className="h-3.5 w-3.5" />
            )
          }
          title="Live Mic Pulse & Audio Replay"
          description="Hear Round 1 vs. fastest round side-by-side (100% local in browser)."
          enabled={values.micEnabled}
          onToggle={() => onChange({ micEnabled: !values.micEnabled })}
        />
      </div>
    </div>
  );
}
