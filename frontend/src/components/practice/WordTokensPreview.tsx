import React from "react";
import { Card } from "@/components/ui/Card";

export function WordTokensPreview({ words }: { words: string[] }) {
  return (
    <Card className="p-5 sm:p-6 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Word-by-Word Breakdown Preview
        </h3>
        <span className="font-mono text-xs text-zinc-500">
          {words.length} words / round
        </span>
      </div>
      {words.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {words.map((word, idx) => (
            <span
              key={`${word}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1 text-sm text-zinc-800 dark:text-zinc-200"
            >
              <span className="font-mono text-[10px] text-zinc-400">
                {idx + 1}
              </span>
              {word}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-sm text-zinc-500">
          Enter or select a sentence above to preview each spoken word.
        </p>
      )}
    </Card>
  );
}
