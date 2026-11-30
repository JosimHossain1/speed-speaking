"use client";

import React from "react";
import { PenLine, Plus, Shuffle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge, DifficultyBadge } from "@/components/ui/Badge";
import { FilterPills } from "@/components/ui/FilterPills";
import { Skeleton } from "@/components/ui/EmptyState";
import { TopicIcon } from "@/components/ui/TopicIcon";
import { Textarea } from "@/components/ui/FormFields";
import type { Difficulty, Sentence, Topic } from "@/types";

const DIFFICULTY_FILTERS: Array<{ value: Difficulty | "ALL"; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
];

const LENGTH_FILTERS: Array<{
  value: "all" | "short" | "medium" | "long";
  label: string;
}> = [
  { value: "all", label: "Any length" },
  { value: "short", label: "Short" },
  { value: "medium", label: "Medium" },
  { value: "long", label: "Long" },
];

export function SentencePicker({
  topics,
  selectedTopicSlug,
  onSelectTopic,
  loadingTopics,
  mode,
  onModeChange,
  sentences,
  loadingSentences,
  selectedSentenceText,
  onSelectSentence,
  onDeleteCustomSentence,
  onPickRandom,
  difficultyFilter,
  onDifficultyFilterChange,
  lengthFilter,
  onLengthFilterChange,
  customDraft,
  onCustomDraftChange,
  previewWordCount,
  canSaveCustom,
  savingCustom,
  onSaveCustom,
}: {
  topics: Topic[];
  selectedTopicSlug: string;
  onSelectTopic: (slug: string) => void;
  loadingTopics: boolean;
  mode: "library" | "custom";
  onModeChange: (mode: "library" | "custom") => void;
  sentences: Sentence[];
  loadingSentences: boolean;
  selectedSentenceText: string;
  onSelectSentence: (sentence: Sentence) => void;
  onDeleteCustomSentence: (id: string) => void;
  onPickRandom: () => void;
  difficultyFilter: Difficulty | "ALL";
  onDifficultyFilterChange: (next: Difficulty | "ALL") => void;
  lengthFilter: "all" | "short" | "medium" | "long";
  onLengthFilterChange: (next: "all" | "short" | "medium" | "long") => void;
  customDraft: string;
  onCustomDraftChange: (text: string) => void;
  previewWordCount: number;
  canSaveCustom: boolean;
  savingCustom: boolean;
  onSaveCustom: () => void;
}) {
  return (
    <Card className="p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
          1. Topic & Sentence
        </h2>
        <div className="flex items-center gap-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 p-1">
          <button
            type="button"
            onClick={() => onModeChange("library")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              mode === "library"
                ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs"
                : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
            }`}
          >
            Library
          </button>
          <button
            type="button"
            onClick={() => onModeChange("custom")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              mode === "custom"
                ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs"
                : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
            }`}
          >
            <PenLine className="h-3 w-3" />
            Custom
          </button>
        </div>
      </div>

      {loadingTopics ? (
        <Skeleton className="h-10 w-full" />
      ) : (
        <div className="flex flex-wrap gap-2">
          {topics.map((t) => {
            const selected = t.slug === selectedTopicSlug;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTopic(t.slug)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                  selected
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                    : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400"
                }`}
              >
                <TopicIcon name={t.icon} className="h-3.5 w-3.5" />
                {t.name}
              </button>
            );
          })}
        </div>
      )}

      {mode === "custom" ? (
        <div className="space-y-3 pt-2">
          <Textarea
            rows={3}
            value={customDraft}
            onChange={(e) => onCustomDraftChange(e.target.value)}
            placeholder="Write any English sentence you want to master aloud..."
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs text-zinc-500">
              {previewWordCount} words detected
            </span>
            {canSaveCustom && (
              <Button
                variant="outline"
                size="sm"
                onClick={onSaveCustom}
                isLoading={savingCustom}
                disabled={previewWordCount < 2}
              >
                <Plus className="h-3.5 w-3.5" />
                Save to Library
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <FilterPills
                size="sm"
                options={DIFFICULTY_FILTERS}
                value={difficultyFilter}
                onChange={onDifficultyFilterChange}
              />
              <span className="text-zinc-300 dark:text-zinc-700">|</span>
              <FilterPills
                size="sm"
                accentActive
                options={LENGTH_FILTERS}
                value={lengthFilter}
                onChange={onLengthFilterChange}
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={onPickRandom}
              disabled={sentences.length === 0}
            >
              <Shuffle className="h-3.5 w-3.5" />
              Random
            </Button>
          </div>

          {loadingSentences ? (
            <div className="space-y-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))}
            </div>
          ) : sentences.length === 0 ? (
            <p className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 p-6 text-center text-sm text-zinc-500">
              No sentences match these filters. Try widening the difficulty or
              length filter.
            </p>
          ) : (
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {sentences.map((s) => {
                const isSelected = selectedSentenceText === s.text;
                return (
                  <div
                    key={s.id}
                    onClick={() => onSelectSentence(s)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectSentence(s);
                      }
                    }}
                    className={`group rounded-xl border p-3.5 transition-all cursor-pointer ${
                      isSelected
                        ? "border-blue-600 bg-blue-50/50 dark:border-blue-500 dark:bg-blue-950/30"
                        : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 hover:border-zinc-400 dark:hover:border-zinc-600"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium leading-relaxed text-zinc-900 dark:text-zinc-100">
                        &ldquo;{s.text}&rdquo;
                      </p>
                      {s.isCustom && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteCustomSentence(s.id);
                          }}
                          className="rounded p-1 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                          title="Delete custom sentence"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <DifficultyBadge difficulty={s.difficulty} />
                      <span className="font-mono text-[11px] text-zinc-500">
                        {s.wordCount} words
                      </span>
                      {s.isCustom && <Badge variant="accent">Custom</Badge>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
