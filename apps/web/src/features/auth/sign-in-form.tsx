"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import {
  AuthInput,
  AuthLabel,
  AuthPasswordInput,
} from "@/components/auth/auth-field";
import { GoogleAuthButton } from "@/features/auth/google-button";
import { googleAuth, loginAccount } from "@/features/auth/api";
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

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = safeReturnPath(searchParams.get("next"));
  const reduce = useReducedMotion();
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(true);

  async function finish(me: Awaited<ReturnType<typeof loginAccount>>["me"]) {
    router.replace(pathAfterAuth(me, returnTo));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");

    if (!email || !password) {
      setStatus("error");
      setError("Enter your email and password.");
      return;
    }

    setStatus("loading");
    try {
      const session = await loginAccount({
        email,
        password,
        rememberMe,
        device: getDeviceHint(),
      });
      await finish(session.me);
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof ApiError ? err.message : "Couldn’t sign in. Try again.",
      );
    }
  }

  async function onGoogle(idToken: string) {
    setError(null);
    setStatus("loading");
    try {
      const session = await googleAuth({
        idToken,
        rememberMe,
        device: getDeviceHint(),
      });
      await finish(session.me);
    } catch (err) {
      setStatus("error");
      const message =
        err instanceof ApiError ? err.message : "Google sign-in didn’t work.";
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
        <GoogleAuthButton
          onCredential={onGoogle}
          disabled={status === "loading"}
        />
      </motion.div>

      <motion.div
        variants={reduce ? undefined : item}
        className="flex items-center gap-3"
      >
        <div className="h-px flex-1 bg-[color-mix(in_srgb,var(--color-fg)_10%,transparent)]" />
        <span className="text-[12px] text-[var(--color-fg-muted)]">or</span>
        <div className="h-px flex-1 bg-[color-mix(in_srgb,var(--color-fg)_10%,transparent)]" />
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
        <div className="mb-2 flex items-baseline justify-between">
          <AuthLabel htmlFor="password" className="mb-0">
            Password
          </AuthLabel>
          <Link
            href={routes.forgotPassword}
            className="-my-2.5 inline-flex min-h-11 items-center text-[12px] text-[var(--color-fg-muted)] transition-opacity hover:opacity-70"
          >
            Forgot password?
          </Link>
        </div>
        <AuthPasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          required
          placeholder="Password"
          disabled={status === "loading"}
        />
      </motion.div>

      <motion.label
        variants={reduce ? undefined : item}
        className="flex min-h-11 cursor-pointer items-center gap-2.5 self-start"
      >
        <input
          type="checkbox"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          className="size-[15px] rounded-[4px] border-0 accent-[var(--color-brand)]"
          disabled={status === "loading"}
        />
        <span className="text-[13px] text-[var(--color-fg-secondary)]">
          Keep me signed in
        </span>
      </motion.label>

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
          {status === "loading" ? "Signing in…" : "Sign in"}
        </Button>
      </motion.div>

      <motion.p
        variants={reduce ? undefined : item}
        className="pt-1 text-center text-[13px] text-[var(--color-fg-muted)]"
      >
        New to CommuCircle?{" "}
        <Link
          href={
            returnTo
              ? `${routes.signUp}?next=${encodeURIComponent(returnTo)}`
              : routes.signUp
          }
          className="font-medium text-[var(--color-brand)] underline-offset-4 transition-opacity hover:underline hover:opacity-80"
        >
          Create an account
        </Link>
      </motion.p>
    </motion.form>
  );
}
