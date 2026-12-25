"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Eye,
  Footprints,
  MapPin,
  Moon,
  Sun,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import {
  ComingSoonButton,
  ComingSoonCard,
  ComingSoonTag,
} from "@/components/marketing/coming-soon";
import { Float, MotionImage } from "@/components/marketing/motion-image";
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
import { isComingSoon } from "@/constants/coming-soon";
import { appTab, routes } from "@/constants/routes";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/** Kept in this tab only, so sign-up can pick up where the visitor left off. */
const DRAFT_KEY = "cc-walking-partner-draft";
const soon = isComingSoon("walking");

/* ---------- 1. Banner with the walk card ---------- */

function WalkCard() {
  const router = useRouter();
  const [meet, setMeet] = useState("");
  const [time, setTime] = useState("07:40");
  const [direction, setDirection] = useState<"to_work" | "from_work">(
    "to_work",
  );

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ meet, time, direction }),
      );
    } catch {
      /* storage can be blocked; the visitor simply re-enters it later */
    }
    router.push(routes.signUp);
  }

  const field =
    "flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-[var(--color-bg-muted)] px-4 py-3 ring-1 ring-transparent transition focus-within:bg-white focus-within:ring-[var(--cc-color-3)]";
  const input =
    "w-full min-w-0 bg-transparent text-[15px] font-semibold text-[var(--color-fg)] outline-none placeholder:font-medium placeholder:text-[var(--color-fg-muted)]";
  const label = "block text-[11.5px] font-medium text-[var(--color-fg-muted)]";

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-2.5 rounded-[1.75rem] bg-[var(--color-bg-elevated)] p-3 shadow-[0_30px_60px_-30px_rgba(2,88,51,0.5)] ring-1 ring-[var(--color-border)] lg:flex-row lg:items-stretch"
    >
      <div className="flex shrink-0 gap-1 rounded-2xl bg-[var(--color-bg-muted)] p-1.5">
        {(
          [
            ["to_work", "To work", Sun],
            ["from_work", "Home", Moon],
          ] as const
        ).map(([id, text, Icon]) => (
          <button
            key={id}
            type="button"
            aria-pressed={direction === id}
            onClick={() => setDirection(id)}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-[13.5px] font-semibold whitespace-nowrap transition-colors",
              direction === id
                ? "bg-[var(--cc-color-1)] text-white"
                : "text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]",
            )}
          >
            <Icon className="size-4" />
            {text}
          </button>
        ))}
      </div>
      <label className={field}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--cc-color-3)] text-white">
          <MapPin className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={label}>Where you start walking</span>
          <input
            value={meet}
            onChange={(e) => setMeet(e.target.value)}
            placeholder="Malir Cantt, Gate 2"
            className={input}
            autoComplete="off"
          />
        </span>
      </label>
      <label className={`${field} lg:max-w-[12rem]`}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_30%,transparent)] text-[var(--cc-color-1)]">
          <Clock className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={label}>Around</span>
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className={input}
          />
        </span>
      </label>
      <button
        type="submit"
        className="inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-2xl bg-[var(--cc-color-3)] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[var(--cc-color-1)] lg:h-auto"
      >
        <Footprints className="size-4" />
        Find a partner
      </button>
    </form>
  );
}

function Banner() {
  const reduce = useReducedMotion();

  return (
    <section
      data-snap-section
      className="relative flex flex-col overflow-hidden bg-[var(--color-bg)] lg:min-h-svh"
    >
      <div
        className={cn(
          "relative isolate flex-1 md:min-h-[36rem] lg:flex lg:min-h-0 lg:flex-col lg:justify-center",
          soon ? "min-h-[41rem]" : "min-h-[37rem]",
        )}
      >
        <motion.div
          className={cn(
            "absolute inset-x-0 bottom-0 -z-10 overflow-hidden md:top-[17rem] lg:top-0 lg:left-auto lg:w-[70%]",
            soon ? "top-[17rem]" : "top-[15.5rem]",
          )}
          initial={reduce ? false : { opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.4, ease }}
        >
          <Image
            src="/images/landing/cc-walk-path.jpg"
            alt="Two men in shalwar kameez walking together down a tree-lined path in autumn"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 70vw"
            className="object-cover object-[45%_20%] motion-safe:animate-[cc-kenburns_30s_ease-in-out_infinite_alternate] lg:object-[50%_10%]"
          />
        </motion.div>
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,var(--color-bg)_0%,var(--color-bg)_42%,transparent_56%)] lg:bg-[linear-gradient(90deg,var(--color-bg)_0%,var(--color-bg)_30%,color-mix(in_srgb,var(--color-bg)_70%,transparent)_44%,transparent_64%)]"
        />

        <Wrap className="short:pt-[calc(4.5rem+1.5rem)] short:pb-24 pt-[calc(4rem+3.5rem+env(safe-area-inset-top))] md:pt-[calc(4.5rem+4rem)] lg:pt-[calc(4.5rem+2rem)] lg:pb-28">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease }}
            className="max-w-md md:max-w-xl lg:max-w-md"
          >
            {soon ? (
              <div className="mb-3">
                <ComingSoonTag />
              </div>
            ) : null}
            <h1 className="short:text-[2.75rem] font-[family-name:var(--font-display)] text-[clamp(2.4rem,5vw,3.6rem)] leading-[1.04] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
              Walking partner
            </h1>
            <p className="short:mt-3 mt-4 max-w-sm text-[17px] leading-relaxed text-[var(--color-fg-secondary)] md:max-w-lg md:text-[18px] lg:max-w-sm">
              The walk from the bus stop or the gate is the part of the commute
              you do alone. It doesn&apos;t have to be.
            </p>
          </motion.div>
        </Wrap>
      </div>

      <div className="relative -mt-16 md:-mt-24 lg:-mt-28">
        <div
          aria-hidden
          className="absolute inset-x-0 top-[3.9rem] bottom-0 bg-[var(--color-bg)] md:top-[5.9rem] lg:top-[6.9rem]"
        />
        <svg
          aria-hidden
          viewBox="0 0 1440 140"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-0 h-16 w-full md:h-24 lg:h-28"
        >
          <path
            d="M0 90 C 280 30, 560 30, 820 80 S 1240 140, 1440 60 V140 H0 Z"
            fill="var(--color-bg)"
          />
          <motion.path
            d="M0 90 C 280 30, 560 30, 820 80 S 1240 140, 1440 60"
            fill="none"
            stroke="var(--cc-color-2)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="2 12"
            vectorEffect="non-scaling-stroke"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 2, delay: 0.6, ease: "easeInOut" }}
          />
        </svg>

        <Wrap className="short:pt-16 short:pb-8 relative pt-14 pb-12 md:pt-20 lg:pt-20 lg:pb-12">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.5, ease }}
          >
            {soon ? (
              <ComingSoonCard
                title="Walking partner isn't open yet"
                body="We're still working on it. Below is how it will work."
              />
            ) : (
              <>
                <WalkCard />
                <p className="mt-3 px-2 text-[13px] text-[var(--color-fg-muted)]">
                  Free, and separate from rides. You don&apos;t need a car or a
                  seat to use it.
                </p>
              </>
            )}
          </motion.div>
        </Wrap>
      </div>
    </section>
  );
}

/* ---------- 2. Post your walk ---------- */

const paces = ["Relaxed", "Normal", "Brisk"] as const;

function YourWalkCard() {
  const reduce = useReducedMotion();
  const rows = [
    { icon: MapPin, label: "Start", value: "Malir Cantt, Gate 2" },
    { icon: Clock, label: "Around", value: "7:40 AM, to work" },
    { icon: CalendarDays, label: "Days", value: "Mon to Fri" },
  ] as const;

  return (
    <div className="relative rounded-[2rem] bg-[var(--color-bg-elevated)] p-6 shadow-[0_40px_80px_-40px_rgba(2,88,51,0.5)] ring-1 ring-[var(--color-border)]">
      <div className="flex items-center justify-between gap-3">
        <p className="font-[family-name:var(--font-display)] text-[17px] font-bold text-[var(--cc-color-1)]">
          Your walk
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_18%,transparent)] px-3 py-1 text-[12px] font-semibold text-[var(--cc-color-1)]">
          <Eye className="size-3.5" />
          Visible to partners
        </span>
      </div>
      <ul className="short:mt-3 mt-4 space-y-2">
        {rows.map((row, i) => (
          <motion.li
            key={row.label}
            className="flex items-center gap-3 rounded-2xl bg-[var(--color-bg-muted)] px-4 py-2.5"
            initial={reduce ? false : { opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.45, delay: 0.3 + i * 0.1, ease }}
          >
            <row.icon className="size-4 shrink-0 text-[var(--cc-color-3)]" />
            <span className="flex-1 text-[13px] text-[var(--color-fg-muted)]">
              {row.label}
            </span>
            <span className="text-[14px] font-semibold">{row.value}</span>
          </motion.li>
        ))}
      </ul>

      <div className="short:mt-4 mt-5">
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] font-semibold">Longest walk</span>
          <span className="text-[13px] text-[var(--color-fg-muted)]">
            15 min
          </span>
        </div>
        <div className="relative mt-2 h-2 rounded-full bg-[var(--color-bg-muted)]">
          <motion.span
            className="absolute inset-y-0 left-0 rounded-full bg-[var(--cc-color-3)]"
            initial={reduce ? false : { width: "0%" }}
            whileInView={{ width: "50%" }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.9, delay: 0.6, ease }}
          />
          <motion.span
            className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[var(--cc-color-1)] shadow"
            initial={reduce ? false : { left: "0%" }}
            whileInView={{ left: "50%" }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.9, delay: 0.6, ease }}
          />
        </div>
      </div>

      <div className="short:mt-4 mt-5">
        <span className="text-[13px] font-semibold">Pace</span>
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-[var(--color-bg-muted)] p-1">
          {paces.map((p) => (
            <span
              key={p}
              className={cn(
                "rounded-lg py-1.5 text-center text-[12.5px] font-semibold",
                p === "Normal"
                  ? "bg-[var(--cc-color-1)] text-white"
                  : "text-[var(--color-fg-muted)]",
              )}
            >
              {p}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function PostYourWalk() {
  return (
    <Screen id="your-walk" className="bg-[var(--color-bg-muted)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
        <Reveal>
          <Eyebrow>How it works</Eyebrow>
          <Heading>Tell us where you start walking, and when.</Heading>
          <Lead>
            Add the spot you set off from, the time, and the days. Say how far
            you&apos;re happy to walk and how fast you like to go. We match you
            with people walking the same stretch at the same time.
          </Lead>
          <ul className="short:mt-5 short:space-y-2.5 mt-7 space-y-3 text-[15.5px] text-[var(--color-fg-secondary)]">
            {[
              "Separate walks for the morning and the way home",
              "People who walk at your pace come up first",
              "Hide yourself from matches whenever you like",
            ].map((line) => (
              <li key={line} className="flex items-start gap-3">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[var(--cc-color-3)] text-white">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {line}
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.1} className="relative mx-auto w-full max-w-md">
          <div
            aria-hidden
            className="absolute -inset-6 rounded-[46%_54%_42%_58%/55%_45%_55%_45%] bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)]"
          />
          <YourWalkCard />
        </Reveal>
      </Wrap>
    </Screen>
  );
}

/* ---------- 3. See who it is first ---------- */

function SeeWhoFirst() {
  return (
    <Screen id="who" className="bg-[var(--color-bg)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
        <Reveal className="relative order-2 lg:order-1">
          <MotionImage
            src="/images/landing/cc-walk-women.jpg"
            alt="Two women talking as they walk along a tree-lined pavement"
            sizes="(max-width: 1024px) 100vw, 600px"
            reveal="left"
            className="aspect-[4/3] rounded-[2rem] rounded-tr-[9rem] rounded-bl-[9rem] lg:aspect-auto lg:h-[min(60svh,31rem)]"
            imgClassName="object-[center_35%]"
          />
          <Float className="absolute -bottom-5 left-4 sm:left-8" delay={0.5}>
            <div className="flex items-center gap-3 rounded-2xl bg-[var(--color-bg-elevated)] px-4 py-3 shadow-xl ring-1 ring-[var(--color-border)]">
              <span className="grid size-9 place-items-center rounded-full bg-[var(--cc-color-1)] text-white">
                <Check className="size-4" strokeWidth={3} />
              </span>
              <span>
                <span className="block text-[12px] text-[var(--color-fg-muted)]">
                  Same gate, same time
                </span>
                <span className="block text-[14px] font-semibold">
                  Sana · 7:40 · 12 min walk
                </span>
              </span>
            </div>
          </Float>
        </Reveal>

        <Reveal delay={0.08} className="order-1 lg:order-2">
          <Eyebrow>Before you walk</Eyebrow>
          <Heading>You see who it is before you set off together.</Heading>
          <Lead>
            Each match shows their area, the time they leave, how long their
            walk is and their pace. If it feels right, send a request. If not,
            scroll past. Nobody is told.
          </Lead>
          <p className="short:mt-5 mt-7 border-l-[3px] border-[var(--cc-color-2)] pl-4 text-[15.5px] leading-relaxed text-[var(--color-fg-secondary)]">
            Not in the mood to talk this week? Switch yourself off, and switch
            back on when you are.
          </p>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

/* ---------- 4. The walk home ---------- */

function WalkHome() {
  return (
    <Screen id="evenings" className="bg-[var(--color-bg-muted)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1fr_0.8fr] lg:gap-20">
        <Reveal>
          <Eyebrow>Especially in the evening</Eyebrow>
          <Heading>The same ten minutes feel longer after dark.</Heading>
          <Lead>
            Street lights out, the lane emptier than it was at eight, a phone on
            low battery. Add your walk home as well, and there&apos;s someone
            from your area going the same way.
          </Lead>
          <div className="short:mt-6 mt-8 grid max-w-md grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[var(--color-bg-elevated)] p-4 ring-1 ring-[var(--color-border)]">
              <Sun className="size-5 text-[var(--cc-color-3)]" />
              <p className="mt-2 font-[family-name:var(--font-display)] text-[15px] font-bold text-[var(--cc-color-1)]">
                Morning walk
              </p>
              <p className="mt-0.5 text-[13.5px] leading-snug text-[var(--color-fg-secondary)]">
                Stop or gate to the office door.
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--cc-color-1)] p-4 text-white">
              <Moon className="size-5 text-[var(--cc-color-2)]" />
              <p className="mt-2 font-[family-name:var(--font-display)] text-[15px] font-bold">
                Walk home
              </p>
              <p className="mt-0.5 text-[13.5px] leading-snug text-white/75">
                Office door back to the stop.
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal
          delay={0.1}
          className="relative mx-auto w-full max-w-sm lg:max-w-none"
        >
          <div
            aria-hidden
            className="absolute -top-3 -right-3 bottom-6 left-6 rounded-t-full rounded-b-[2rem] border-2 border-[color-mix(in_srgb,var(--cc-color-2)_60%,transparent)]"
          />
          <MotionImage
            src="/images/landing/cc-walk-alone.jpg"
            alt="A woman in shalwar kameez and a red dupatta walking alone down a residential lane"
            sizes="(max-width: 1024px) 100vw, 420px"
            reveal="up"
            className="aspect-[4/5] rounded-t-full rounded-b-[2rem] lg:aspect-auto lg:h-[min(64svh,34rem)]"
            imgClassName="object-[center_40%]"
          />
        </Reveal>
      </Wrap>
    </Screen>
  );
}

/* ---------- 5. Closing ---------- */

function Closing() {
  return (
    <Screen id="start" className="bg-[var(--cc-color-1)]">
      <svg
        aria-hidden
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <path
          d="M-40 560 C 260 470, 420 620, 720 520 S 1180 300, 1500 360"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="2"
          strokeDasharray="4 14"
          fill="none"
        />
      </svg>
      <Wrap className="relative text-center">
        <Reveal className="mx-auto max-w-2xl">
          <Eyebrow light>
            {soon ? "Coming soon" : "Start tomorrow morning"}
          </Eyebrow>
          <Heading light>Someone walks your lane at 7:40 too.</Heading>
          <p className="mx-auto mt-5 max-w-lg text-[17px] leading-relaxed text-white/75">
            {soon
              ? "You'll be able to add your walk here once it opens."
              : "Add your walk once. You'll see who else is on it."}
          </p>
          <div className="short:mt-7 mt-9 flex flex-wrap justify-center gap-3">
            {soon ? (
              <ComingSoonButton light />
            ) : (
              <Link
                href={appTab("walking")}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[var(--cc-color-1)] transition-colors hover:bg-[var(--cc-color-2)]"
              >
                Find a walking partner
                <ArrowRight className="size-4" />
              </Link>
            )}
            <Link
              href={routes.findRide}
              className="inline-flex h-12 items-center rounded-full border border-white/30 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-white/10"
            >
              I need a ride, not a walk
            </Link>
          </div>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

export function WalkingPartnerPage() {
  return (
    <SiteShell>
      <SectionScroller />
      <div data-snap-page>
        <Banner />
        <PostYourWalk />
        <SeeWhoFirst />
        <WalkHome />
        <Closing />
      </div>
    </SiteShell>
  );
}
