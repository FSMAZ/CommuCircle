"use client";

import { Suspense } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { SignUpForm } from "@/features/auth/sign-up-form";

export function SignUpPage() {
  return (
    <AuthShell
      premium
      title="Join the circle"
      subtitle="Create your account and share the roads you already take: calm, trusted, everyday."
    >
      <Suspense fallback={<p className="text-[14px] text-[var(--color-fg-muted)]">Loading…</p>}>
        <SignUpForm />
      </Suspense>
    </AuthShell>
  );
}
