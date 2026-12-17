"use client";

import { Button } from "@commucircle/ui";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";

import {
  AuthInput,
  AuthLabel,
  AuthPasswordInput,
} from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import { resetPassword } from "@/features/auth/api";
import { routes } from "@/constants/routes";
import { ApiError } from "@/services/api/client";

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const presetEmail = params.get("email") ?? "";
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const otp = String(data.get("otp") ?? "").trim();
    const newPassword = String(data.get("password") ?? "");

    if (!email || !otp || newPassword.length < 8) {
      setStatus("error");
      setError("Check email, code, and a password of 8+ characters.");
      return;
    }

    setStatus("loading");
    try {
      await resetPassword({ email, otp, newPassword });
      router.replace(routes.signIn);
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof ApiError ? err.message : "Couldn’t reset password.",
      );
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <div>
        <AuthLabel htmlFor="email">Email</AuthLabel>
        <AuthInput
          id="email"
          name="email"
          type="email"
          defaultValue={presetEmail}
          required
          disabled={status === "loading"}
        />
      </div>
      <div>
        <AuthLabel htmlFor="otp">Reset code</AuthLabel>
        <AuthInput
          id="otp"
          name="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="6-digit code"
          required
          disabled={status === "loading"}
        />
      </div>
      <div>
        <AuthLabel htmlFor="password">New password</AuthLabel>
        <AuthPasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          required
          disabled={status === "loading"}
        />
      </div>
      {error ? (
        <p className="text-[13px] text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={status === "loading"}
      >
        {status === "loading" ? "Updating…" : "Update password"}
      </Button>
      <p className="text-center text-[13px] text-[var(--color-fg-muted)]">
        <Link
          href={routes.signIn}
          className="inline-flex min-h-11 items-center text-[var(--color-fg)]"
        >
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordPage() {
  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Enter the code from your email, then set something you’ll remember."
    >
      <Suspense
        fallback={
          <p className="text-[15px] text-[var(--color-fg-muted)]">Loading…</p>
        }
      >
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
