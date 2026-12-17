"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Flag,
  MapPin,
  Search,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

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
import { appTab, routes } from "@/constants/routes";

const ease = [0.22, 1, 0.36, 1] as const;

/** Kept in this tab only, so sign-up can pick up where the visitor left off. */
const DRAFT_KEY = "cc-find-ride-draft";

/* ---------- 1. Banner with the search card ---------- */

function SearchCard() {
  const router = useRouter();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [time, setTime] = useState("08:15");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ from, to, time }));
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
      <label className={field}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--cc-color-3)] text-white">
          <MapPin className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={label}>Leaving from</span>
          <input
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            placeholder="Gulshan-e-Iqbal"
            className={input}
            autoComplete="off"
          />
        </span>
      </label>
      <label className={field}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--cc-color-1)] text-white">
          <Flag className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={label}>Going to</span>
          <input
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="Your office or campus"
            className={input}
            autoComplete="off"
          />
        </span>
      </label>
      <label className={`${field} lg:max-w-[11rem]`}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_30%,transparent)] text-[var(--cc-color-1)]">
          <Clock className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={label}>Usually leave</span>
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
        <Search className="size-4" />
        See who&apos;s on my road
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
      <div className="relative isolate min-h-[34rem] flex-1 md:min-h-[30rem] lg:flex lg:min-h-0 lg:flex-col lg:justify-center">
        <motion.div
          className="absolute inset-x-0 top-[12.5rem] bottom-0 -z-10 overflow-hidden md:top-[13rem] lg:top-0 lg:left-auto lg:w-[70%]"
          initial={reduce ? false : { opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.4, ease }}
        >
          <Image
            src="/images/landing/cc-find-woman.jpg"
            alt="A woman in a hijab checking her phone on a city pavement"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 70vw"
            className="object-cover object-[62%_22%] motion-safe:animate-[cc-kenburns_30s_ease-in-out_infinite_alternate] lg:object-[72%_30%]"
          />
        </motion.div>
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,var(--color-bg)_0%,var(--color-bg)_36%,transparent_52%)] lg:bg-[linear-gradient(90deg,var(--color-bg)_0%,var(--color-bg)_30%,color-mix(in_srgb,var(--color-bg)_70%,transparent)_44%,transparent_64%)]"
        />

        <Wrap className="short:pt-[calc(4.5rem+1.5rem)] short:pb-24 pt-[calc(4rem+3.5rem+env(safe-area-inset-top))] md:pt-[calc(4.5rem+4rem)] lg:pt-[calc(4.5rem+2rem)] lg:pb-28">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease }}
            className="max-w-md"
          >
            <h1 className="short:text-[2.75rem] font-[family-name:var(--font-display)] text-[clamp(2.4rem,5vw,3.6rem)] leading-[1.04] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
              Find a ride
            </h1>
            <p className="short:mt-3 mt-4 max-w-sm text-[17px] leading-relaxed text-[var(--color-fg-secondary)] md:text-[18px]">
              Someone already drives past your street every morning. Let&apos;s
              find them.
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
            d="M0 30 C 240 20, 520 120, 860 110 S 1300 40, 1440 60 V140 H0 Z"
            fill="var(--color-bg)"
          />
          <motion.path
            d="M0 30 C 240 20, 520 120, 860 110 S 1300 40, 1440 60"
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
            <SearchCard />
            <p className="mt-3 px-2 text-[13px] text-[var(--color-fg-muted)]">
              Free to join. We&apos;ll ask you to make an account before showing
              anyone&apos;s profile.
            </p>
          </motion.div>
        </Wrap>
      </div>
    </section>
  );
}

/* ---------- 2. Matched along the road ---------- */

function AlongTheRoad() {
  return (
    <Screen id="along-the-road" className="bg-[var(--color-bg-muted)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
        <Reveal className="relative order-2 lg:order-1">
          <MotionImage
            src="/images/landing/cc-find-road.jpg"
            alt="A tree-lined road in Lahore with a rickshaw and motorbikes in the morning"
            sizes="(max-width: 1024px) 100vw, 600px"
            reveal="left"
            className="aspect-[4/3] rounded-[2rem] rounded-tl-[10rem] lg:aspect-auto lg:h-[min(62svh,32rem)]"
            imgClassName="object-[center_60%]"
          />
          <Float className="absolute right-4 -bottom-5 sm:right-8" delay={0.5}>
            <div className="rounded-2xl bg-[var(--color-bg-elevated)] px-4 py-3 shadow-xl ring-1 ring-[var(--color-border)]">
              <span className="block text-[12px] text-[var(--color-fg-muted)]">
                Picks you up on the way
              </span>
              <span className="block text-[14px] font-semibold">
                Nipa Chowrangi · 8:20
              </span>
            </div>
          </Float>
        </Reveal>

        <Reveal delay={0.08} className="order-1 lg:order-2">
          <Eyebrow>How matching works</Eyebrow>
          <Heading>We look along the road, not just at the start.</Heading>
          <Lead>
            The Captain who suits you might live three areas away. What matters
            is that their route passes yours, at about the time you leave. So we
            compare the whole road and the stops on it, not only where people
            begin.
          </Lead>
          <ul className="short:mt-5 short:space-y-2.5 mt-7 space-y-3 text-[15.5px] text-[var(--color-fg-secondary)]">
            {[
              "Routes that overlap yours, start to finish or part of the way",
              "Leaving around the same time, on the same days",
              "A stop near you that's already on their road",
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
      </Wrap>
    </Screen>
  );
}

/* ---------- 3. What you see before you ask ---------- */

function MatchCard() {
  const reduce = useReducedMotion();
  const rows = [
    { icon: MapPin, label: "Passes your stop", value: "Nipa Chowrangi · 8:20" },
    { icon: Flag, label: "Heading to", value: "I.I. Chundrigar Road" },
    { icon: CalendarDays, label: "Drives", value: "Mon to Fri" },
  ] as const;

  return (
    <div className="relative rounded-[2rem] bg-[var(--color-bg-elevated)] p-6 shadow-[0_40px_80px_-40px_rgba(2,88,51,0.5)] ring-1 ring-[var(--color-border)]">
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-[var(--cc-color-1)] font-[family-name:var(--font-display)] text-[18px] font-bold text-white">
          HR
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-[family-name:var(--font-display)] text-[18px] font-bold">
            Hamza R.
          </span>
          <span className="block text-[13px] text-[var(--color-fg-muted)]">
            Captain · works on I.I. Chundrigar
          </span>
        </span>
        <span className="rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_18%,transparent)] px-3 py-1 text-[12px] font-semibold text-[var(--cc-color-1)]">
          2 seats
        </span>
      </div>
      <ul className="short:mt-4 mt-5 space-y-2">
        {rows.map((row, i) => (
          <motion.li
            key={row.label}
            className="flex items-center gap-3 rounded-2xl bg-[var(--color-bg-muted)] px-4 py-2.5"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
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
      <div className="short:mt-4 mt-5 grid grid-cols-2 gap-2">
        <span className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--cc-color-3)] text-[14px] font-semibold text-white">
          Request a seat
        </span>
        <span className="inline-flex h-11 items-center justify-center rounded-full border border-[var(--color-border-strong)] text-[14px] font-semibold">
          Not now
        </span>
      </div>
    </div>
  );
}

function BeforeYouAsk() {
  return (
    <Screen id="before-you-ask" className="bg-[var(--color-bg)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
        <Reveal>
          <Eyebrow>Before you ask</Eyebrow>
          <Heading>You know who&apos;s driving before you get in.</Heading>
          <Lead>
            Every match comes with a profile: who they are, the road they take
            and when they leave. They see yours too. You send a request only
            when it feels right, and nothing is fixed until they accept.
          </Lead>
          <p className="short:mt-5 mt-7 border-l-[3px] border-[var(--cc-color-2)] pl-4 text-[15.5px] leading-relaxed text-[var(--color-fg-secondary)]">
            Saying no costs nothing. If a match doesn&apos;t feel right, just
            don&apos;t send the request.
          </p>
        </Reveal>

        <Reveal delay={0.1} className="relative mx-auto w-full max-w-md">
          <div
            aria-hidden
            className="absolute -top-10 -right-10 h-[70%] w-[70%] overflow-hidden rounded-[3rem] rounded-tr-[8rem] opacity-90"
          >
            <Image
              src="/images/landing/cc-find-front.jpg"
              alt=""
              fill
              sizes="320px"
              className="object-cover object-[center_40%]"
            />
          </div>
          <div className="relative mt-16 mr-6 lg:mt-24">
            <MatchCard />
          </div>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

/* ---------- 4. Closing ---------- */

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
          <Eyebrow light>Start with your route</Eyebrow>
          <Heading light>
            Your road is probably someone else&apos;s commute too.
          </Heading>
          <p className="mx-auto mt-5 max-w-lg text-[17px] leading-relaxed text-white/75">
            Add it once. Then come back to a list of people already heading your
            way.
          </p>
          <div className="short:mt-7 mt-9 flex flex-wrap justify-center gap-3">
            <Link
              href={appTab("find")}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[var(--cc-color-1)] transition-colors hover:bg-[var(--cc-color-2)]"
            >
              Find my seat
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href={routes.howItWorks}
              className="inline-flex h-12 items-center rounded-full border border-white/30 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-white/10"
            >
              See how it works
            </Link>
          </div>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

export function FindRidePage() {
  return (
    <SiteShell>
      <SectionScroller />
      <div data-snap-page>
        <Banner />
        <AlongTheRoad />
        <BeforeYouAsk />
        <Closing />
      </div>
    </SiteShell>
  );
}
