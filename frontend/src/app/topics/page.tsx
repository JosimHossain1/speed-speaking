"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Search, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";
import { TopicIcon } from "@/components/ui/TopicIcon";
import { sentencesApi, topicsApi } from "@/lib/api/services";
import { useAuthStore } from "@/store/authStore";
import { ApiError } from "@/lib/api/client";
import type { Difficulty, Topic } from "@/types";

const DIFFICULTY_OPTIONS: Array<{ value: Difficulty | "ALL"; label: string }> = [
  { value: "ALL", label: "All Levels" },
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
];

export default function TopicsPage() {
  const user = useAuthStore((s) => s.user);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty | "ALL">("ALL");

  // Custom sentence modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [customTopicId, setCustomTopicId] = useState("");
  const [customText, setCustomText] = useState("");
  const [customDifficulty, setCustomDifficulty] =
    useState<Difficulty>("INTERMEDIATE");
  const [savingSentence, setSavingSentence] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadTopics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await topicsApi.list({
        search: search.trim() || undefined,
        difficulty: difficulty === "ALL" ? undefined : difficulty,
      });
      setTopics(data);
      if (data.length > 0 && !customTopicId) {
        setCustomTopicId(data[0].id);
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to load topics. Please verify the backend API is running."
      );
    } finally {
      setLoading(false);
    }
  }, [search, difficulty, customTopicId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTopics();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadTopics]);

  const handleCreateCustomSentence = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!customTopicId || customText.trim().length < 5) {
      setModalError("Please select a topic and enter a complete sentence.");
      return;
    }

    setSavingSentence(true);
    try {
      await sentencesApi.create({
        topicId: customTopicId,
        text: customText.trim(),
        difficulty: customDifficulty,
      });
      setCustomText("");
      setModalOpen(false);
      await loadTopics();
    } catch (err) {
      setModalError(
        err instanceof ApiError ? err.message : "Failed to save custom sentence."
      );
    } finally {
      setSavingSentence(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-widest text-blue-600 dark:text-blue-400">
              Topic Library
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
              Choose a speaking domain
            </h1>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-2xl">
              Every topic includes curated, natural English sentences across
              Beginner, Intermediate, and Advanced lengths.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Button onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Add Custom Sentence
              </Button>
            ) : (
              <Link href="/auth/signup">
                <Button variant="outline">
                  <Plus className="h-4 w-4" />
                  Sign up to save custom sentences
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topics by name or theme..."
              className="w-full h-10 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-9 pr-4 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25 focus:border-blue-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {DIFFICULTY_OPTIONS.map((opt) => {
              const active = difficulty === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDifficulty(opt.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                      : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        {error ? (
          <Card className="p-6 border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 text-center space-y-3">
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            <Button variant="outline" size="sm" onClick={() => void loadTopics()}>
              Retry
            </Button>
          </Card>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="p-6 space-y-4">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-6 w-32" />
              </Card>
            ))}
          </div>
        ) : topics.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="h-5 w-5" />}
            title="No matching topics found"
            description="Try clearing your search or switching difficulty filters."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setDifficulty("ALL");
                }}
              >
                Reset Filters
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {topics.map((topic) => (
              <Link
                key={topic.id}
                href={`/practice/setup?topic=${topic.slug}`}
                className="group"
              >
                <Card className="p-6 h-full flex flex-col justify-between transition-all duration-150 hover:border-zinc-400 dark:hover:border-zinc-600 hover:-translate-y-0.5">
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 group-hover:bg-zinc-900 group-hover:text-white dark:group-hover:bg-zinc-100 dark:group-hover:text-zinc-950 transition-colors">
                        <TopicIcon name={topic.icon} className="h-5 w-5" />
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-xs font-medium text-zinc-700 dark:text-zinc-300">
                          {topic.sentenceCount} sentences
                        </span>
                        {topic.customSentenceCount ? (
                          <p className="text-[11px] text-blue-600 dark:text-blue-400">
                            +{topic.customSentenceCount} custom
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <h2 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                      {topic.name}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {topic.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1">
                      {topic.difficultyCounts?.BEGINNER ? (
                        <Badge variant="beginner">
                          B: {topic.difficultyCounts.BEGINNER}
                        </Badge>
                      ) : null}
                      {topic.difficultyCounts?.INTERMEDIATE ? (
                        <Badge variant="intermediate">
                          I: {topic.difficultyCounts.INTERMEDIATE}
                        </Badge>
                      ) : null}
                      {topic.difficultyCounts?.ADVANCED ? (
                        <Badge variant="advanced">
                          A: {topic.difficultyCounts.ADVANCED}
                        </Badge>
                      ) : null}
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100">
                      Practice
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Add Custom Sentence Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add a custom sentence"
        description="Save a sentence you want to rehearse aloud for meetings, presentations, or everyday conversations."
      >
        <form onSubmit={handleCreateCustomSentence} className="space-y-4">
          {modalError && (
            <div className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
              {modalError}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Topic
            </label>
            <select
              value={customTopicId}
              onChange={(e) => setCustomTopicId(e.target.value)}
              className="w-full h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
            >
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Difficulty
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["BEGINNER", "INTERMEDIATE", "ADVANCED"] as Difficulty[]).map(
                (level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setCustomDifficulty(level)}
                    className={`rounded-lg py-2 text-xs font-medium border transition-colors cursor-pointer ${
                      customDifficulty === level
                        ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                        : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                    }`}
                  >
                    {level.charAt(0) + level.slice(1).toLowerCase()}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Sentence text
            </label>
            <textarea
              rows={3}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="e.g., Let me walk you through the main takeaway from our research."
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={savingSentence}>
              Save Sentence
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
