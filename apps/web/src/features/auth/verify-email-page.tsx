"use client";

import { ArrowRight, Check, MailOpen, RotateCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import {
  AuthIconHero,
  OtpBoxes,
  authPill,
  useCountdown,
} from "@/components/auth/auth-art";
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
  const timer = useCountdown(45);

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
      title="Check your inbox"
      subtitle="We've sent a 6-digit code to your email. Pop it in below and you're through."
      hero={<AuthIconHero icon={MailOpen} corner={Check} />}
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
        {hint ? (
          <p className="-mt-2 text-center text-[13px] font-medium text-[var(--cc-color-3)]">
            {hint}
          </p>
        ) : null}

        {devCode ? (
          <div className="rounded-[18px] border border-dashed border-[color-mix(in_srgb,var(--cc-color-3)_45%,transparent)] bg-[color-mix(in_srgb,var(--cc-color-2)_12%,transparent)] px-4 py-3 text-center">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-[var(--cc-color-3)] uppercase">
              Local test code
            </p>
            <p className="mt-1 text-[12.5px] text-[var(--color-fg-muted)]">
              Email isn&apos;t connected yet, so we&apos;ve filled it in for
              you.
            </p>
          </div>
        ) : null}

        <div>
          <label
            htmlFor="otp"
            className="mb-2 block text-center text-[12px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase"
          >
            Verification code
          </label>
          <OtpBoxes
            id="otp"
            name="otp"
            value={otp}
            onChange={setOtp}
            disabled={status === "loading"}
            invalid={status === "error"}
          />
        </div>

        {error ? (
          <p
            className="text-center text-[13px] text-[var(--color-danger)]"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          className={authPill}
          disabled={status === "loading"}
        >
          {status === "loading" ? "Checking…" : "Verify and continue"}
          {status === "loading" ? null : (
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          )}
        </button>

        <p className="text-center text-[13.5px] text-[var(--color-fg-muted)]">
          Didn&apos;t get it?{" "}
          {timer.left > 0 ? (
            <span className="font-medium text-[var(--color-fg-secondary)] tabular-nums">
              Resend in {timer.label}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                timer.restart();
                void resend();
              }}
              className="inline-flex items-center gap-1 font-semibold text-[var(--cc-color-3)] transition-colors hover:text-[var(--cc-color-1)]"
            >
              <RotateCw className="size-3.5" />
              Send a new code
            </button>
          )}
        </p>
        <p className="-mt-2 text-center text-[12.5px] text-[var(--color-fg-muted)]">
          Check spam too, it sometimes lands there.{" "}
          <Link
            href={routes.signIn}
            className="font-medium text-[var(--cc-color-1)] underline-offset-4 hover:underline"
          >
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
