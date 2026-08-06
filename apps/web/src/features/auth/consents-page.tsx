"use client";

import { Button } from "@commucircle/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { AuthGate } from "@/features/auth/auth-gate";
import { acceptConsents } from "@/features/auth/api";
import { pathAfterAuth } from "@/features/auth/session";
import { routes } from "@/constants/routes";
import { ApiError } from "@/services/api/client";

function ConsentsForm() {
  const router = useRouter();
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onContinue() {
    if (!terms || !privacy) {
      setStatus("error");
      setError("Please accept both to continue.");
      return;
    }
    setStatus("loading");
    setError(null);
    try {
      const me = await acceptConsents([
        { code: "terms", version: "v1" },
        { code: "privacy", version: "v1" },
      ]);
      router.replace(pathAfterAuth(me));
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof ApiError ? err.message : "Couldn’t save your consent.",
      );
    }
  }

  return (
    <AuthShell
      title="A couple of quiet agreements"
      subtitle="No dark patterns. Just the terms that protect your circle."
    >
      <div className="flex flex-col gap-5">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={terms}
            onChange={(e) => setTerms(e.target.checked)}
            className="mt-1 size-[15px] accent-[var(--color-brand)]"
          />
          <span className="text-[14px] leading-relaxed text-[var(--color-fg-secondary)]">
            I agree to the{" "}
            <Link href={routes.terms} className="text-[var(--color-fg)] underline-offset-2 hover:underline">
              Terms of Service
            </Link>
            .
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={privacy}
            onChange={(e) => setPrivacy(e.target.checked)}
            className="mt-1 size-[15px] accent-[var(--color-brand)]"
          />
          <span className="text-[14px] leading-relaxed text-[var(--color-fg-secondary)]">
            I agree to the{" "}
            <Link href={routes.privacy} className="text-[var(--color-fg)] underline-offset-2 hover:underline">
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        {error ? (
          <p className="text-[13px] text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        ) : null}

        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={status === "loading"}
          onClick={() => void onContinue()}
        >
          {status === "loading" ? "Saving…" : "Continue"}
        </Button>
      </div>
    </AuthShell>
  );
}

export function ConsentsPage() {
  return (
    <AuthGate expectStep="accept_consents">
      <ConsentsForm />
    </AuthGate>
  );
}
