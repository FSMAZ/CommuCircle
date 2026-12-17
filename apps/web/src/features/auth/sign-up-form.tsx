"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import {
  AuthInput,
  AuthLabel,
  AuthPasswordInput,
} from "@/components/auth/auth-field";
import { ConsentCheckboxes } from "@/components/auth/consent-checkboxes";
import { GoogleAuthButton } from "@/features/auth/google-button";
import { googleAuth, registerAccount } from "@/features/auth/api";
import {
  getDeviceHint,
  pathAfterAuth,
  safeReturnPath,
} from "@/features/auth/session";
import { routes } from "@/constants/routes";
import { ApiError } from "@/services/api/client";

type Status = "idle" | "loading" | "error";

const ease = [0.22, 1, 0.36, 1] as const;

const list = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.06, delayChildren: 0.05 },
  },
};

const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease } },
};

export function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = safeReturnPath(searchParams.get("next"));
  const reduce = useReducedMotion();
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);

  useEffect(() => {
    if (!acceptTerms || !acceptPrivacy) return;
    if (error !== "Please accept the Terms and Privacy Policy.") return;
    setError(null);
    setStatus("idle");
  }, [acceptPrivacy, acceptTerms, error]);

  async function finish(me: Awaited<ReturnType<typeof registerAccount>>["me"]) {
    router.replace(pathAfterAuth(me, returnTo));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const data = new FormData(event.currentTarget);
    const displayName = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");

    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (displayName.trim().length < 2) {
      setStatus("error");
      setError("Please enter your full name.");
      return;
    }
    if (!emailOk) {
      setStatus("error");
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setStatus("error");
      setError("Password must be at least 8 characters.");
      return;
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setStatus("error");
      setError("Password needs at least one letter and one number.");
      return;
    }
    if (!acceptTerms || !acceptPrivacy) {
      setStatus("error");
      setError("Please accept the Terms and Privacy Policy.");
      return;
    }

    setStatus("loading");
    try {
      const session = await registerAccount({
        email,
        password,
        displayName,
        rememberMe: true,
        device: getDeviceHint(),
        acceptTerms,
        acceptPrivacy,
      });
      await finish(session.me);
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof ApiError ? err.message : "Couldn’t create your account.",
      );
    }
  }

  async function onGoogle(idToken: string) {
    if (!acceptTerms || !acceptPrivacy) {
      setStatus("error");
      setError("Please accept the Terms and Privacy Policy.");
      throw new Error("Please accept the Terms and Privacy Policy.");
    }
    setError(null);
    setStatus("loading");
    try {
      const session = await googleAuth({
        idToken,
        rememberMe: true,
        device: getDeviceHint(),
        acceptTerms,
        acceptPrivacy,
      });
      await finish(session.me);
    } catch (err) {
      setStatus("error");
      const message =
        err instanceof ApiError ? err.message : "Google sign-up didn’t work.";
      setError(message);
      throw err instanceof Error ? err : new Error(message);
    }
  }

  return (
    <motion.form
      onSubmit={onSubmit}
      noValidate
      className="flex w-full flex-col gap-5"
      variants={reduce ? undefined : list}
      initial={reduce ? false : "hidden"}
      animate="show"
    >
      <motion.div variants={reduce ? undefined : item}>
        <ConsentCheckboxes
          terms={acceptTerms}
          privacy={acceptPrivacy}
          onTerms={setAcceptTerms}
          onPrivacy={setAcceptPrivacy}
          disabled={status === "loading"}
        />
      </motion.div>

      <motion.div variants={reduce ? undefined : item}>
        <GoogleAuthButton
          onCredential={onGoogle}
          label="Continue with Google"
          disabled={status === "loading"}
          resetSignal={acceptTerms && acceptPrivacy}
        />
        <p className="mt-2 text-center text-[12px] leading-relaxed text-[var(--color-fg-muted)]">
          Google uses the name and email on that account. A password is not
          required.
        </p>
      </motion.div>

      <motion.div
        variants={reduce ? undefined : item}
        className="flex items-center gap-3"
      >
        <div className="h-px flex-1 bg-[color-mix(in_srgb,var(--color-fg)_10%,transparent)]" />
        <span className="text-[12px] text-[var(--color-fg-muted)]">
          or use a password
        </span>
        <div className="h-px flex-1 bg-[color-mix(in_srgb,var(--color-fg)_10%,transparent)]" />
      </motion.div>

      <motion.div variants={reduce ? undefined : item}>
        <AuthLabel htmlFor="name">Name</AuthLabel>
        <AuthInput
          id="name"
          name="name"
          autoComplete="name"
          required
          placeholder="Your name"
          disabled={status === "loading"}
        />
      </motion.div>

      <motion.div variants={reduce ? undefined : item}>
        <AuthLabel htmlFor="email">Email</AuthLabel>
        <AuthInput
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          required
          placeholder="name@company.com"
          disabled={status === "loading"}
        />
      </motion.div>

      <motion.div variants={reduce ? undefined : item}>
        <AuthLabel htmlFor="password">Password</AuthLabel>
        <AuthPasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          required
          placeholder="At least 8 characters"
          disabled={status === "loading"}
        />
      </motion.div>

      {error ? (
        <motion.p
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-[13px] text-[var(--color-danger)]"
          role="alert"
        >
          {error}
        </motion.p>
      ) : null}

      <motion.div variants={reduce ? undefined : item}>
        <Button
          type="submit"
          size="lg"
          className="mt-1 w-full transition-transform duration-200 hover:scale-[1.015] active:scale-[0.985]"
          disabled={status === "loading"}
        >
          {status === "loading" ? "Creating…" : "Create account"}
        </Button>
      </motion.div>

      <motion.p
        variants={reduce ? undefined : item}
        className="pt-1 text-center text-[13px] text-[var(--color-fg-muted)]"
      >
        Already have an account?{" "}
        <Link
          href={
            returnTo
              ? `${routes.signIn}?next=${encodeURIComponent(returnTo)}`
              : routes.signIn
          }
          className="font-medium text-[var(--color-brand)] underline-offset-4 transition-opacity hover:underline hover:opacity-80"
        >
          Sign in
        </Link>
      </motion.p>
    </motion.form>
  );
}
