"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  AtSign,
  Building2,
  Clock,
  GraduationCap,
  HandCoins,
  Heart,
  Home,
  Camera,
  Briefcase,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";

import { ClosingBand, SideNote } from "@/components/marketing/blocks";
import { Float, MotionImage } from "@/components/marketing/motion-image";
import { BannerFacts, PageBanner } from "@/components/marketing/page-banner";
import { Reveal } from "@/components/marketing/reveal";
import {
  Eyebrow,
  Heading,
  Lead,
  Screen,
  Wrap,
} from "@/components/marketing/screen";
import { SectionScroller } from "@/components/marketing/section-scroller";
import { SiteShell } from "@/components/marketing/site-shell";
import { siteConfig } from "@/config/site";
import { routes } from "@/constants/routes";

const ease = [0.22, 1, 0.36, 1] as const;

function Circles() {
  return (
    <Screen id="circles" className="bg-[var(--color-bg-muted)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
        <Reveal className="relative order-2 lg:order-1">
          <MotionImage
            src="/images/landing/cc-pg-community2.jpg"
            alt="Three colleagues in shalwar kameez and a green chador standing together outdoors"
            sizes="(max-width: 1024px) 100vw, 600px"
            reveal="left"
            className="aspect-[4/3] rounded-[2rem] rounded-tl-[10rem] lg:aspect-auto lg:h-[min(60svh,31rem)]"
            imgClassName="object-[center_30%]"
          />
          <Float className="absolute right-4 -bottom-5 sm:right-8" delay={0.5}>
            <div className="rounded-2xl bg-[var(--color-bg-elevated)] px-4 py-3 shadow-xl ring-1 ring-[var(--color-border)]">
              <span className="block text-[12px] text-[var(--color-fg-muted)]">
                Your circle
              </span>
              <span className="block text-[14px] font-semibold">
                Same building, same 8:15
              </span>
            </div>
          </Float>
        </Reveal>
        <Reveal delay={0.08} className="order-1 lg:order-2">
          <Eyebrow>Circles, not crowds</Eyebrow>
          <Heading>
            The people you ride with are people you&apos;d recognise.
          </Heading>
          <Lead>
            Matches come from the places you already belong to: the office
            floor, the campus, the block you live on. So the person in the
            driver&apos;s seat is rarely a stranger for long. By the second
            week, they&apos;re the one who saves you the front seat.
          </Lead>
          <SideNote>
            A circle isn&apos;t a group chat you have to keep up with. It&apos;s
            just who shows up when you look for a ride.
          </SideNote>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

const principles = [
  {
    icon: Clock,
    title: "Be where you said, when you said",
    body: "Five minutes late every day costs someone else their morning.",
  },
  {
    icon: Heart,
    title: "Treat the car like a shared space",
    body: "Ask before the AC, the music or the window. Keep calls short.",
  },
  {
    icon: HandCoins,
    title: "Keep money simple and fair",
    body: "Agree the split up front and settle it on time. No surprises.",
  },
  {
    icon: ShieldCheck,
    title: "Look out for each other",
    body: "If something isn't right, say so, and report it to us.",
  },
] as const;

function Principles() {
  const reduce = useReducedMotion();
  return (
    <Screen id="principles" className="bg-[var(--color-bg)]">
      <Wrap>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal className="max-w-2xl">
            <Eyebrow>How we ride together</Eyebrow>
            <Heading>Four things every member signs up to.</Heading>
          </Reveal>
          <Reveal delay={0.05}>
            <Link
              href={routes.guidelines}
              className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--cc-color-3)] hover:underline"
            >
              Read the full guidelines
              <ArrowUpRight className="size-4" />
            </Link>
          </Reveal>
        </div>
        <ol className="short:mt-7 mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {principles.map((p, i) => (
            <motion.li
              key={p.title}
              initial={reduce ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.5, delay: 0.1 + i * 0.1, ease }}
              className={
                i % 2 === 0
                  ? "short:p-5 rounded-[1.75rem] rounded-tr-[4rem] bg-[var(--color-bg-elevated)] p-6 ring-1 ring-[var(--color-border)]"
                  : "short:p-5 rounded-[1.75rem] rounded-bl-[4rem] bg-[var(--cc-color-1)] p-6 text-white"
              }
            >
              <span
                className={
                  i % 2 === 0
                    ? "grid size-11 place-items-center rounded-2xl bg-[var(--cc-color-1)] text-white"
                    : "grid size-11 place-items-center rounded-2xl bg-white/10 text-[var(--cc-color-2)]"
                }
              >
                <p.icon className="size-5" />
              </span>
              <h3
                className={
                  i % 2 === 0
                    ? "mt-4 font-[family-name:var(--font-display)] text-[17px] leading-snug font-bold text-[var(--cc-color-1)]"
                    : "mt-4 font-[family-name:var(--font-display)] text-[17px] leading-snug font-bold"
                }
              >
                {p.title}
              </h3>
              <p
                className={
                  i % 2 === 0
                    ? "mt-2 text-[14.5px] leading-snug text-[var(--color-fg-secondary)]"
                    : "mt-2 text-[14.5px] leading-snug text-white/75"
                }
              >
                {p.body}
              </p>
            </motion.li>
          ))}
        </ol>
      </Wrap>
    </Screen>
  );
}

function BringYourPeople() {
  return (
    <Screen id="bring-your-people" className="bg-[var(--color-bg-muted)]">
      <Wrap className="grid items-center gap-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
        <Reveal>
          <Eyebrow>Bring your people</Eyebrow>
          <Heading>A circle grows faster when someone starts it.</Heading>
          <Lead>
            If you run HR, facilities or a student society, you can open
            CommuCircle to your people as a group. Fewer cars in the lot, fewer
            late arrivals, and a perk people actually use.
          </Lead>
          <div className="short:mt-6 mt-8 flex flex-wrap gap-3">
            <Link
              href={routes.companies}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--cc-color-3)] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[var(--cc-color-1)]"
            >
              <Building2 className="size-4" />
              For companies
            </Link>
            <Link
              href={routes.universities}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-[var(--color-border-strong)] px-6 text-[15px] font-semibold transition-colors hover:bg-[var(--color-bg-elevated)]"
            >
              <GraduationCap className="size-4" />
              For universities
            </Link>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="rounded-[2rem] bg-[var(--cc-color-1)] p-7 text-white">
            <p className="font-[family-name:var(--font-display)] text-[22px] font-extrabold">
              Follow along
            </p>
            <p className="mt-2 text-[15px] leading-relaxed text-white/75">
              New areas, new campuses and the odd story from the road. We post
              when there&apos;s something worth saying.
            </p>
            <div className="mt-6 grid gap-2.5">
              {[
                {
                  href: siteConfig.social.linkedin,
                  label: "LinkedIn",
                  icon: Briefcase,
                },
                {
                  href: siteConfig.social.instagram,
                  label: "Instagram",
                  icon: Camera,
                },
                { href: siteConfig.social.x, label: "X", icon: AtSign },
              ].map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-2xl bg-white/[0.07] px-5 py-3.5 text-[15px] font-semibold ring-1 ring-white/10 transition-colors hover:bg-white/[0.14]"
                >
                  <span className="flex items-center gap-3">
                    <s.icon className="size-4 text-[var(--cc-color-2)]" />
                    {s.label}
                  </span>
                  <ArrowUpRight className="size-4 text-white/60" />
                </a>
              ))}
            </div>
          </div>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

export function CommunityPage() {
  return (
    <SiteShell>
      <SectionScroller />
      <div data-snap-page>
        <PageBanner
          title="Community"
          lead="Offices, campuses and neighbourhoods. The commute gets easier when it's shared with people you'll see again."
          image="/images/landing/cc-pg-community.jpg"
          imageAlt="A group of young colleagues laughing together around a table"
          imageClassName="object-[55%_45%]"
          curve="hill"
        >
          <BannerFacts
            items={[
              {
                icon: Building2,
                title: "Offices",
                body: "Colleagues on the same floor, the same shift.",
                href: routes.companies,
              },
              {
                icon: GraduationCap,
                title: "Campuses",
                body: "Students and staff heading to the same gate.",
                href: routes.universities,
              },
              {
                icon: Home,
                title: "Neighbourhoods",
                body: "The family two streets over who leave at 8 too.",
                href: "#circles",
              },
            ]}
          />
        </PageBanner>
        <Circles />
        <Principles />
        <BringYourPeople />
        <ClosingBand
          eyebrow="Join the circle"
          title="Your commute already has a community. Come and meet it."
          body="Sign up free, add your route, and see who's on it."
          primary={{ href: routes.signUp, label: "Create free account" }}
          secondary={{ href: routes.howItWorks, label: "See how it works" }}
        />
      </div>
    </SiteShell>
  );
}
