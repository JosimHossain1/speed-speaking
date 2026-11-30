"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Mic, Repeat, Zap } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { InteractiveDemo } from "@/components/landing/InteractiveDemo";
import { Button } from "@/components/ui/Button";
import { TopicCard } from "@/components/topics/TopicCard";
import { topicsApi } from "@/lib/api/services";
import type { Topic } from "@/types";

const FALLBACK_TOPICS: Array<
  Pick<Topic, "slug" | "name" | "description" | "icon" | "sentenceCount">
> = [
  { slug: "daily-life", name: "Daily Life", description: "", icon: "Sun", sentenceCount: 10 },
  { slug: "communication", name: "Communication", description: "", icon: "MessageSquare", sentenceCount: 10 },
  { slug: "business-career", name: "Business & Career", description: "", icon: "Briefcase", sentenceCount: 10 },
  { slug: "articulation-drills", name: "Articulation & Clarity", description: "", icon: "AudioWaveform", sentenceCount: 10 },
  { slug: "real-life-scenarios", name: "Real-Life Scenarios", description: "", icon: "BriefcaseBusiness", sentenceCount: 10 },
  { slug: "public-speaking", name: "Public Speaking", description: "", icon: "Mic", sentenceCount: 10 },
];

export default function LandingPage() {
  const [topics, setTopics] = useState(FALLBACK_TOPICS);

  useEffect(() => {
    topicsApi
      .list()
      .then((data) => {
        if (data.length > 0) setTopics(data.slice(0, 6));
      })
      .catch(() => {});
  }, []);

  return (
    <AppShell>
      {/* Clean Hero */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight leading-[1.08] text-zinc-900 dark:text-zinc-50">
              Speak English faster, without hesitation.
            </h1>

            <p className="text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
              Repeat one sentence aloud as each round trims 200ms off the beat —
              building real spoken reflex.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/practice/setup">
                <Button size="lg">
                  Start Free
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/practice/quick-response">
                <Button size="lg" variant="outline">
                  Quick Drill
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <InteractiveDemo />
          </div>
        </div>
      </section>

      {/* Compact 3-Step Flow */}
      <section className="border-y border-zinc-200/70 dark:border-zinc-800/70 bg-white dark:bg-zinc-900/30">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-3 gap-8">
          <div className="space-y-1.5">
            <Repeat className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Progressive Speed
            </h2>
            <p className="text-xs leading-relaxed text-zinc-500">
              2000ms → 1800ms → … → 200ms loop until you stop.
            </p>
          </div>
          <div className="space-y-1.5">
            <Mic className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Voice Pulse &amp; Replay
            </h2>
            <p className="text-xs leading-relaxed text-zinc-500">
              Compare your Round 1 voice directly against your fastest round.
            </p>
          </div>
          <div className="space-y-1.5">
            <Zap className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Zero-Translation Drills
            </h2>
            <p className="text-xs leading-relaxed text-zinc-500">
              Phrase chunks, blind recall, and spontaneous 15s prompts.
            </p>
          </div>
        </div>
      </section>

      {/* Clean Topics Grid */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 py-14 sm:py-20 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
            12 Real-World Topics
          </h2>
          <Link
            href="/topics"
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            View all →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {topics.map((topic) => (
            <TopicCard key={topic.slug} topic={topic} compact />
          ))}
        </div>
      </section>
    </AppShell>
  );
}
