"use client";

import { LayoutGrid, X } from "lucide-react";

import type { DashboardTabDef } from "@/features/dashboard/dashboard-shell";

type MobileDashboardMenuProps = {
  open: boolean;
  tabs: DashboardTabDef[];
  activeTab: string;
  onClose: () => void;
  onSelect: (id: string) => void;
};

/** Full tab grid for mobile — Schedule, Profile, Settings, etc. */
export function MobileDashboardMenu({
  open,
  tabs,
  activeTab,
  onClose,
  onSelect,
}: MobileDashboardMenuProps) {
  if (!open) return null;

  return (
    <>
      <button
        type="button"
        aria-label="Close menu"
        className="fixed inset-0 z-[45] bg-black/45 backdrop-blur-[2px] lg:hidden"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="All sections"
        className="fixed inset-x-0 bottom-0 z-[46] flex max-h-[min(80vh,580px)] flex-col overflow-hidden rounded-t-[28px] bg-[var(--color-bg-elevated)] shadow-[0_-16px_50px_rgba(2,40,24,0.25)] lg:hidden"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div
          className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-[var(--color-border-strong)]"
          aria-hidden
        />
        <div className="flex items-center justify-between px-5 pt-3 pb-2">
          <p className="font-[family-name:var(--font-display)] text-[18px] font-bold text-[var(--cc-color-1)]">
            Everything in CommuCircle
          </p>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex size-10 items-center justify-center rounded-full bg-[var(--color-bg-muted)]"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {tabs.map(({ id, label, icon: Icon, badge, soon }) => {
              const on = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onSelect(id);
                    onClose();
                  }}
                  className={[
                    "relative flex min-h-[84px] flex-col items-center justify-center gap-2 rounded-[18px] px-2 py-3 text-center transition active:scale-[0.97]",
                    on
                      ? "bg-[var(--cc-color-1)] text-white"
                      : "bg-[var(--color-bg-muted)] text-[var(--color-fg)]",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "grid size-9 place-items-center rounded-full",
                      on
                        ? "bg-white/15 text-[var(--cc-color-2)]"
                        : "bg-white text-[var(--cc-color-3)]",
                    ].join(" ")}
                  >
                    <Icon className="size-[18px] shrink-0" />
                  </span>
                  <span className="line-clamp-2 text-[11px] leading-tight font-semibold">
                    {label}
                  </span>
                  {badge ? (
                    <span className="absolute top-2 right-2 size-2.5 rounded-full bg-[var(--cc-color-2)] ring-2 ring-[var(--color-bg-elevated)]" />
                  ) : null}
                  {soon ? (
                    <span className="absolute top-1.5 right-1.5 rounded-full bg-[#fdf0d2] px-1.5 text-[10px] leading-[18px] font-semibold text-[#8a5a00]">
                      Soon
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

export function MobileMoreNavButton({
  active,
  onClick,
}: {
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-[12px] py-1 text-[10px] font-medium md:min-h-[58px] md:text-[11px]",
        active
          ? "font-semibold text-[var(--cc-color-1)]"
          : "text-[var(--color-fg-muted)]",
      ].join(" ")}
    >
      <span
        className={[
          "grid h-7 w-12 place-items-center rounded-full",
          active
            ? "bg-[color-mix(in_srgb,var(--cc-color-2)_30%,transparent)] text-[var(--cc-color-3)]"
            : "",
        ].join(" ")}
      >
        <LayoutGrid className="size-5" />
      </span>
      More
    </button>
  );
}
