"use client";

import React from "react";
import { cn } from "@/lib/utils/cn";

export interface FilterOption<T extends string> {
  value: T;
  label: string;
}

export function FilterPills<T extends string>({
  options,
  value,
  onChange,
  accentActive = false,
  size = "md",
  className,
}: {
  options: Array<FilterOption<T>>;
  value: T;
  onChange: (next: T) => void;
  accentActive?: boolean;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "font-medium transition-colors cursor-pointer",
              size === "sm" ? "rounded-md px-2.5 py-1 text-xs" : "rounded-lg px-3 py-1.5 text-xs",
              active
                ? accentActive
                  ? "bg-blue-600 text-white"
                  : "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
