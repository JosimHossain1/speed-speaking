"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Gauge,
  Mic,
  Repeat,
  Sparkles,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { InteractiveDemo } from "@/components/landing/InteractiveDemo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TopicIcon } from "@/components/ui/TopicIcon";
import { topicsApi } from "@/lib/api/services";
import type { Topic } from "@/types";

const FALLBACK_TOPICS: Array<Pick<Topic, "slug" | "name" | "description" | "icon" | "sentenceCount">> = [
  { slug: "daily-life", name: "Daily Life", description: "Everyday routines, plans, and natural expressions.", icon: "Sun", sentenceCount: 10 },
  { slug: "communication", name: "Communication", description: "Clarifying ideas, active listening, and diplomacy.", icon: "MessageSquare", sentenceCount: 10 },
  { slug: "business-career", name: "Business & Career", description: "Meetings, interviews, and confident workplace updates.", icon: "Briefcase", sentenceCount: 10 },
  { slug: "technology", name: "Technology", description: "Product workflows, engineering, and clear explanations.", icon: "Cpu", sentenceCount: 10 },
  { slug: "travel", name: "Travel", description: "Navigating airports, new cities, and travel stories.", icon: "Compass", sentenceCount: 10 },
  { slug: "public-speaking", name: "Public Speaking", description: "Vocal pacing, storytelling, and crisp articulation.", icon: "Mic", sentenceCount: 10 },
];

const BENEFITS = [
  {
    icon: Zap,
    title: "Faster Word Recognition",
    description:
      "Train your eyes and voice to connect instantaneously without stalling between syllables.",
  },
  {
    icon: Clock,
    title: "Less Verbal Hesitation",
    description:
      "Repeating one sentence across accelerating rounds replaces filler pauses with steady flow.",
  },
  {
    icon: Mic,
    title: "Crisp Articulation Under Pace",
    description:
      "Small 10ms to 100ms step-downs challenge clarity gently so your pronunciation stays sharp.",
  },
  {
    icon: Gauge,
    title: "Natural Speaking Rhythm",
    description:
      "Develop an internal cadence that carries over to real conversations, calls, and talks.",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Choose a topic & sentence",
    description:
      "Pick a real-world English sentence from 10 practical topics or type your own custom phrase.",
  },
  {
    number: "02",
    title: "Speak each word aloud on beat",
    description:
      "Words appear centered one at a time in a distraction-free dark stage at your starting pace, such as 2000 ms.",
  },
  {
    number: "03",
    title: "Accelerate round by round",
    description:
      "The exact same sentence repeats automatically as the display interval drops (2000ms → 1900ms → 1800ms…) until your target floor.",
  },
];

export default function LandingPage() {
  const [topics, setTopics] = useState<
    Array<Pick<Topic, "slug" | "name" | "description" | "icon" | "sentenceCount">>
  >(FALLBACK_TOPICS);

  useEffect(() => {
    topicsApi
      .list()
      .then((data) => {
        if (data.length > 0) {
          setTopics(data.slice(0, 6));
        }
      })
      .catch(() => {
        // Fallback preview already rendered
      });
  }, []);

  return (
    <AppShell>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">
              <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              Progressive Speed-Based Speaking Practice
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-medium tracking-tight leading-[1.08] text-zinc-900 dark:text-zinc-50">
              Speak English faster, with calm, deliberate rhythm.
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-zinc-600 dark:text-zinc-400 max-w-xl">
              Master one real sentence at a time. Each word appears solo on
              screen while every completed round trims milliseconds off the
              interval — eliminating hesitation and building effortless fluency.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/practice/setup">
                <Button size="lg">
                  Start Practicing Free
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/topics">
                <Button size="lg" variant="outline">
                  Explore 10 Topics
                </Button>
              </Link>
            </div>

            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              No account required to practice. Sign up anytime to save sessions,
              best speeds, and custom sentences.
            </p>
          </div>

          <div className="lg:col-span-6">
            <InteractiveDemo />
          </div>
        </div>
      </section>

      {/* Method Strip */}
      <section className="border-y border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/40">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-16">
          <div className="max-w-2xl space-y-2 mb-10">
            <p className="font-mono text-xs uppercase tracking-widest text-blue-600 dark:text-blue-400">
              The Cadence Method
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
              Same sentence. Shorter interval. Measurable fluency.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { round: "Round 1", ms: "2000 ms", note: "Establish clear pronunciation & comfort" },
              { round: "Round 2", ms: "1900 ms", note: "Trim initial hesitation between words" },
              { round: "Round 3", ms: "1800 ms", note: "Lock into conversational phrasing" },
              { round: "Round 4+", ms: "1700 ms →", note: "Push response reflexes smoothly toward your floor" },
            ].map((item, idx) => (
              <div
                key={item.round}
                className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-[#fafaf9] dark:bg-zinc-950/70 p-5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {item.round}
                  </span>
                  <Repeat className="h-3.5 w-3.5 text-zinc-400" />
                </div>
                <p className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                  {item.ms}
                </p>
                <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {item.note}
                </p>
                <div className="pt-2">
                  <div className="h-1 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-zinc-900 dark:bg-zinc-100 rounded-full"
                      style={{ width: `${100 - idx * 18}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-2xl space-y-2 mb-12">
          <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
            Why It Works
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
            Built for spoken reflex, not passive flashcards.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {BENEFITS.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <Card key={benefit.title} className="p-6 sm:p-7 flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    {benefit.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {benefit.description}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/40">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <div className="max-w-2xl space-y-2 mb-12">
            <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
              How It Works
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
              Three focused steps to a sharper voice.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {STEPS.map((step) => (
              <div key={step.number} className="space-y-3">
                <span className="inline-block font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                  {step.number}
                </span>
                <h3 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Topic Preview */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
              Curated Library
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
              Natural English across 10 real-world topics.
            </h2>
          </div>
          <Link href="/topics">
            <Button variant="outline">
              View all topics
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {topics.map((topic) => (
            <Link
              key={topic.slug}
              href={`/practice/setup?topic=${topic.slug}`}
              className="group"
            >
              <Card className="p-6 h-full transition-all duration-150 hover:border-zinc-400 dark:hover:border-zinc-600 hover:-translate-y-0.5">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 group-hover:bg-zinc-900 group-hover:text-white dark:group-hover:bg-zinc-100 dark:group-hover:text-zinc-950 transition-colors">
                    <TopicIcon name={topic.icon} className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs text-zinc-500">
                    {topic.sentenceCount} sentences
                  </span>
                </div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {topic.name}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {topic.description}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-20">
        <div className="rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-white px-6 py-14 sm:px-12 sm:py-16 text-center space-y-5">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">
            Ready in 10 seconds
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl font-medium tracking-tight max-w-2xl mx-auto">
            Hear your own speaking pace transform in a single session.
          </h2>
          <p className="text-sm sm:text-base text-zinc-400 max-w-lg mx-auto">
            Jump straight into full-screen practice as a guest, or create a free
            account to track your fastest intervals over time.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/practice/setup">
              <Button
                size="lg"
                className="bg-white text-zinc-950 hover:bg-zinc-200 dark:bg-white dark:text-zinc-950"
              >
                Start a Session Now
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/auth/signup">
              <Button
                size="lg"
                variant="outline"
                className="border-zinc-700 bg-transparent text-white hover:bg-zinc-900"
              >
                Create Free Account
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
