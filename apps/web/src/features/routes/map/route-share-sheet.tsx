"use client";

import { Check, Link2, Share2, X } from "lucide-react";
import { useState } from "react";

type RouteShareSheetProps = {
  open: boolean;
  title: string;
  summary: string;
  url: string | null;
  googleUrl?: string | null;
  onClose: () => void;
};

function popup(href: string) {
  window.open(href, "_blank", "noopener,noreferrer,width=640,height=640");
}

export function RouteShareSheet({
  open,
  title,
  summary,
  url,
  googleUrl = null,
  onClose,
}: RouteShareSheetProps) {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const message = [
    summary,
    url ? `View on CommuCircle (no login):\n${url}` : "",
    googleUrl ? `Google Maps:\n${googleUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function nativeShare() {
    if (!navigator.share) {
      await copy();
      return;
    }
    try {
      await navigator.share({ title, text: summary, url: url ?? undefined });
    } catch {
      // The person closed the sheet.
    }
  }

  return (
    <div className="pointer-events-auto fixed inset-0 z-[80] flex items-end justify-center bg-black/40 p-3 sm:items-center">
      <div
        role="dialog"
        aria-labelledby="share-route-title"
        className="w-full max-w-md rounded-[24px] bg-[var(--color-bg)] p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p
              id="share-route-title"
              className="text-[16px] font-semibold text-[var(--color-fg)]"
            >
              Share this route
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
              {url
                ? "They can open the full route on CommuCircle with no account, or in Google Maps."
                : "Set a start and destination first. You can still send the journey text."}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close share"
            onClick={onClose}
            className="flex size-10 items-center justify-center rounded-full text-[var(--color-fg)] hover:bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
          >
            <X className="size-4" />
          </button>
        </div>

        <p className="mt-4 rounded-[16px] bg-[var(--color-bg-elevated)] px-3 py-3 text-[14px] text-[var(--color-fg)] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
          {summary}
        </p>
        {url ? (
          <p className="mt-2 truncate text-[12px] text-[var(--color-fg-muted)]">
            {url}
          </p>
        ) : null}
        {googleUrl ? (
          <button
            type="button"
            onClick={() => popup(googleUrl)}
            className="mt-3 h-11 w-full rounded-[14px] bg-[#1a73e8] text-[13px] font-semibold text-white"
          >
            Open in Google Maps
          </button>
        ) : null}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void copy()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[14px] bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[13px] font-semibold"
          >
            {copied ? (
              <Check className="size-4" />
            ) : (
              <Link2 className="size-4" />
            )}
            {copied ? "Copied" : "Copy link"}
          </button>
          <button
            type="button"
            onClick={() => void nativeShare()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[14px] bg-[var(--color-brand)] text-[13px] font-semibold text-[var(--color-on-brand)]"
          >
            <Share2 className="size-4" />
            Share
          </button>
          <button
            type="button"
            onClick={() =>
              popup(`https://wa.me/?text=${encodeURIComponent(message)}`)
            }
            className="h-11 rounded-[14px] bg-[#128C7E] text-[13px] font-semibold text-white"
          >
            WhatsApp
          </button>
          <button
            type="button"
            onClick={() =>
              popup(
                `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url ?? "https://commucircle.com")}&quote=${encodeURIComponent(summary)}`,
              )
            }
            className="h-11 rounded-[14px] bg-[#1877F2] text-[13px] font-semibold text-white"
          >
            Facebook
          </button>
          <button
            type="button"
            onClick={() =>
              popup(
                `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}`,
              )
            }
            className="h-11 rounded-[14px] bg-black text-[13px] font-semibold text-white"
          >
            X
          </button>
          <button
            type="button"
            onClick={() =>
              popup(
                `https://t.me/share/url?url=${encodeURIComponent(url ?? "")}&text=${encodeURIComponent(summary)}`,
              )
            }
            className="h-11 rounded-[14px] bg-[#229ED9] text-[13px] font-semibold text-white"
          >
            Telegram
          </button>
        </div>
      </div>
    </div>
  );
}
