"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Camera,
  Car,
  Check,
  CreditCard,
  Flag,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  SquareAsterisk,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Float } from "@/components/marketing/motion-image";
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
const DRAFT_KEY = "cc-share-ride-draft";

/* ---------- 1. Banner with the offer card ---------- */

function OfferCard() {
  const router = useRouter();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [seats, setSeats] = useState(2);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ from, to, seats }));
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
  const step =
    "grid size-8 place-items-center rounded-full bg-white text-[var(--cc-color-1)] ring-1 ring-[var(--color-border)] transition hover:bg-[var(--cc-color-1)] hover:text-white disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-[var(--cc-color-1)]";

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
          <span className={label}>I drive from</span>
          <input
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            placeholder="DHA Phase 6"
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
          <span className={label}>To</span>
          <input
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="Your office or campus"
            className={input}
            autoComplete="off"
          />
        </span>
      </label>
      <div className={`${field} justify-between lg:max-w-[13rem]`}>
        <span>
          <span className={label}>Seats to offer</span>
          <span className="block text-[15px] font-semibold tabular-nums">
            {seats} {seats === 1 ? "seat" : "seats"}
          </span>
        </span>
        <span className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="One seat fewer"
            className={step}
            disabled={seats <= 1}
            onClick={() => setSeats((s) => Math.max(1, s - 1))}
          >
            <Minus className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="One seat more"
            className={step}
            disabled={seats >= 4}
            onClick={() => setSeats((s) => Math.min(4, s + 1))}
          >
            <Plus className="size-3.5" />
          </button>
        </span>
      </div>
      <button
        type="submit"
        className="inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-2xl bg-[var(--cc-color-3)] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[var(--cc-color-1)] lg:h-auto"
      >
        <Car className="size-4" />
        Offer my seats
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
      <div className="relative isolate min-h-[37rem] flex-1 md:min-h-[34rem] lg:flex lg:min-h-0 lg:flex-col lg:justify-center">
        <motion.div
          className="absolute inset-x-0 top-[15.5rem] bottom-0 -z-10 overflow-hidden md:top-[15.5rem] lg:top-0 lg:left-auto lg:w-[70%]"
          initial={reduce ? false : { opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.4, ease }}
        >
          <Image
            src="/images/landing/cc-share-driver.jpg"
            alt="A young man in sunglasses smiling from the driver's seat"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 70vw"
            className="object-cover object-[60%_25%] motion-safe:animate-[cc-kenburns_30s_ease-in-out_infinite_alternate] lg:object-[60%_30%]"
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
            className="max-w-md"
          >
            <h1 className="short:text-[2.75rem] font-[family-name:var(--font-display)] text-[clamp(2.4rem,5vw,3.6rem)] leading-[1.04] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
              Share a ride
            </h1>
            <p className="short:mt-3 mt-4 max-w-sm text-[17px] leading-relaxed text-[var(--color-fg-secondary)] md:text-[18px]">
              Your car is making the trip anyway. Fill the empty seats with
              people on your road, and split what the drive costs.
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
            d="M0 70 C 320 140, 640 30, 960 70 S 1320 130, 1440 50 V140 H0 Z"
            fill="var(--color-bg)"
          />
          <motion.path
            d="M0 70 C 320 140, 640 30, 960 70 S 1320 130, 1440 50"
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
            <OfferCard />
            <p className="mt-3 px-2 text-[13px] text-[var(--color-fg-muted)]">
              Free to join. Nobody rides with you until you&apos;ve said yes.
            </p>
          </motion.div>
        </Wrap>
      </div>
    </section>
  );
}

/* ---------- 2. The empty seats ---------- */

const seats = [
  { initials: "You", name: "Driving", taken: true, you: true },
  { initials: "SN", name: "Sana", taken: true, you: false },
  { initials: "BA", name: "Bilal", taken: true, you: false },
  { initials: "", name: "Open", taken: false, you: false },
] as const;

function SeatsCard() {
  const reduce = useReducedMotion();

  return (
    <div className="relative rounded-[2rem] bg-[var(--color-bg-elevated)] p-6 shadow-[0_40px_80px_-40px_rgba(2,88,51,0.5)] ring-1 ring-[var(--color-border)]">
      <div className="flex items-start justify-between gap-3">
        <span>
          <span className="block font-[family-name:var(--font-display)] text-[17px] font-bold text-[var(--cc-color-1)]">
            Tomorrow, 8:15 AM
          </span>
          <span className="block text-[13px] text-[var(--color-fg-muted)]">
            DHA Phase 6 → Shahrah-e-Faisal
          </span>
        </span>
        <span className="rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_18%,transparent)] px-3 py-1 text-[12px] font-semibold text-[var(--cc-color-1)]">
          1 seat open
        </span>
      </div>

      {/* The car, from above */}
      <div className="short:mt-4 relative mx-auto mt-5 w-full max-w-[15rem] rounded-[3rem_3rem_2rem_2rem] border-2 border-[var(--color-border-strong)] bg-[var(--color-bg-muted)] px-5 pt-10 pb-6">
        <span
          aria-hidden
          className="absolute top-3 left-1/2 h-2 w-20 -translate-x-1/2 rounded-full bg-[var(--color-border-strong)]"
        />
        <div className="grid grid-cols-2 gap-3">
          {seats.map((seat, i) => (
            <motion.div
              key={seat.name}
              className={
                seat.taken
                  ? "flex flex-col items-center gap-1 rounded-2xl bg-white px-2 py-2.5 shadow-sm"
                  : "flex flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-[var(--cc-color-2)] px-2 py-2"
              }
              initial={reduce ? false : { opacity: 0, scale: 0.85 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.45, delay: 0.3 + i * 0.15, ease }}
            >
              <span
                className={
                  seat.you
                    ? "grid size-9 place-items-center rounded-full bg-[var(--cc-color-1)] text-[11px] font-bold text-white"
                    : seat.taken
                      ? "grid size-9 place-items-center rounded-full bg-[var(--cc-color-2)] text-[12px] font-bold text-[var(--cc-color-1)]"
                      : "grid size-9 place-items-center rounded-full text-[var(--cc-color-3)]"
                }
              >
                {seat.taken ? seat.initials : <Plus className="size-5" />}
              </span>
              <span className="text-[12px] font-semibold">{seat.name}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

function EmptySeats() {
  return (
    <Screen id="empty-seats" className="bg-[var(--color-bg-muted)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
        <Reveal>
          <Eyebrow>Why share</Eyebrow>
          <Heading>Three empty seats make the same trip you do.</Heading>
          <Lead>
            Petrol, tolls and wear on the car cost you the same whether
            you&apos;re alone or not. Take one or two people who leave when you
            leave, and that cost gets split between all of you.
          </Lead>
          <ul className="short:mt-5 short:space-y-2.5 mt-7 space-y-3 text-[15.5px] text-[var(--color-fg-secondary)]">
            {[
              "No detours. Riders meet you at stops already on your road",
              "Offer one seat or four, and change it any week",
              "Same faces most mornings, not a new stranger each day",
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
            className="absolute -inset-6 rounded-[58%_42%_55%_45%/45%_55%_45%_55%] bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)]"
          />
          <SeatsCard />
        </Reveal>
      </Wrap>
    </Screen>
  );
}

/* ---------- 3. You decide who gets in ---------- */

const requests = [
  {
    initials: "AK",
    name: "Ayesha K.",
    detail: "Boards at Khayaban-e-Ittehad · 8:22",
    accepted: true,
  },
  {
    initials: "UM",
    name: "Usman M.",
    detail: "Boards at Teen Talwar · 8:31",
    accepted: false,
  },
] as const;

function RequestsCard() {
  const reduce = useReducedMotion();

  return (
    <div className="relative rounded-[2rem] bg-[var(--color-bg-elevated)] p-6 shadow-[0_40px_80px_-40px_rgba(2,88,51,0.5)] ring-1 ring-[var(--color-border)]">
      <p className="font-[family-name:var(--font-display)] text-[17px] font-bold text-[var(--cc-color-1)]">
        Seat requests
      </p>
      <ul className="short:mt-3 mt-4 space-y-3">
        {requests.map((r, i) => (
          <motion.li
            key={r.name}
            className="rounded-2xl bg-[var(--color-bg-muted)] p-4"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.5, delay: 0.3 + i * 0.15, ease }}
          >
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--cc-color-1)] text-[13px] font-bold text-white">
                {r.initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">
                  {r.name}
                </span>
                <span className="block truncate text-[12.5px] text-[var(--color-fg-muted)]">
                  {r.detail}
                </span>
              </span>
            </div>
            {r.accepted ? (
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--cc-color-3)_14%,transparent)] px-3 py-1 text-[12.5px] font-semibold text-[var(--cc-color-1)]">
                <Check className="size-3.5" strokeWidth={3} />
                Accepted
              </span>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <span className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[var(--cc-color-3)] text-[13px] font-semibold text-white">
                  <Check className="size-3.5" strokeWidth={3} />
                  Accept
                </span>
                <span className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[var(--color-border-strong)] bg-white text-[13px] font-semibold">
                  <X className="size-3.5" />
                  Decline
                </span>
              </div>
            )}
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

function YouDecide() {
  return (
    <Screen id="you-decide" className="bg-[var(--color-bg)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20">
        <Reveal
          delay={0.1}
          className="relative order-2 mx-auto w-full max-w-md lg:order-1"
        >
          <div
            aria-hidden
            className="absolute -top-8 -left-8 size-40 rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_25%,transparent)]"
          />
          <RequestsCard />
          <Float
            className="absolute -right-3 -bottom-5 sm:-right-8"
            delay={0.5}
          >
            <div className="rotate-[3deg] rounded-xl bg-[var(--cc-color-1)] px-4 py-2.5 text-sm font-semibold text-white shadow-lg">
              Your car, your call
            </div>
          </Float>
        </Reveal>

        <Reveal className="order-1 lg:order-2">
          <Eyebrow>You decide</Eyebrow>
          <Heading>Nobody gets in unless you say yes.</Heading>
          <Lead>
            Riders send you a request with their profile and the stop they want.
            You look, you decide. Accept the people who fit your morning, and
            let the rest pass without a word.
          </Lead>
          <p className="short:mt-5 mt-7 border-l-[3px] border-[var(--cc-color-2)] pl-4 text-[15.5px] leading-relaxed text-[var(--color-fg-secondary)]">
            Working from home this week? Update your days and nobody waits at a
            stop for you.
          </p>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

/* ---------- 4. Before your first rider ---------- */

const checks = [
  { icon: CreditCard, title: "Your CNIC", body: "So we know who's driving." },
  { icon: Car, title: "Your car", body: "Make, model, colour and seats." },
  {
    icon: SquareAsterisk,
    title: "Number plate",
    body: "Riders check it at pickup.",
  },
  { icon: Camera, title: "Photos", body: "Of you and of the car." },
  {
    icon: ShieldCheck,
    title: "We review it",
    body: "A person checks it all, then approves.",
  },
] as const;

function BeforeFirstRider() {
  const reduce = useReducedMotion();

  return (
    <Screen id="captain-check" className="bg-[var(--color-bg-muted)]">
      <Wrap>
        <Reveal className="max-w-2xl">
          <Eyebrow>Before your first rider</Eyebrow>
          <Heading>Every Captain is checked before anyone gets in.</Heading>
          <Lead>
            It takes a few minutes, once. It&apos;s also why riders feel fine
            getting into your car.
          </Lead>
        </Reveal>
        <ol className="short:mt-8 relative mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-5 lg:gap-5">
          <motion.span
            aria-hidden
            className="absolute top-7 right-[10%] left-[10%] hidden origin-left border-t-2 border-dashed border-[var(--cc-color-2)] lg:block"
            initial={reduce ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 1.2, delay: 0.2, ease }}
          />
          {checks.map((c, i) => (
            <motion.li
              key={c.title}
              className="relative flex flex-row items-center gap-4 rounded-[1.5rem] bg-[var(--color-bg-elevated)] p-5 ring-1 ring-[var(--color-border)] lg:flex-col lg:items-center lg:gap-3 lg:bg-transparent lg:p-0 lg:text-center lg:ring-0"
              initial={reduce ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.5, delay: 0.3 + i * 0.1, ease }}
            >
              <span
                className={
                  i === checks.length - 1
                    ? "relative grid size-14 place-items-center rounded-2xl bg-[var(--cc-color-3)] text-white shadow-lg"
                    : "relative grid size-14 place-items-center rounded-2xl bg-[var(--cc-color-1)] text-white shadow-lg"
                }
              >
                <c.icon className="size-6" />
              </span>
              <span>
                <span className="block font-[family-name:var(--font-display)] text-[16px] font-bold text-[var(--cc-color-1)]">
                  {c.title}
                </span>
                <span className="mt-1 block text-[14px] leading-snug text-[var(--color-fg-secondary)]">
                  {c.body}
                </span>
              </span>
            </motion.li>
          ))}
        </ol>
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
          <Eyebrow light>Start with tomorrow</Eyebrow>
          <Heading light>
            Someone on your road is waiting for a lift right now.
          </Heading>
          <p className="mx-auto mt-5 max-w-lg text-[17px] leading-relaxed text-white/75">
            Add your route and the seats you have. We&apos;ll show you
            who&apos;s heading the same way.
          </p>
          <div className="short:mt-7 mt-9 flex flex-wrap justify-center gap-3">
            <Link
              href={appTab("driver")}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[var(--cc-color-1)] transition-colors hover:bg-[var(--cc-color-2)]"
            >
              Become a Captain
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href={routes.findRide}
              className="inline-flex h-12 items-center rounded-full border border-white/30 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-white/10"
            >
              I need a seat instead
            </Link>
          </div>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

export function ShareRidePage() {
  return (
    <SiteShell>
      <SectionScroller />
      <div data-snap-page>
        <Banner />
        <EmptySeats />
        <YouDecide />
        <BeforeFirstRider />
        <Closing />
      </div>
    </SiteShell>
  );
}
