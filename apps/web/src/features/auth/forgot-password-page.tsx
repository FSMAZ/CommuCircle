"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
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

  return (
    <AuthShell
      title="Forgot password"
      subtitle="We’ll send a short code if that email is on file."
    >
      {status === "sent" ? (
        <motion.div
          className="flex flex-col gap-5 text-center"
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <p className="text-[15px] text-[var(--color-fg-muted)]">{message}</p>
          <Button asChild size="lg" className="w-full">
            <Link
              href={`${routes.resetPassword}?email=${encodeURIComponent(email)}`}
            >
              Enter reset code
            </Link>
          </Button>
        </motion.div>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
          <div>
            <AuthLabel htmlFor="email">Email</AuthLabel>
            <AuthInput
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="name@company.com"
              disabled={status === "loading"}
            />
          </div>
          {status === "error" && message ? (
            <p className="text-[13px] text-[var(--color-danger)]" role="alert">
              {message}
            </p>
          ) : null}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={status === "loading"}
          >
            {status === "loading" ? "Sending…" : "Send code"}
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
      )}
    </AuthShell>
  );
}
