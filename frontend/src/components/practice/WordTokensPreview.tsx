"use client";

import React, { useState } from "react";
import { Square, Volume2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  isSpeechSupported,
  speakText,
  speakWord,
  stopSpeaking,
} from "@/lib/audio";

export function WordTokensPreview({
  sentence,
  words,
}: {
  sentence: string;
  words: string[];
}) {
  const [speakingFull, setSpeakingFull] = useState(false);
  const [activeTokenIdx, setActiveTokenIdx] = useState<number | null>(null);
  const speechAvailable = isSpeechSupported();

  const handleListenFull = () => {
    if (speakingFull) {
      stopSpeaking();
      setSpeakingFull(false);
      return;
    }
    setActiveTokenIdx(null);
    speakText(sentence, {
      onStart: () => setSpeakingFull(true),
      onEnd: () => setSpeakingFull(false),
    });
  };

  const handleSpeakToken = (token: string, idx: number) => {
    setSpeakingFull(false);
    setActiveTokenIdx(idx);
    speakWord(token);
    setTimeout(() => {
      setActiveTokenIdx((curr) => (curr === idx ? null : curr));
    }, 650);
  };

  return (
    <Card className="p-5 sm:p-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Pronunciation &amp; Rhythm Breakdown
          </h3>
          {speechAvailable && words.length > 0 && (
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Click any word or chunk to hear its pronunciation.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {speechAvailable && sentence.trim().length > 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleListenFull}
            >
              {speakingFull ? (
                <>
                  <Square className="h-3 w-3 fill-current" />
                  Stop
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" />
                  Listen Once
                </>
              )}
            </Button>
          )}
          <span className="font-mono text-xs text-zinc-500">
            {words.length} {words.length === 1 ? "beat" : "beats"} / round
          </span>
        </div>
      </div>

      {words.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {words.map((word, idx) => (
            <button
              key={`${word}-${idx}`}
              type="button"
              onClick={() => handleSpeakToken(word, idx)}
              title="Click to pronounce"
              className={`group inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-sm transition-colors cursor-pointer ${
                activeTokenIdx === idx
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300"
                  : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 hover:border-blue-400 dark:hover:border-blue-700"
              }`}
            >
              <span className="font-mono text-[10px] text-zinc-400">
                {idx + 1}
              </span>
              <span>{word}</span>
              {speechAvailable && (
                <Volume2 className="h-3 w-3 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              )}
            </button>
          ))}
        </div>
      ) : (
        <p className="text-sm text-zinc-500">
          Enter or select a sentence above to preview each spoken beat.
        </p>
      )}
    </Card>
  );
}
