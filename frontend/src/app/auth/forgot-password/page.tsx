"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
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
    if (
      newPassword.length < 8 ||
      !/[A-Za-z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setError(
        "New password must be at least 8 characters and include a letter and a number."
      );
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
    <AuthCardShell
      title={
        step === "done"
          ? "Password updated"
          : step === "request"
            ? "Reset password"
            : "Set new password"
      }
      subtitle={
        step === "request"
          ? "Enter your account email and we will generate a password reset token."
          : step === "reset"
            ? message ?? undefined
            : undefined
      }
      topSlot={
        <Link
          href="/auth/login"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to sign in
        </Link>
      }
    >
      {step === "done" ? (
        <div className="text-center space-y-4 py-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your password has been reset cleanly. You can sign in now with your
            new credentials.
          </p>
          <Link href="/auth/login" className="block pt-2">
            <Button className="w-full">Go to Sign In</Button>
          </Link>
        </div>
      ) : step === "request" ? (
        <form onSubmit={handleRequest} className="space-y-4">
          {error && <Alert variant="error">{error}</Alert>}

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
      ) : (
        <div className="space-y-4">
          {devToken && (
            <Alert variant="info">
              <p className="font-semibold">Local development token ready:</p>
              <p className="font-mono text-xs break-all mt-1">{devToken}</p>
            </Alert>
          )}

          <form onSubmit={handleReset} className="space-y-4">
            {error && <Alert variant="error">{error}</Alert>}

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
              placeholder="At least 8 characters with a number"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />

            <Button type="submit" className="w-full" isLoading={submitting}>
              Update Password
            </Button>
          </form>
        </div>
      )}
    </AuthCardShell>
  );
}
