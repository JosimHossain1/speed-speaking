import React from "react";
import Link from "next/link";
import { Activity } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-zinc-200/80 dark:border-zinc-800/80 bg-[#fafaf9] dark:bg-[#0c0c0e]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950">
              <Activity className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Cadence
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Progressive speed-based speaking fluency trainer. Speak every word with natural rhythm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          <Link href="/topics" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
            Topics
          </Link>
          <Link href="/practice/setup" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
            Practice Setup
          </Link>
          <Link href="/dashboard" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
            Dashboard
          </Link>
          <Link href="/history" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
            History
          </Link>
          <Link href="/settings" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
            Settings
          </Link>
        </div>
      </div>
    </footer>
  );
}
