"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Check,
  KeyRound,
  LockKeyhole,
  Mail,
  MailCheck,
} from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
import { AuthIconHero, authPill } from "@/components/auth/auth-art";
import { AuthShell } from "@/components/auth/auth-shell";
import { forgotPassword } from "@/features/auth/api";
import { routes } from "@/constants/routes";
import { ApiError } from "@/services/api/client";

export function ForgotPasswordPage() {
  const reduce = useReducedMotion();
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">(
    "idle",
  );
  const [message, setMessage] = useState<string | null>(null);
  const [email, setEmail] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(
      new FormData(event.currentTarget).get("email") ?? "",
    ).trim();
    if (!value) {
      setStatus("error");
      setMessage("Enter your email.");
      return;
    }
    setEmail(value);
    setStatus("loading");
    try {
      const res = await forgotPassword(value);
      setMessage(res.message);
      setStatus("sent");
    } catch (err) {
      setStatus("error");
      setMessage(
        err instanceof ApiError ? err.message : "Something went wrong.",
      );
    }
  }

  const sent = status === "sent";

  return (
    <AuthShell
      title={sent ? "Code on its way" : "Forgot your password?"}
      subtitle={
        sent
          ? "If that email has an account with us, a reset code is heading there now."
          : "Happens to everyone. Tell us your email and we'll send a code to set a new one."
      }
      hero={
        <AuthIconHero
          key={sent ? "sent" : "ask"}
          icon={sent ? MailCheck : LockKeyhole}
          corner={sent ? Check : KeyRound}
        />
      }
    >
      {sent ? (
        <motion.div
          className="flex flex-col gap-4 text-center"
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {message ? (
            <p className="rounded-[16px] bg-[color-mix(in_srgb,var(--cc-color-2)_14%,transparent)] px-4 py-3 text-[13.5px] text-[var(--cc-color-1)]">
              {message}
            </p>
          ) : null}
          <Link
            href={`${routes.resetPassword}?email=${encodeURIComponent(email)}`}
            className={authPill}
          >
            I have the code
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <p className="text-[12.5px] text-[var(--color-fg-muted)]">
            Nothing after a few minutes? Check spam, or{" "}
            <button
              type="button"
              onClick={() => setStatus("idle")}
              className="font-semibold text-[var(--cc-color-3)] hover:text-[var(--cc-color-1)]"
            >
              try another email
            </button>
            .
          </p>
        </motion.div>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
          <div>
            <AuthLabel htmlFor="email">Email address</AuthLabel>
            <div className="relative">
              <Mail
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-[var(--color-fg-muted)]"
              />
              <AuthInput
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                defaultValue={email}
                placeholder="name@company.com"
                disabled={status === "loading"}
                className="pl-11"
              />
            </div>
          </div>
          {status === "error" && message ? (
            <p className="text-[13px] text-[var(--color-danger)]" role="alert">
              {message}
            </p>
          ) : null}
          <button
            type="submit"
            className={authPill}
            disabled={status === "loading"}
          >
            {status === "loading" ? "Sending…" : "Send me a code"}
            {status === "loading" ? null : (
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            )}
          </button>
          <p className="text-center text-[13.5px] text-[var(--color-fg-muted)]">
            Remembered it?{" "}
            <Link
              href={routes.signIn}
              className="inline-flex min-h-11 items-center font-semibold text-[var(--cc-color-1)] underline-offset-4 hover:underline"
            >
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
