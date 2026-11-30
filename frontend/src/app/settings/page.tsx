"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Monitor, Moon, Sun, User as UserIcon } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { SpeedProfileSelector } from "@/components/practice/SpeedProfileSelector";
import { SpeedParametersForm } from "@/components/practice/SpeedParametersForm";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { settingsApi } from "@/lib/api/services";
import { useAuthStore } from "@/store/authStore";
import { useThemeStore } from "@/store/themeStore";
import { usePracticeStore } from "@/store/practiceStore";
import { SPEED_PROFILES } from "@/lib/speed-engine";
import { ApiError } from "@/lib/api/client";
import type { Difficulty, ThemePreference } from "@/types";

export default function SettingsPage() {
  const { user, isInitialized, updateUserSettingsInStore } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const { config, setConfig } = usePracticeStore();

  const [defaultDifficulty, setDefaultDifficulty] = useState<Difficulty>(
    config.difficulty
  );
  const [preferredInitialDurationMs, setPreferredInitialDurationMs] =
    useState<number>(config.initialDurationMs);
  const [speedReductionMs, setSpeedReductionMs] = useState<number>(
    config.reductionMs
  );
  const [minDurationMs, setMinDurationMs] = useState<number>(
    config.minDurationMs
  );
  const [maxRounds, setMaxRounds] = useState<number>(config.maxRounds);
  const [selectedTheme, setSelectedTheme] = useState<ThemePreference>(theme);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!isInitialized || !user) return;
    settingsApi
      .get()
      .then((s) => {
        setDefaultDifficulty(s.defaultDifficulty);
        setPreferredInitialDurationMs(s.preferredInitialDurationMs);
        setSpeedReductionMs(s.speedReductionMs);
        setMinDurationMs(s.minDurationMs);
        setMaxRounds(s.maxRounds);
        setSelectedTheme(s.theme);
      })
      .catch(() => {});
  }, [user, isInitialized]);

  const applyPreset = (level: Difficulty) => {
    const p = SPEED_PROFILES[level];
    setDefaultDifficulty(level);
    setPreferredInitialDurationMs(p.initialDurationMs);
    setSpeedReductionMs(p.reductionMs);
    setMinDurationMs(p.minDurationMs);
    setMaxRounds(p.maxRounds);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);

    if (minDurationMs > preferredInitialDurationMs) {
      setError("Minimum word duration cannot be greater than initial speed.");
      return;
    }

    setTheme(selectedTheme);
    setConfig({
      difficulty: defaultDifficulty,
      initialDurationMs: preferredInitialDurationMs,
      reductionMs: speedReductionMs,
      minDurationMs,
      maxRounds,
    });

    if (!user) {
      setSavedNotice("Preferences saved locally in your browser.");
      return;
    }

    setSaving(true);
    try {
      const updated = await settingsApi.update({
        defaultDifficulty,
        preferredInitialDurationMs,
        speedReductionMs,
        minDurationMs,
        maxRounds,
        theme: selectedTheme,
      });
      updateUserSettingsInStore(updated);
      setSavedNotice("Settings saved to your account.");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to save settings right now."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <PageHeader
          eyebrow="Preferences"
          title="Practice & Workspace Settings"
          description="Customize your default progressive speed profile, appearance, and account preferences."
        />

        <form onSubmit={handleSave} className="space-y-6">
          {error && <Alert variant="error">{error}</Alert>}
          {savedNotice && <Alert variant="success">{savedNotice}</Alert>}

          <Card className="p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Default Speed Engine Configuration
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Pre-fills every new session setup with your preferred starting
                pace and step-down interval.
              </p>
            </div>

            <SpeedProfileSelector
              value={defaultDifficulty}
              onSelect={applyPreset}
            />

            <SpeedParametersForm
              values={{
                initialDurationMs: preferredInitialDurationMs,
                reductionMs: speedReductionMs,
                minDurationMs,
                maxRounds,
              }}
              onChange={(patch) => {
                if (patch.initialDurationMs !== undefined)
                  setPreferredInitialDurationMs(patch.initialDurationMs);
                if (patch.reductionMs !== undefined)
                  setSpeedReductionMs(patch.reductionMs);
                if (patch.minDurationMs !== undefined)
                  setMinDurationMs(patch.minDurationMs);
                if (patch.maxRounds !== undefined) setMaxRounds(patch.maxRounds);
              }}
            />
          </Card>

          <Card className="p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Appearance
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Choose the dashboard theme. Active full-screen practice always
                uses a high-contrast distraction-free dark stage.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { id: "LIGHT", label: "Light", icon: Sun },
                  { id: "DARK", label: "Dark", icon: Moon },
                  { id: "SYSTEM", label: "System", icon: Monitor },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = selectedTheme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSelectedTheme(opt.id);
                      setTheme(opt.id);
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                        : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                <UserIcon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {user ? user.name : "Guest Session"}
                </h2>
                <p className="text-xs text-zinc-500">
                  {user
                    ? user.email
                    : "Sign in to sync settings across devices."}
                </p>
              </div>
            </div>

            {user ? (
              <Link href="/profile">
                <Button type="button" variant="outline" size="sm">
                  Manage Profile & Password
                </Button>
              </Link>
            ) : (
              <Link href="/auth/login">
                <Button type="button" variant="outline" size="sm">
                  Sign In
                </Button>
              </Link>
            )}
          </Card>

          <div className="flex justify-end">
            <Button type="submit" size="lg" isLoading={saving}>
              Save Preferences
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
