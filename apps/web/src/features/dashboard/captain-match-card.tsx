"use client";

import { Button } from "@commucircle/ui";
import {
  CalendarDays,
  Clock3,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { BrandIcon } from "@/components/icons/brand-icon";
import { CaptainMatchMiniMap } from "@/features/dashboard/captain-match-mini-map";
import type {
  CaptainMatch,
  InterestState,
} from "@/features/dashboard/captain-match-types";

type CaptainMatchCardProps = {
  captain: CaptainMatch;
  interestState: InterestState;
  onShowInterest: () => void;
  onAccept: () => void;
  onDecline: () => void;
  onOpenChat: () => void;
};

type PayKind = "easypaisa" | "jazzcash" | "bank" | "linkedin" | "instagram";

function BrandPayBtn({
  label,
  onClick,
  brand,
}: {
  label: string;
  onClick: () => void;
  brand: "easypaisa" | "jazzcash" | "bank" | "linkedin" | "instagram";
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="flex min-h-[48px] min-w-[48px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[14px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[var(--color-bg)] px-2 py-1.5 shadow-sm transition active:scale-95"
    >
      <BrandIcon id={brand} size={24} label={label} />
      <span className="max-w-[52px] truncate text-[9px] font-semibold text-[var(--color-fg-muted)]">
        {label.split(" ")[0]}
      </span>
    </button>
  );
}

export function CaptainMatchCard({
  captain,
  interestState,
  onShowInterest,
  onAccept,
  onDecline,
  onOpenChat,
}: CaptainMatchCardProps) {
  const [payModal, setPayModal] = useState<PayKind | null>(null);

  function closePay() {
    setPayModal(null);
  }

  function openPay(kind: PayKind) {
    if (
      (kind === "linkedin" || kind === "instagram") &&
      captain.adminApproved
    ) {
      const url =
        kind === "linkedin" ? captain.linkedinUrl : captain.instagramUrl;
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
        return;
      }
    }
    setPayModal(kind);
  }

  const pendingApproval = !captain.adminApproved;

  return (
    <article className="mx-auto w-full max-w-[480px] overflow-hidden rounded-[20px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[var(--color-bg)] shadow-sm">
      <div className="flex items-start justify-between gap-2 border-b border-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3.5 py-3 sm:px-4">
        <div className="min-w-0">
          <h3 className="truncate text-[16px] font-semibold tracking-[-0.02em] sm:text-[17px]">
            {captain.displayName}
          </h3>
          <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[var(--color-fg-muted)]">
            {captain.vehicleLabel}
          </p>
        </div>
        {captain.adminApproved ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--color-success,#16a34a)_14%,transparent)] px-2 py-1 text-[9px] font-bold tracking-wide text-[var(--color-success,#16a34a)] uppercase">
            <ShieldCheck className="size-3" />
            Verified
          </span>
        ) : (
          <span className="shrink-0 rounded-full bg-[color-mix(in_srgb,var(--color-accent,#c45c26)_12%,transparent)] px-2 py-1 text-[9px] font-semibold text-[var(--color-accent,#c45c26)]">
            Pending
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 px-3.5 pt-3 sm:gap-3 sm:px-4">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[14px] bg-[var(--color-bg-elevated)] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
          <Image
            src={captain.avatarUrl}
            alt={captain.displayName}
            fill
            className="object-cover"
            sizes="(max-width:480px) 45vw, 200px"
          />
          <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/55 px-1.5 py-0.5 text-[9px] font-bold text-white">
            Captain
          </span>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-[14px] bg-[var(--color-bg-elevated)] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
          <Image
            src={captain.vehiclePhotoUrl}
            alt="Vehicle"
            fill
            className="object-cover"
            sizes="(max-width:480px) 45vw, 200px"
          />
          <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/55 px-1.5 py-0.5 text-[9px] font-bold text-white">
            Car
          </span>
        </div>
      </div>

      <div className="px-3.5 pt-3 sm:px-4">
        <CaptainMatchMiniMap
          captain={captain}
          className="h-[80px] w-full sm:h-[88px]"
        />
      </div>

      <div className="mt-3 space-y-1.5 px-3.5 text-[12px] text-[var(--color-fg-secondary)] sm:px-4">
        <p className="inline-flex items-start gap-1.5">
          <CalendarDays className="mt-0.5 size-3.5 shrink-0 text-[var(--color-brand)]" />
          <span>{captain.scheduleDays.join(" · ")}</span>
        </p>
        <p className="inline-flex items-center gap-1.5">
          <Clock3 className="size-3.5 shrink-0 text-[var(--color-brand)]" />
          <span>
            {captain.departureTime}
            {captain.returnTime ? ` → ${captain.returnTime}` : ""}
          </span>
        </p>
      </div>
      <p className="mt-2 px-3.5 text-[11px] text-[var(--color-fg-muted)] sm:px-4">
        {Math.round(captain.routeOverlapScore)}% route overlap
      </p>

      <div className="mt-3 border-t border-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3.5 py-3 sm:px-4">
        <p className="mb-2 text-[10px] font-semibold tracking-wider text-[var(--color-fg-muted)] uppercase">
          Pay & social
        </p>
        <div className="-mx-1 flex gap-2 overflow-x-auto overscroll-x-contain pb-1 [-webkit-overflow-scrolling:touch]">
          {captain.payment.easypaisa ? (
            <BrandPayBtn
              label="Easypaisa"
              brand="easypaisa"
              onClick={() => openPay("easypaisa")}
            />
          ) : null}
          {captain.payment.jazzcash ? (
            <BrandPayBtn
              label="JazzCash"
              brand="jazzcash"
              onClick={() => openPay("jazzcash")}
            />
          ) : null}
          {captain.payment.bankAccount ? (
            <BrandPayBtn
              label={captain.payment.bankName ?? "Bank"}
              brand="bank"
              onClick={() => openPay("bank")}
            />
          ) : null}
          {captain.linkedinUrl ? (
            <BrandPayBtn
              label="LinkedIn"
              brand="linkedin"
              onClick={() => openPay("linkedin")}
            />
          ) : null}
          {captain.instagramUrl ? (
            <BrandPayBtn
              label="Instagram"
              brand="instagram"
              onClick={() => openPay("instagram")}
            />
          ) : null}
        </div>
      </div>

      {interestState === "sent" ? (
        <div className="border-t border-[color-mix(in_srgb,var(--color-brand)_20%,transparent)] bg-[color-mix(in_srgb,var(--color-brand)_6%,transparent)] px-3.5 py-3 sm:px-4">
          <p className="text-center text-[12px] font-medium text-[var(--color-brand)]">
            Interest sent — Accept or Decline (demo)
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="min-h-[44px]"
              onClick={onDecline}
            >
              Decline
            </Button>
            <Button
              type="button"
              size="sm"
              className="min-h-[44px]"
              onClick={onAccept}
            >
              Accept
            </Button>
          </div>
        </div>
      ) : null}

      {interestState === "accepted" ? (
        <div className="border-t border-[color-mix(in_srgb,var(--color-success,#16a34a)_25%,transparent)] bg-[color-mix(in_srgb,var(--color-success,#16a34a)_8%,transparent)] px-3.5 py-3 sm:px-4">
          <p className="mb-2 text-center text-[12px] font-semibold text-[var(--color-fg)]">
            Matched! Connect via
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="min-h-[48px] gap-2"
              onClick={() =>
                window.open(
                  "https://wa.me/923001234567",
                  "_blank",
                  "noopener,noreferrer",
                )
              }
            >
              <BrandIcon id="whatsapp" size={20} label="WhatsApp" />
              WhatsApp
            </Button>
            <Button
              type="button"
              size="sm"
              className="min-h-[48px]"
              onClick={onOpenChat}
            >
              <MessageCircle className="mr-1 size-4" />
              Chat
            </Button>
          </div>
        </div>
      ) : null}

      {interestState === "declined" ? (
        <p className="border-t px-3.5 py-3 text-center text-[12px] text-[var(--color-fg-muted)] sm:px-4">
          Captain declined — try another match
        </p>
      ) : null}

      {interestState === "none" ? (
        <div className="px-3.5 pt-1 pb-4 sm:px-4">
          <Button
            type="button"
            className="min-h-[50px] w-full text-[15px]"
            onClick={onShowInterest}
          >
            Show interest
          </Button>
        </div>
      ) : null}

      {payModal ? (
        <>
          <button
            type="button"
            aria-label="Close"
            className="fixed inset-0 z-[60] bg-black/45"
            onClick={closePay}
          />
          <div
            className="fixed inset-x-3 z-[61] mx-auto max-w-sm rounded-[20px] bg-[var(--color-bg)] p-4 shadow-2xl sm:inset-x-4"
            style={{
              bottom: "max(calc(4.5rem + env(safe-area-inset-bottom)), 1rem)",
            }}
          >
            <div className="mb-3 flex items-center gap-2">
              {payModal === "easypaisa" ? (
                <BrandIcon id="easypaisa" size={28} />
              ) : payModal === "jazzcash" ? (
                <BrandIcon id="jazzcash" size={28} />
              ) : payModal === "bank" ? (
                <BrandIcon id="bank" size={28} />
              ) : payModal === "linkedin" ? (
                <BrandIcon id="linkedin" size={28} />
              ) : (
                <BrandIcon id="instagram" size={28} />
              )}
              <p className="text-[15px] font-semibold">
                {payModal === "easypaisa"
                  ? "Easypaisa"
                  : payModal === "jazzcash"
                    ? "JazzCash"
                    : payModal === "bank"
                      ? (captain.payment.bankName ?? "Bank account")
                      : payModal === "linkedin"
                        ? "LinkedIn"
                        : "Instagram"}
              </p>
            </div>
            {pendingApproval &&
            payModal !== "linkedin" &&
            payModal !== "instagram" ? (
              <p className="text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
                Pending admin verification. After Rs&nbsp;1 test transfer and
                approval, full account details appear here.
              </p>
            ) : pendingApproval ? (
              <p className="text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
                Social links unlock after admin approves this Captain profile.
              </p>
            ) : (
              <div className="space-y-2 text-[13px]">
                {payModal === "easypaisa" && captain.payment.easypaisa ? (
                  <p className="font-mono text-[15px] font-semibold">
                    {captain.payment.easypaisa}
                  </p>
                ) : null}
                {payModal === "jazzcash" && captain.payment.jazzcash ? (
                  <p className="font-mono text-[15px] font-semibold">
                    {captain.payment.jazzcash}
                  </p>
                ) : null}
                {payModal === "bank" && captain.payment.bankAccount ? (
                  <p className="font-mono text-[15px] font-semibold">
                    {captain.payment.bankAccount}
                  </p>
                ) : null}
                {payModal === "linkedin" && captain.linkedinUrl ? (
                  <a
                    href={captain.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-[var(--color-brand)]"
                  >
                    Open LinkedIn profile
                    <ExternalLink className="size-3.5" />
                  </a>
                ) : null}
                {payModal === "instagram" && captain.instagramUrl ? (
                  <a
                    href={captain.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-[var(--color-brand)]"
                  >
                    Open Instagram profile
                    <ExternalLink className="size-3.5" />
                  </a>
                ) : null}
              </div>
            )}
            <Button
              type="button"
              variant="ghost"
              className="mt-4 min-h-[44px] w-full"
              onClick={closePay}
            >
              Close
            </Button>
          </div>
        </>
      ) : null}
    </article>
  );
}
