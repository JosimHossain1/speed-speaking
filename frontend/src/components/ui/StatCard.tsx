import React from "react";
import { Card } from "./Card";
import { cn } from "@/lib/utils/cn";

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  accent?: boolean;
  className?: string;
}

export function StatCard({
  label,
  value,
  icon,
  accent = false,
  className,
}: StatCardProps) {
  return (
    <Card className={cn("p-5 space-y-1.5", className)}>
      <div className="flex items-center gap-1.5 text-xs text-zinc-500">
        {icon}
        <span>{label}</span>
      </div>
      <p
        className={cn(
          "font-mono text-2xl sm:text-3xl font-semibold",
          accent
            ? "text-blue-600 dark:text-blue-400"
            : "text-zinc-900 dark:text-zinc-50"
        )}
      >
        {value}
      </p>
    </Card>
  );
}
