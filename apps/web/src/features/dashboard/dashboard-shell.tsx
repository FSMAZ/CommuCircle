"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { CircleHelp, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";

import {
  FeatureLanding,
  useFeatureLanding,
  type FeatureLandingContent,
} from "@/components/app/feature-landing";
import {
  ScreenIntro,
  useScreenIntro,
  type ScreenIntroContent,
} from "@/components/app/screen-intro";
import { BrandLogo } from "@/components/brand-logo";
import { APP_NAME } from "@/constants/app";
import { routes } from "@/constants/routes";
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
  /** Not open yet: marked "Soon" in the menus. */
  soon?: boolean;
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
  /** First-visit explainers, keyed by tab id. */
  intros?: Record<string, ScreenIntroContent>;
  /** Tools that open on a full landing page the first time. */
  landings?: Record<string, FeatureLandingContent>;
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
  intros,
  landings,
}: DashboardShellProps) {
  const isCentered = contentLayout === "centered";
  const isSplit = contentLayout === "split";
  const isConnect = contentLayout === "connect";
  const mobileTabs = tabs.filter((t) => t.mobilePrimary);
  const activeMeta = tabs.find((t) => t.id === activeTab);
  const [moreOpen, setMoreOpen] = useState(false);
  const landingContent = landings?.[activeTab];
  const landing = useFeatureLanding(landingContent ? activeTab : null);
  const introContent = landingContent ? undefined : intros?.[activeTab];
  const intro = useScreenIntro(introContent ? activeTab : null);
  const openHelp = landingContent ? landing.reopen : intro.open;
  const comingSoon = landingContent?.comingSoon === true;
  const onLanding = Boolean(landingContent) && (comingSoon || landing.visible);
  const initial = (userLabel.trim()[0] ?? "C").toUpperCase();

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
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_80%_0%,color-mix(in_srgb,var(--cc-color-2)_14%,transparent),transparent),radial-gradient(ellipse_50%_40%_at_100%_100%,color-mix(in_srgb,var(--cc-color-3)_8%,transparent),transparent)]"
      />

      <ScreenIntro
        content={introContent}
        visible={intro.visible}
        onClose={intro.close}
      />

      {/* Desktop sidebar */}
      <aside className="relative z-30 hidden w-[232px] shrink-0 flex-col overflow-hidden bg-[var(--cc-color-1)] text-white lg:flex xl:w-[248px]">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -left-20 size-72 rounded-full bg-[radial-gradient(circle,rgba(112,185,75,0.28),transparent_65%)]"
        />
        <svg
          aria-hidden
          viewBox="0 0 240 400"
          className="pointer-events-none absolute right-0 bottom-0 h-80 w-full opacity-[0.12]"
          fill="none"
        >
          <path
            d="M-10 380 C 60 300, 20 220, 110 180 S 230 90, 250 20"
            stroke="white"
            strokeWidth="1.5"
            strokeDasharray="2 8"
            strokeLinecap="round"
          />
        </svg>

        <div className="relative px-4 pt-5 pb-4">
          <Link
            href={routes.home}
            aria-label={`${APP_NAME} home`}
            className="inline-flex rounded-2xl bg-white px-3 py-2 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.5)]"
          >
            <BrandLogo size={30} link={false} />
          </Link>
        </div>

        <nav
          aria-label="Dashboard"
          className="relative flex flex-1 [scrollbar-width:none] flex-col gap-0.5 overflow-y-auto px-3 pb-3 [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map(({ id, label, icon: Icon, badge, soon }) => {
            const on = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                aria-current={on ? "page" : undefined}
                className={[
                  "group relative flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-left text-[13.5px] transition-colors",
                  on
                    ? "font-semibold text-[var(--cc-color-1)]"
                    : "font-medium text-white/72 hover:bg-white/[0.07] hover:text-white",
                ].join(" ")}
              >
                {on ? (
                  <motion.span
                    layoutId="dash-nav-active"
                    className="absolute inset-0 rounded-[14px] bg-white shadow-[0_8px_24px_-12px_rgba(0,0,0,0.45)]"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                ) : null}
                <Icon
                  className={[
                    "relative size-[18px] shrink-0 transition-transform group-hover:scale-110",
                    on ? "text-[var(--cc-color-3)]" : "",
                  ].join(" ")}
                />
                <span className="relative flex-1 truncate">{label}</span>
                {badge ? (
                  <span className="relative min-w-5 rounded-full bg-[var(--cc-color-2)] px-1.5 text-center text-[10.5px] leading-5 font-bold text-[var(--cc-color-1)]">
                    {badge}
                  </span>
                ) : null}
                {soon ? (
                  <span
                    className={[
                      "relative -mr-1.5 -ml-2 rounded-full px-1.5 text-[10.5px] leading-5 font-semibold",
                      on
                        ? "bg-[#fdf0d2] text-[#8a5a00]"
                        : "bg-white/12 text-white/80",
                    ].join(" ")}
                  >
                    Soon
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="relative border-t border-white/10 p-3">
          <div className="flex items-center gap-3 rounded-2xl bg-white/[0.07] p-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--cc-color-2)] font-[family-name:var(--font-display)] text-[15px] font-bold text-[var(--cc-color-1)]">
              {initial}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold">
                {userLabel}
              </span>
              <span className="block truncate text-[12px] text-white/60">
                {roleLabel}
              </span>
            </span>
            {introContent ? (
              <button
                type="button"
                onClick={openHelp}
                aria-label="What's on this screen?"
                title="What's on this screen?"
                className="grid size-8 shrink-0 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              >
                <CircleHelp className="size-[18px]" />
              </button>
            ) : null}
          </div>
        </div>
      </aside>

      <div
        className={[
          "relative flex min-h-0 min-w-0 flex-1 flex-col",
          mobilePaneScroll
            ? "overflow-hidden"
            : "touch-pan-y overflow-x-hidden overflow-y-auto",
          "lg:flex-row lg:overflow-hidden",
        ].join(" ")}
      >
        {/* Mobile header */}
        <header
          className="relative z-20 flex shrink-0 items-center gap-3 border-b border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-bg)_92%,transparent)] px-3 py-2 backdrop-blur sm:px-4 lg:hidden"
          style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}
        >
          <Link
            href={routes.home}
            aria-label={`${APP_NAME} home`}
            className="shrink-0"
          >
            <BrandLogo size={30} link={false} showName={false} />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate font-[family-name:var(--font-display)] text-[16px] leading-tight font-bold text-[var(--cc-color-1)]">
              {activeMeta?.label ?? APP_NAME}
            </p>
            <p className="truncate text-[11.5px] text-[var(--color-fg-muted)]">
              {roleLabel} · {userLabel}
            </p>
          </div>
          {introContent ? (
            <button
              type="button"
              onClick={openHelp}
              aria-label="What's on this screen?"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--cc-color-3)_10%,transparent)] text-[var(--cc-color-3)]"
            >
              <CircleHelp className="size-5" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--cc-color-1)] text-white"
            aria-label="Open all sections"
          >
            <MoreHorizontal className="size-5" />
          </button>
        </header>

        {/* Mobile map */}
        {showMap && !onLanding ? (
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
        {showMap && !onLanding ? (
          <div className="relative z-0 hidden min-h-0 min-w-0 flex-1 lg:block">
            <div className="absolute inset-0">{mapPanel}</div>
            {mapOverlay}
          </div>
        ) : null}

        {/* First visit to a tool: its landing page fills the screen */}
        {onLanding && landingContent ? (
          <main className="relative z-10 min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:px-8 md:pt-8 lg:flex lg:items-center lg:px-10 lg:py-8 xl:px-14">
            <FeatureLanding
              key={activeTab}
              content={landingContent}
              onEnter={comingSoon ? () => onTabChange("find") : landing.enter}
              onBack={
                activeTab === "home" ? undefined : () => onTabChange("home")
              }
            />
          </main>
        ) : null}

        {/* Content — hidden on full-map tabs */}
        {hideContent || onLanding ? null : (
          <main
            className={[
              "relative z-10 flex flex-col pb-[calc(5.75rem+env(safe-area-inset-bottom))] lg:min-h-0 lg:flex-1",
              isConnect
                ? "min-h-0 flex-1 overflow-hidden px-2 pt-2 sm:px-3 sm:pt-3 lg:overflow-hidden lg:px-4 lg:py-4 lg:pb-4"
                : [
                    "lg:overflow-y-auto lg:pb-5",
                    mobilePaneScroll
                      ? "min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch]"
                      : "min-h-min flex-none touch-pan-y overflow-visible",
                    isCentered
                      ? "px-3 pt-4 sm:px-4 sm:pt-5 lg:flex-1 lg:px-8 lg:pt-9"
                      : isSplit
                        ? "w-full shrink-0 px-3 pt-4 sm:px-4 lg:w-[min(100%,440px)] lg:max-w-[480px] lg:border-l lg:border-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] lg:px-5 lg:py-5 xl:max-w-[520px]"
                        : [
                            "px-3 pt-4 sm:px-4 sm:pt-5 lg:shrink-0 lg:border-l lg:border-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] lg:px-5 lg:py-5",
                            showMap
                              ? "lg:w-[min(100%,360px)] lg:max-w-[360px] xl:max-w-[380px]"
                              : "lg:max-w-2xl lg:flex-1 lg:px-8",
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
      <nav
        aria-label="Dashboard"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-bg-elevated)_96%,transparent)] px-1 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-20px_rgba(2,40,24,0.35)] backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-0.5 md:max-w-2xl">
          {mobileTabs.map(
            ({ id, label, icon: Icon, badge, mobileNavLabel }) => {
              const on = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  className={[
                    "relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-[12px] py-1 text-[10px] font-medium active:scale-[0.97] md:min-h-[58px] md:text-[11px]",
                    on
                      ? "font-semibold text-[var(--cc-color-1)]"
                      : "text-[var(--color-fg-muted)]",
                  ].join(" ")}
                >
                  <span className="relative grid h-7 w-12 place-items-center">
                    {on ? (
                      <motion.span
                        layoutId="dash-bottom-active"
                        className="absolute inset-0 rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_30%,transparent)]"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 34,
                        }}
                      />
                    ) : null}
                    <Icon
                      className={[
                        "relative size-5 shrink-0",
                        on ? "text-[var(--cc-color-3)]" : "",
                      ].join(" ")}
                    />
                  </span>
                  <span className="max-w-full truncate px-0.5">
                    {mobileNavLabel ?? label}
                  </span>
                  {badge ? (
                    <span className="absolute top-1.5 right-3 size-2 rounded-full bg-[var(--cc-color-2)] ring-2 ring-[var(--color-bg-elevated)]" />
                  ) : null}
                </button>
              );
            },
          )}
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
