import React from "react";
import { cn } from "@/lib/utils/cn";
import type { Difficulty } from "@/types";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "beginner" | "intermediate" | "advanced" | "accent" | "subtle";
}

export function Badge({
  className,
  variant = "default",
  children,
  ...props
}: BadgeProps) {
  const styles = {
    default:
      "bg-zinc-100 text-zinc-700 border-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
    subtle:
      "bg-zinc-50 text-zinc-600 border-zinc-200/60 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800",
    accent:
      "bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-900",
    beginner:
      "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900",
    intermediate:
      "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900",
    advanced:
      "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900",
  }[variant];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight",
        styles,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function DifficultyBadge({
  difficulty,
  className,
}: {
  difficulty: Difficulty;
  className?: string;
}) {
  const variant =
    difficulty === "BEGINNER"
      ? "beginner"
      : difficulty === "INTERMEDIATE"
        ? "intermediate"
        : "advanced";

  const label =
    difficulty === "BEGINNER"
      ? "Beginner"
      : difficulty === "INTERMEDIATE"
        ? "Intermediate"
        : "Advanced";

  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}
