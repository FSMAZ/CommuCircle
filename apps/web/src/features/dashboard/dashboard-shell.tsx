"use client";

import type { LucideIcon } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { PremiumAtmosphere } from "@/components/app/premium-atmosphere";
import { BrandLogo } from "@/components/brand-logo";
import { APP_NAME } from "@/constants/app";
import {
  MobileDashboardMenu,
  MobileMoreNavButton,
} from "@/features/dashboard/mobile-dashboard-menu";

export type DashboardTabDef = {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Show in mobile bottom bar (max 4 + More). */
  mobilePrimary?: boolean;
  /** Shorter label under bottom nav icon. */
  mobileNavLabel?: string;
  badge?: number;
};

type DashboardShellProps = {
  userLabel: string;
  roleLabel?: string;
  tabs: DashboardTabDef[];
  activeTab: string;
  onTabChange: (id: string) => void;
  mapPanel: ReactNode;
  children: ReactNode;
  /** Desktop: show map column (default true for home/find tabs). */
  showMap?: boolean;
  /** Hide the right content column so the map can fill the screen. */
  hideContent?: boolean;
  /** Overlay drawn on top of the map (e.g. route builder). */
  mapOverlay?: ReactNode;
  /**
   * rail — map centre + narrow right panel (Home / Find).
   * centered — full-width centred column (Amount saved).
   * split — map left + wide panel right (Walking partner).
   * connect — full-bleed messaging workspace (no map).
   */
  contentLayout?: "rail" | "centered" | "split" | "connect";
};

/**
 * Product dashboard chrome — left tabs (desktop), bottom nav (mobile),
 * centre map (desktop), narrow content panel on the right.
 */
export function DashboardShell({
  userLabel,
  roleLabel = "Circler",
  tabs,
  activeTab,
  onTabChange,
  mapPanel,
  children,
  showMap = true,
  hideContent = false,
  mapOverlay,
  contentLayout = "rail",
}: DashboardShellProps) {
  const isCentered = contentLayout === "centered";
  const isSplit = contentLayout === "split";
  const isConnect = contentLayout === "connect";
  const mobileTabs = tabs.filter((t) => t.mobilePrimary);
  const activeMeta = tabs.find((t) => t.id === activeTab);
  const [moreOpen, setMoreOpen] = useState(false);

  const moreActive = useMemo(
    () => !mobileTabs.some((t) => t.id === activeTab),
    [mobileTabs, activeTab],
  );

  const mobileMapHeightClass = hideContent
    ? "flex-1 min-h-[240px]"
    : activeTab === "schedule"
      ? "h-[30vh] shrink-0 min-h-[148px] max-h-[240px] md:h-[34vh] md:min-h-[180px] md:max-h-[300px]"
      : activeTab === "walking"
        ? "h-[34vh] shrink-0 min-h-[168px] max-h-[280px] md:h-[40vh] md:min-h-[200px] md:max-h-[360px]"
        : "h-[min(38vh,320px)] shrink-0 min-h-[180px] max-h-[320px] md:h-[min(44vh,420px)] md:min-h-[220px] md:max-h-[440px]";

  const mobilePaneScroll = (showMap && !hideContent) || isConnect;

  return (
    <div className="relative flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden bg-[var(--color-bg)] lg:h-svh lg:max-h-none lg:flex-row">
      <PremiumAtmosphere dense />

      {/* Desktop sidebar */}
      <aside className="relative z-30 hidden w-[220px] shrink-0 flex-col border-r border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[color-mix(in_srgb,var(--color-bg)_94%,transparent)] backdrop-blur lg:flex xl:w-[240px]">
        <div className="border-b border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-4 py-5">
          <p className="font-[family-name:var(--font-display)] text-[1.15rem] font-semibold tracking-[-0.03em]">
            {APP_NAME}
          </p>
          <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
            {roleLabel} · {userLabel}
          </p>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2.5">
          {tabs.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              className={[
                "flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[13px] font-medium transition",
                activeTab === id
                  ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                  : "text-[var(--color-fg-muted)] hover:bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]",
              ].join(" ")}
            >
              <Icon className="size-[17px] shrink-0" />
              <span className="flex-1 truncate">{label}</span>
              {badge ? (
                <span className="rounded-full bg-[var(--color-on-brand)] px-1.5 text-[10px] font-bold text-[var(--color-brand)]">
                  {badge}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
      </aside>

      <div
        className={[
          "relative flex min-h-0 min-w-0 flex-1 flex-col",
          mobilePaneScroll ? "overflow-hidden" : "overflow-x-hidden overflow-y-auto touch-pan-y",
          "lg:flex-row lg:overflow-hidden",
        ].join(" ")}
      >
        {/* Mobile header — logo centered; ··· balanced on the right */}
        <header
          className="relative z-20 grid shrink-0 grid-cols-[2.75rem_1fr_2.75rem] items-center border-b border-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 py-2 sm:px-4 sm:py-2.5 lg:hidden"
          style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}
        >
          <div aria-hidden />
          <div className="flex min-w-0 flex-col items-center justify-center gap-0.5 text-center">
            <BrandLogo size={30} link={false} className="justify-center sm:hidden" />
            <BrandLogo size={34} link={false} className="hidden justify-center sm:inline-flex" />
            <p className="max-w-full truncate px-1 text-[10px] font-medium text-[var(--color-fg-muted)] sm:text-[11px]">
              {activeMeta?.label ?? APP_NAME}
              <span className="mx-1 opacity-40" aria-hidden>
                ·
              </span>
              {roleLabel} · {userLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex size-11 shrink-0 items-center justify-center justify-self-end rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[13px] font-bold text-[var(--color-brand)]"
            aria-label="Open all sections"
          >
            ···
          </button>
        </header>

        {/* Mobile map */}
        {showMap ? (
          <div
            className={[
              "relative z-0 min-h-0 lg:hidden",
              mobileMapHeightClass,
              "border-b border-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]",
            ].join(" ")}
          >
            <div className="absolute inset-0 overflow-hidden">{mapPanel}</div>
            {mapOverlay}
          </div>
        ) : null}

        {/* Desktop: map fills remaining space */}
        {showMap ? (
          <div className="relative z-0 hidden min-h-0 min-w-0 flex-1 lg:block">
            <div className="absolute inset-0">{mapPanel}</div>
            {mapOverlay}
          </div>
        ) : null}

        {/* Content — hidden on full-map tabs */}
        {hideContent ? null : (
          <main
            className={[
              "relative z-10 flex flex-col pb-[calc(5.75rem+env(safe-area-inset-bottom))] lg:min-h-0 lg:flex-1",
              isConnect
                ? "min-h-0 flex-1 overflow-hidden px-2 py-2 sm:px-3 sm:py-3 lg:overflow-hidden lg:px-4 lg:py-4 lg:pb-4"
                : [
                    "lg:overflow-y-auto lg:pb-5",
                    mobilePaneScroll
                      ? "min-h-0 flex-1 overflow-y-auto overscroll-y-contain touch-pan-y [-webkit-overflow-scrolling:touch]"
                      : "min-h-min flex-none overflow-visible touch-pan-y",
                    isCentered
                      ? "px-3 py-4 sm:px-4 sm:py-5 lg:flex-1 lg:px-8"
                      : isSplit
                        ? "w-full shrink-0 px-3 py-4 sm:px-4 lg:w-[min(100%,440px)] lg:max-w-[480px] lg:border-l lg:border-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] lg:px-5 lg:py-5 xl:max-w-[520px]"
                        : [
                            "px-3 py-4 sm:px-4 sm:py-5 lg:shrink-0 lg:border-l lg:border-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] lg:px-5 lg:py-5",
                            showMap
                              ? "lg:w-[min(100%,360px)] lg:max-w-[360px] xl:max-w-[380px]"
                              : "lg:flex-1 lg:max-w-2xl lg:px-8",
                          ].join(" "),
                  ].join(" "),
            ].join(" ")}
          >
            {isCentered ? (
              <div className="mx-auto flex w-full max-w-[540px] flex-col">
                {children}
              </div>
            ) : isConnect ? (
              <div className="flex h-full min-h-0 w-full flex-1 flex-col">
                {children}
              </div>
            ) : (
              children
            )}
          </main>
        )}
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[color-mix(in_srgb,var(--color-bg)_94%,transparent)] px-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1 backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-0.5 md:max-w-2xl">
          {mobileTabs.map(({ id, label, icon: Icon, badge, mobileNavLabel }) => {
            const on = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={[
                  "relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[12px] py-1.5 text-[10px] font-medium active:scale-[0.97] md:min-h-[56px] md:text-[11px]",
                  on
                    ? "text-[var(--color-brand)]"
                    : "text-[var(--color-fg-muted)]",
                ].join(" ")}
              >
                <Icon className="size-5 shrink-0" />
                <span className="max-w-full truncate px-0.5">
                  {mobileNavLabel ?? label}
                </span>
                {badge ? (
                  <span className="absolute right-2 top-1.5 size-2 rounded-full bg-[var(--color-brand)]" />
                ) : null}
              </button>
            );
          })}
          <MobileMoreNavButton
            active={moreActive}
            onClick={() => setMoreOpen(true)}
          />
        </div>
      </nav>

      <MobileDashboardMenu
        open={moreOpen}
        tabs={tabs}
        activeTab={activeTab}
        onClose={() => setMoreOpen(false)}
        onSelect={onTabChange}
      />
    </div>
  );
}
