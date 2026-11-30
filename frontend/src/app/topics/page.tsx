"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { TopicCard } from "@/components/topics/TopicCard";
import { CustomSentenceModal } from "@/components/topics/CustomSentenceModal";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FilterPills } from "@/components/ui/FilterPills";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";
import { topicsApi } from "@/lib/api/services";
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
  const [modalOpen, setModalOpen] = useState(false);

  const loadTopics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await topicsApi.list({
        search: search.trim() || undefined,
        difficulty: difficulty === "ALL" ? undefined : difficulty,
      });
      setTopics(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to load topics. Please verify the backend API is running."
      );
    } finally {
      setLoading(false);
    }
  }, [search, difficulty]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTopics();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadTopics]);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <PageHeader
          eyebrow="Topic Library"
          title="Choose a speaking domain"
          description="Every topic includes curated, natural English sentences across Beginner, Intermediate, and Advanced lengths."
          action={
            user ? (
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
            )
          }
        />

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

          <FilterPills
            options={DIFFICULTY_OPTIONS}
            value={difficulty}
            onChange={setDifficulty}
          />
        </div>

        {error ? (
          <div className="space-y-3">
            <Alert variant="error">{error}</Alert>
            <Button variant="outline" size="sm" onClick={() => void loadTopics()}>
              Retry
            </Button>
          </div>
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
              <TopicCard key={topic.id} topic={topic} />
            ))}
          </div>
        )}
      </div>

      <CustomSentenceModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        topics={topics}
        onCreated={loadTopics}
      />
    </AppShell>
  );
}
