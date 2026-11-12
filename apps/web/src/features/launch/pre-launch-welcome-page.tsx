"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { BrandLogo } from "@/components/brand-logo";
import { APP_NAME } from "@/constants/app";
import { routes } from "@/constants/routes";
import {
  formatLaunchDateLabel,
  formatLaunchTimezoneLabel,
} from "@/config/launch";
import { siteConfig } from "@/config/site";
import { getMe } from "@/features/auth/api";
import { AuthGate } from "@/features/auth/auth-gate";
import { LaunchCountdown } from "@/features/launch/launch-countdown";
import { pathAfterOnboardingComplete } from "@/features/launch/launch-routing";
import { useLaunchState } from "@/hooks/use-launch-state";

const HERO_ART = "/images/landing/Banner_commu.png";
const ease = [0.22, 1, 0.36, 1] as const;

function SocialIconLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="flex size-10 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-fg-secondary)] transition-[var(--transition-colors)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]"
    >
      {children}
    </a>
  );
}

function PreLaunchWelcomeFlow() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const launch = useLaunchState();
  const launchLabel = formatLaunchDateLabel(launch.launchDate);
  const tzLabel = formatLaunchTimezoneLabel();

  useEffect(() => {
    if (!launch.launched) return;
    void getMe().then((me) => {
      router.replace(pathAfterOnboardingComplete(me));
    });
  }, [launch.launched, router]);

  return (
    <div className="relative min-h-svh overflow-hidden bg-[var(--color-bg)]">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_-15%,color-mix(in_srgb,var(--color-brand)_14%,transparent),transparent_58%),radial-gradient(ellipse_50%_40%_at_100%_100%,color-mix(in_srgb,var(--color-brand)_8%,transparent),transparent_50%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
        aria-hidden
      />

      <div className="relative mx-auto flex min-h-svh w-full max-w-6xl flex-col px-5 py-10 sm:px-8 lg:px-12 lg:py-14">
        <header className="relative z-10 flex items-center justify-between gap-4">
          <BrandLogo size={48} link={false} />
          {!launch.launched ? (
            <Link
              href={routes.scheduleEdit}
              className="text-[13px] font-medium text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-brand)]"
            >
              Edit schedule
            </Link>
          ) : null}
        </header>

        <div className="relative z-10 mt-10 flex flex-1 flex-col items-center gap-12 lg:mt-14 lg:flex-row lg:items-center lg:gap-16">
          <motion.div
            className="flex w-full max-w-xl flex-col items-center text-center lg:items-start lg:text-left"
            initial={reduce ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease }}
          >
            {launch.launched ? (
              <>
                <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[var(--color-brand)]">
                  We&apos;re live
                </p>
                <h1 className="mt-4 font-[family-name:var(--font-display)] text-[clamp(2.25rem,5vw,3.5rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[var(--color-fg)]">
                  {APP_NAME} has launched
                </h1>
                <p className="mt-5 max-w-md text-[17px] leading-relaxed text-[var(--color-fg-muted)]">
                  Your account and weekly schedule are ready. Opening your
                  experience now.
                </p>
                <div className="mt-10 flex w-full max-w-md flex-col gap-3 sm:flex-row">
                  <Button
                    type="button"
                    size="lg"
                    className="w-full sm:w-auto"
                    onClick={() => {
                      void getMe().then((me) =>
                        router.push(pathAfterOnboardingComplete(me)),
                      );
                    }}
                  >
                    Enter {APP_NAME}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[var(--color-brand)]">
                  You&apos;re on the list
                </p>
                <h1 className="mt-4 font-[family-name:var(--font-display)] text-[clamp(2.4rem,5.5vw,3.75rem)] font-bold leading-[1.05] tracking-[-0.03em] text-[var(--color-fg)]">
                  {APP_NAME}
                </h1>
                <p className="mt-3 max-w-md font-[family-name:var(--font-display)] text-[clamp(1.35rem,3vw,1.85rem)] font-semibold leading-snug tracking-tight text-[var(--color-fg)]">
                  See you on {launchLabel}
                </p>
                <p className="mt-5 max-w-md text-[17px] leading-relaxed text-[var(--color-fg-muted)]">
                  Thanks for joining early. Your profile and weekly rhythm are
                  saved. Matching, rides, and chat unlock when we go live.
                </p>

                <p className="mt-8 text-[13px] font-medium text-[var(--color-fg-secondary)]">
                  Midnight {tzLabel}
                  <span className="mx-2 text-[var(--color-fg-muted)]">·</span>
                  <span className="text-[var(--color-fg-muted)]">Pakistan</span>
                </p>

                <div className="mt-6 w-full max-w-md">
                  <LaunchCountdown
                    msUntilLaunch={launch.msUntilLaunch}
                    launched={launch.launched}
                  />
                </div>

                <div
                  className="mt-10 flex items-center gap-3"
                  aria-label="Follow CommuCircle"
                >
                  <SocialIconLink
                    href={siteConfig.social.linkedin}
                    label="LinkedIn"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="size-[18px]"
                      fill="currentColor"
                      aria-hidden
                    >
                      <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.73V1.73C24 .77 23.21 0 22.23 0z" />
                    </svg>
                  </SocialIconLink>
                  <SocialIconLink
                    href={siteConfig.social.instagram}
                    label="Instagram"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="size-[18px]"
                      fill="currentColor"
                      aria-hidden
                    >
                      <path d="M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92-.06-1.27-.07-1.64-.07-4.85s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16zm0-2.16C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98 1.28.06 1.69.07 4.95.07s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95C23.73 2.7 21.31.27 16.95.07 15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.41-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88z" />
                    </svg>
                  </SocialIconLink>
                  <SocialIconLink href={siteConfig.social.x} label="X (Twitter)">
                    <svg
                      viewBox="0 0 24 24"
                      className="size-4"
                      fill="currentColor"
                      aria-hidden
                    >
                      <path d="M18.9 1.15h3.37l-7.37 8.43L24 22.85h-7.42l-5.81-7.6-6.65 7.6H.73l7.88-9.01L0 1.15h7.61l5.25 6.94 6.04-6.94zm-1.18 19.5h1.87L6.42 3.07H4.41l13.31 17.58z" />
                    </svg>
                  </SocialIconLink>
                </div>

                <p className="mt-8 max-w-sm text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
                  Close this tab anytime. Your spot is reserved. We&apos;ll be
                  ready when launch day arrives.
                </p>

                <div className="mt-6">
                  <Button asChild variant="ghost" size="sm">
                    <Link href={routes.home}>Back to home</Link>
                  </Button>
                </div>
              </>
            )}
          </motion.div>

          <motion.div
            className="relative w-full max-w-lg flex-1 lg:max-w-none"
            initial={reduce ? false : { opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.12, ease }}
          >
            <motion.div
              className="relative mx-auto aspect-[767/325] w-full max-w-[640px] lg:max-w-none"
              animate={
                reduce || launch.launched ? undefined : { y: [0, -10, 0] }
              }
              transition={
                reduce
                  ? undefined
                  : {
                      duration: 6,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }
              }
            >
              <div
                className="absolute -inset-6 rounded-[40px] bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--color-brand)_12%,transparent),transparent_70%)]"
                aria-hidden
              />
              <Image
                src={HERO_ART}
                alt="CommuCircle trusted daily commute"
                width={767}
                height={325}
                priority
                className="relative z-10 h-auto w-full object-contain drop-shadow-[0_24px_48px_rgb(2_88_51/0.12)]"
              />
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export function PreLaunchWelcomePage() {
  return (
    <AuthGate expectStep="pre_launch_ready">
      <PreLaunchWelcomeFlow />
    </AuthGate>
  );
}
