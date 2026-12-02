"use client";

import { useEffect, useState } from "react";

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
      aria-label="Cookie consent"
      aria-live="polite"
      className="fixed inset-x-0 bottom-0 z-[80] p-3 sm:p-4"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4 shadow-lg sm:flex-row sm:items-center sm:gap-5 sm:p-5">
        <p className="flex-1 text-[13px] leading-relaxed text-[var(--color-fg-secondary)] sm:text-[14px]">
          We use essential cookies to run CommuCircle, and optional analytics
          cookies to understand how the site is used. You can accept analytics or
          continue with essentials only.
        </p>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={reject}
            className="min-h-11 rounded-full border border-[var(--color-border-strong)] px-4 text-[13px] font-semibold text-[var(--color-fg)]"
          >
            Essentials only
          </button>
          <button
            type="button"
            onClick={accept}
            className="min-h-11 rounded-full bg-[var(--color-brand)] px-4 text-[13px] font-semibold text-[var(--color-on-brand)]"
          >
            Accept analytics
          </button>
        </div>
      </div>
    </div>
  );
}
