"use client";

import { Suspense } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/features/auth/sign-in-form";

export function SignInPage() {
  return (
    <AuthShell
      premium
      title="Welcome back"
      subtitle="Sign in to see who's on your road this week."
      aside={{
        image: "/images/landing/cc-find-woman.jpg",
        alt: "A woman smiling in the passenger seat on her way to work",
        quote: "Your seat's still there. So are the people on your road.",
        points: [
          "Your matches and requests in one place",
          "Change your days and times whenever you like",
          "Report a problem straight from a ride",
        ],
      }}
    >
      <Suspense
        fallback={
          <p className="text-[14px] text-[var(--color-fg-muted)]">Loading…</p>
        }
      >
        <SignInForm />
      </Suspense>
    </AuthShell>
  );
}
