"use client";

import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/features/auth/sign-in-form";

export function SignInPage() {
  return (
    <AuthShell
      premium
      title="Welcome back"
      subtitle="Your circle is waiting. Sign in and pick up the morning where you left it."
    >
      <SignInForm />
    </AuthShell>
  );
}
