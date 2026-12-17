"use client";

import { Suspense } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { SignUpForm } from "@/features/auth/sign-up-form";

export function SignUpPage() {
  return (
    <AuthShell
      premium
      title="Create your free account"
      subtitle="Two minutes now, and tomorrow morning you'll see who drives your way."
    >
      <Suspense
        fallback={
          <p className="text-[14px] text-[var(--color-fg-muted)]">Loading…</p>
        }
      >
        <SignUpForm />
      </Suspense>
    </AuthShell>
  );
}
