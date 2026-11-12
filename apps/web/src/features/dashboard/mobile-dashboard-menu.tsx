"use client";

import { X } from "lucide-react";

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
        className="fixed inset-x-0 bottom-0 z-[46] flex max-h-[min(78vh,560px)] flex-col rounded-t-[22px] border-t border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg)] shadow-[0_-12px_40px_rgba(2,40,24,0.18)] lg:hidden"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="flex items-center justify-between border-b border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-4 py-3">
          <p className="text-[15px] font-semibold">All sections</p>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex size-10 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {tabs.map(({ id, label, icon: Icon, badge }) => {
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
                    "relative flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-[14px] px-2 py-3 text-center transition active:scale-[0.98]",
                    on
                      ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                      : "bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] text-[var(--color-fg)]",
                  ].join(" ")}
                >
                  <Icon className="size-5 shrink-0" />
                  <span className="line-clamp-2 text-[11px] font-semibold leading-tight">
                    {label}
                  </span>
                  {badge ? (
                    <span className="absolute right-2 top-2 size-2 rounded-full bg-[var(--color-brand)] ring-2 ring-[var(--color-bg)]" />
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
        "relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[12px] py-2 text-[10px] font-medium",
        active
          ? "text-[var(--color-brand)]"
          : "text-[var(--color-fg-muted)]",
      ].join(" ")}
    >
      <span
        className={[
          "grid size-5 place-items-center rounded-md text-[13px] font-bold leading-none",
          active ? "text-[var(--color-brand)]" : "",
        ].join(" ")}
      >
        ···
      </span>
      More
    </button>
  );
}
