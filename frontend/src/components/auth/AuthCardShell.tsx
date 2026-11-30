import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";

export function AuthCardShell({
  title,
  subtitle,
  topSlot,
  footer,
  children,
}: {
  title: string;
  subtitle?: string;
  topSlot?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <AppShell>
      <div className="mx-auto max-w-md px-4 py-16 sm:py-24">
        {topSlot && <div className="mb-6">{topSlot}</div>}

        <div className="text-center mb-8 space-y-2">
          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {subtitle}
            </p>
          )}
        </div>

        <Card className="p-6 sm:p-8">
          {children}
          {footer && (
            <div className="mt-6 pt-6 border-t border-zinc-200 dark:border-zinc-800 space-y-3 text-center text-sm">
              {footer}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
