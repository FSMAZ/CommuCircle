"use client";

import { Suspense } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/features/auth/sign-in-form";

export function SignInPage() {
  return (
    <AuthShell
      premium
      title="Welcome back"
      subtitle="Your circle is waiting. Sign in and pick up the morning where you left it."
    >
      <Suspense fallback={<p className="text-[14px] text-[var(--color-fg-muted)]">Loading…</p>}>
        <SignInForm />
      </Suspense>
    </AuthShell>
  );
}
