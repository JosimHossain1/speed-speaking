"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { authApi } from "@/lib/api/services";
import { ApiError } from "@/lib/api/client";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [devToken, setDevToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      setMessage(res.message);
      if (res.devResetToken) {
        setDevToken(res.devResetToken);
        setToken(res.devResetToken);
      }
      setStep("reset");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to process password reset request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    setSubmitting(true);
    try {
      await authApi.resetPassword(token.trim(), newPassword);
      setStep("done");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to reset password. Check your token and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-md px-4 py-16 sm:py-24">
        <div className="mb-6">
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to sign in
          </Link>
        </div>

        <Card className="p-6 sm:p-8 space-y-5">
          {step === "done" ? (
            <div className="text-center space-y-4 py-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h1 className="font-serif text-2xl font-medium text-zinc-900 dark:text-zinc-50">
                Password updated
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Your password has been reset cleanly. You can sign in now with your new credentials.
              </p>
              <Link href="/auth/login" className="block pt-2">
                <Button className="w-full">Go to Sign In</Button>
              </Link>
            </div>
          ) : step === "request" ? (
            <>
              <div className="space-y-1.5">
                <h1 className="font-serif text-3xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
                  Reset password
                </h1>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Enter your account email and we will generate a password reset token.
                </p>
              </div>

              <form onSubmit={handleRequest} className="space-y-4">
                {error && (
                  <div className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                    {error}
                  </div>
                )}

                <Input
                  label="Email address"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                <Button type="submit" className="w-full" isLoading={submitting}>
                  Request Reset Token
                </Button>
              </form>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <h1 className="font-serif text-3xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
                  Set new password
                </h1>
                {message && (
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {message}
                  </p>
                )}
              </div>

              {devToken && (
                <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 p-3 text-xs text-blue-800 dark:text-blue-300 space-y-1">
                  <p className="font-semibold">Local development token ready:</p>
                  <p className="font-mono break-all">{devToken}</p>
                </div>
              )}

              <form onSubmit={handleReset} className="space-y-4">
                {error && (
                  <div className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                    {error}
                  </div>
                )}

                <Input
                  label="Reset token"
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  required
                />

                <Input
                  label="New password"
                  type="password"
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />

                <Button type="submit" className="w-full" isLoading={submitting}>
                  Update Password
                </Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
