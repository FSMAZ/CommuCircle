"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { routes } from "@/constants/routes";

const STORAGE_KEY = "cc_cookie_consent_v1";
const GA_ID = "G-9R3WEK720N";

type Consent = "accepted" | "rejected";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function readConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === "accepted" || raw === "rejected") return raw;
  } catch {
    // private mode / blocked storage
  }
  return null;
}

function writeConsent(value: Consent) {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // ignore
  }
}

function loadAnalytics() {
  if (typeof window === "undefined") return;
  if (document.getElementById("cc-ga-src")) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID, { anonymize_ip: true });

  const script = document.createElement("script");
  script.id = "cc-ga-src";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);
}

/** Cookie banner + Consent Mode-style gate: GA loads only after Accept. */
export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const existing = readConsent();
    if (existing === "accepted") {
      loadAnalytics();
      return;
    }
    if (existing === "rejected") return;
    setVisible(true);
  }, []);

  function accept() {
    writeConsent("accepted");
    loadAnalytics();
    setVisible(false);
  }

  function reject() {
    writeConsent("rejected");
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-labelledby="cc-cookie-title"
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-[80] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[23rem]"
    >
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-5 shadow-[0_18px_50px_-20px_rgba(28,25,23,0.35)]">
        <p
          id="cc-cookie-title"
          className="text-[15px] font-semibold text-[var(--color-fg)]"
        >
          A quick note on cookies
        </p>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--color-fg-secondary)]">
          A few cookies keep you signed in, so those stay on. If you&apos;re
          okay with it, we&apos;d also like to count visits so we know which
          pages are actually useful.{" "}
          <Link
            href={routes.privacy}
            className="font-medium text-[var(--color-fg)] underline underline-offset-2"
          >
            Privacy policy
          </Link>
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={reject}
            className="min-h-11 flex-1 rounded-full border border-[var(--color-border-strong)] px-4 text-[13.5px] font-semibold text-[var(--color-fg)] transition hover:bg-[var(--color-bg-muted)]"
          >
            Just the essentials
          </button>
          <button
            type="button"
            onClick={accept}
            className="min-h-11 flex-1 rounded-full bg-[var(--color-brand)] px-4 text-[13.5px] font-semibold text-[var(--color-on-brand)] transition hover:bg-[var(--color-brand-hover)]"
          >
            Sounds good
          </button>
        </div>
      </div>
    </div>
  );
}
