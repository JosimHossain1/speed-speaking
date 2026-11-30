import React from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export function AuthRequiredState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <AppShell>
      <div className="mx-auto max-w-2xl px-4 py-20">
        <EmptyState
          icon={icon}
          title={title}
          description={description}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/auth/login">
                <Button>Sign In</Button>
              </Link>
              <Link href="/auth/signup">
                <Button variant="outline">Create Free Account</Button>
              </Link>
            </div>
          }
        />
      </div>
    </AppShell>
  );
}
