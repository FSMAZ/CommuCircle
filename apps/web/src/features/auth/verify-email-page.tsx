"use client";

import { Button } from "@commucircle/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthGate } from "@/features/auth/auth-gate";
import {
  confirmEmailVerification,
  requestEmailVerification,
} from "@/features/auth/api";
import { pathAfterAuth } from "@/features/auth/session";
import { routes } from "@/constants/routes";
import { ApiError } from "@/services/api/client";

function VerifyEmailForm() {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [hint, setHint] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void requestEmailVerification()
      .then((res) => {
        setHint(res.hint ?? `Code sent to ${res.destinationMasked}`);
        if (res.devCode) {
          setDevCode(res.devCode);
          setOtp(res.devCode);
        }
      })
      .catch(() => {
        setHint("Enter the code from your email, or use the local test code.");
      });
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = otp.trim();
    if (!/^\d{6}$/.test(code)) {
      setStatus("error");
      setError("Enter the 6-digit code.");
      return;
    }
    setStatus("loading");
    setError(null);
    try {
      const me = await confirmEmailVerification(code);
      router.replace(pathAfterAuth(me));
    } catch (err) {
      setStatus("error");
      setError(err instanceof ApiError ? err.message : "Invalid code.");
    }
  }

  async function resend() {
    setError(null);
    try {
      const res = await requestEmailVerification();
      setHint(res.hint ?? `New code sent to ${res.destinationMasked}`);
      if (res.devCode) {
        setDevCode(res.devCode);
        setOtp(res.devCode);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t resend.");
    }
  }

  return (
    <AuthShell
      premium
      title="Verify your email"
      subtitle="A short code keeps your circle yours."
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
        {hint ? (
          <p className="text-center text-[13px] text-[var(--color-fg-muted)]">
            {hint}
          </p>
        ) : null}

        {devCode ? (
          <div className="rounded-[18px] bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] px-4 py-3 text-center">
            <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-[var(--color-brand)]">
              Local test code
            </p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-[1.75rem] font-semibold tracking-[0.2em] text-[var(--color-fg)]">
              {devCode}
            </p>
            <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
              Email isn’t connected yet. This code is already filled in.
            </p>
          </div>
        ) : null}

        <div>
          <AuthLabel htmlFor="otp">Verification code</AuthLabel>
          <AuthInput
            id="otp"
            name="otp"
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="6-digit code"
            maxLength={6}
            required
            disabled={status === "loading"}
          />
        </div>
        {error ? (
          <p className="text-[13px] text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="w-full" disabled={status === "loading"}>
          {status === "loading" ? "Checking…" : "Continue"}
        </Button>
        <button
          type="button"
          onClick={() => void resend()}
          className="text-center text-[13px] text-[var(--color-fg-muted)] transition-opacity hover:opacity-70"
        >
          Resend code
        </button>
        <p className="text-center text-[13px] text-[var(--color-fg-muted)]">
          <Link href={routes.signIn} className="text-[var(--color-fg)]">
            Use a different account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  return (
    <AuthGate expectStep="verify_email">
      <VerifyEmailForm />
    </AuthGate>
  );
}
