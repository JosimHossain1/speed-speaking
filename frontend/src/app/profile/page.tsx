"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Settings, Shield, User as UserIcon } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthRequiredState } from "@/components/auth/AuthRequiredState";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAuthStore } from "@/store/authStore";
import { authApi } from "@/lib/api/services";
import { ApiError } from "@/lib/api/client";

export default function ProfilePage() {
  const router = useRouter();
  const { user, isInitialized, setUser, logout } = useAuthStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    setSaving(true);

    try {
      const updated = await authApi.updateProfile({
        name: name.trim(),
        email: email.trim(),
        ...(newPassword ? { currentPassword, newPassword } : {}),
      });
      setUser(updated);
      setCurrentPassword("");
      setNewPassword("");
      setSavedMsg("Profile updated successfully.");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to update profile right now."
      );
    } finally {
      setSaving(false);
    }
  };

  if (isInitialized && !user) {
    return (
      <AuthRequiredState
        icon={<UserIcon className="h-5 w-5" />}
        title="Sign in to manage your profile"
        description="Guest mode lets you practice freely, while an account saves your settings, sessions, and profile."
      />
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <PageHeader
          eyebrow="Account"
          title="Profile & Security"
          description="Manage your personal details and password."
          action={
            <Link href="/settings">
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4" />
                Practice Settings
              </Button>
            </Link>
          }
        />

        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSave} className="space-y-6">
            {error && <Alert variant="error">{error}</Alert>}
            {savedMsg && <Alert variant="success">{savedMsg}</Alert>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Display name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                label="Email address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                <Shield className="h-4 w-4 text-zinc-500" />
                Change Password (optional)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Current password"
                  type="password"
                  placeholder="Required to change password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
                <Input
                  label="New password"
                  type="password"
                  placeholder="8+ chars with letter & number"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  await logout();
                  router.push("/");
                }}
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
              <Button type="submit" isLoading={saving}>
                Save Changes
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
