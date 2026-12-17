"use client";

import Link from "next/link";

import { routes } from "@/constants/routes";

type ConsentCheckboxesProps = {
  terms: boolean;
  privacy: boolean;
  onTerms: (value: boolean) => void;
  onPrivacy: (value: boolean) => void;
  disabled?: boolean;
};

export function ConsentCheckboxes({
  terms,
  privacy,
  onTerms,
  onPrivacy,
  disabled,
}: ConsentCheckboxesProps) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-[12px] font-semibold tracking-wider text-[var(--color-fg-muted)] uppercase">
        A couple of quiet agreements
      </p>
      <label className="flex cursor-pointer items-start gap-3 py-1">
        <input
          type="checkbox"
          checked={terms}
          disabled={disabled}
          onChange={(e) => onTerms(e.target.checked)}
          className="mt-1 size-[15px] accent-[var(--color-brand)]"
        />
        <span className="text-[14px] leading-relaxed text-[var(--color-fg-secondary)]">
          I agree to the{" "}
          <Link
            href={routes.terms}
            target="_blank"
            className="text-[var(--color-fg)] underline-offset-2 hover:underline"
          >
            Terms of Service
          </Link>
          .
        </span>
      </label>
      <label className="flex cursor-pointer items-start gap-3 py-1">
        <input
          type="checkbox"
          checked={privacy}
          disabled={disabled}
          onChange={(e) => onPrivacy(e.target.checked)}
          className="mt-1 size-[15px] accent-[var(--color-brand)]"
        />
        <span className="text-[14px] leading-relaxed text-[var(--color-fg-secondary)]">
          I agree to the{" "}
          <Link
            href={routes.privacy}
            target="_blank"
            className="text-[var(--color-fg)] underline-offset-2 hover:underline"
          >
            Privacy Policy
          </Link>
          .
        </span>
      </label>
    </div>
  );
}
