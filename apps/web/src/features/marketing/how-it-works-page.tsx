"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Clock,
  MapPin,
  Navigation,
  Search,
  UserPlus,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { FaqList } from "@/components/marketing/faq-list";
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
import { routes } from "@/constants/routes";
import { homeCopy } from "@/features/marketing/content/home";

const ease = [0.22, 1, 0.36, 1] as const;

const steps = [
  {
    href: "#step-1",
    icon: Search,
    title: "Find a ride",
    body: "Add your area, your office or campus, and when you leave.",
  },
  {
    href: "#step-2",
    icon: UserPlus,
    title: "Join a ride",
    body: "See who drives past you, send a request, agree on timings.",
  },
  {
    href: "#step-3",
    icon: Navigation,
    title: "Travel together",
    body: "Same people, most mornings. The petrol gets split.",
  },
] as const;

/* ---------- 1. Banner with the three steps ---------- */

function Banner() {
  const reduce = useReducedMotion();

  return (
    <section
      data-snap-section
      className="relative flex flex-col overflow-hidden bg-[var(--color-bg)] lg:min-h-svh"
    >
      <div className="relative isolate min-h-[34rem] flex-1 md:min-h-[30rem] lg:flex lg:min-h-0 lg:flex-col lg:justify-center">
        <motion.div
          className="absolute inset-y-0 right-0 -z-10 w-full overflow-hidden lg:w-[72%]"
          initial={reduce ? false : { opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.4, ease }}
        >
          <Image
            src="/images/landing/cc-how-car.jpg"
            alt="A silver SUV moving along a wide city road"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 72vw"
            className="object-cover object-[70%_center] motion-safe:animate-[cc-kenburns_30s_ease-in-out_infinite_alternate]"
          />
        </motion.div>
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,var(--color-bg)_0%,var(--color-bg)_40%,color-mix(in_srgb,var(--color-bg)_55%,transparent)_58%,transparent_78%)] lg:bg-[linear-gradient(90deg,var(--color-bg)_0%,var(--color-bg)_28%,color-mix(in_srgb,var(--color-bg)_70%,transparent)_42%,transparent_64%)]"
        />

        <Wrap className="short:pt-[calc(4.5rem+1.5rem)] short:pb-20 pt-[calc(4rem+3.5rem+env(safe-area-inset-top))] md:pt-[calc(4.5rem+4rem)] lg:pt-[calc(4.5rem+2rem)] lg:pb-24">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease }}
            className="max-w-md"
          >
            <h1 className="short:text-[2.75rem] font-[family-name:var(--font-display)] text-[clamp(2.4rem,5vw,3.6rem)] leading-[1.04] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
              How it works
            </h1>
            <p className="short:mt-3 mt-4 max-w-sm text-[17px] leading-relaxed text-[var(--color-fg-secondary)] md:text-[18px]">
              Three steps, and you can do the first one tonight. By next week
              you could be sharing the drive to work.
            </p>
          </motion.div>
        </Wrap>
      </div>

      {/* Curve, then the three steps sitting on it */}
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
            d="M0 40 C 300 130, 700 130, 1000 80 S 1320 20, 1440 30 V140 H0 Z"
            fill="var(--color-bg)"
          />
          <motion.path
            d="M0 40 C 300 130, 700 130, 1000 80 S 1320 20, 1440 30"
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

        <Wrap className="short:pt-16 short:pb-6 relative pt-14 pb-12 md:pt-20 lg:pt-20 lg:pb-10">
          <ol className="grid gap-4 md:grid-cols-3 md:gap-5">
            {steps.map((step, i) => (
              <motion.li
                key={step.title}
                initial={reduce ? false : { opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.5 + i * 0.12, ease }}
              >
                <a
                  href={step.href}
                  className="group short:p-5 flex h-full items-start gap-4 rounded-[1.75rem] bg-[var(--color-bg-elevated)] p-6 shadow-[0_24px_50px_-30px_rgba(2,88,51,0.45)] ring-1 ring-[var(--color-border)] transition-transform hover:-translate-y-1 md:flex-col md:gap-3 lg:flex-row lg:gap-4"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--cc-color-1)] text-white transition-colors group-hover:bg-[var(--cc-color-3)]">
                    <step.icon className="size-5" strokeWidth={2} />
                  </span>
                  <span>
                    <span className="block text-[12px] font-semibold text-[var(--cc-color-3)]">
                      Step {i + 1}
                    </span>
                    <span className="block font-[family-name:var(--font-display)] text-[18px] font-bold text-[var(--cc-color-1)]">
                      {step.title}
                    </span>
                    <span className="short:text-[13.5px] mt-1 block text-[14.5px] leading-snug text-[var(--color-fg-secondary)]">
                      {step.body}
                    </span>
                  </span>
                </a>
              </motion.li>
            ))}
          </ol>
        </Wrap>
      </div>
    </section>
  );
}

/* ---------- 2. Step one: your road ---------- */

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/* Gulshan to the city centre along University Road and M.A. Jinnah Road. */
const route = [
  { name: "Gulshan-e-Iqbal, Block 13", note: "Home", time: "8:15" },
  { name: "Nipa Chowrangi", note: "University Road", time: "8:20" },
  { name: "Hassan Square", note: "University Road", time: "8:26" },
  { name: "Civic Centre", note: "Near the bridge", time: "8:31" },
  { name: "Guru Mandir", note: "M.A. Jinnah Road", time: "8:39" },
  { name: "I.I. Chundrigar Road", note: "Office", time: "8:52" },
] as const;

function RouteCard() {
  const reduce = useReducedMotion();
  const last = route.length - 1;

  return (
    <>
      <div
        aria-hidden
        className="absolute -inset-6 rounded-[46%_54%_42%_58%/55%_45%_55%_45%] bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)]"
      />
      <div className="short:p-5 relative rounded-[2rem] bg-[var(--color-bg-elevated)] p-6 shadow-[0_40px_80px_-40px_rgba(2,88,51,0.5)] ring-1 ring-[var(--color-border)]">
        <div className="flex items-center justify-between gap-3">
          <p className="font-[family-name:var(--font-display)] text-[17px] font-bold text-[var(--cc-color-1)]">
            Your daily route
          </p>
          <span className="rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_18%,transparent)] px-3 py-1 text-[12px] font-semibold text-[var(--cc-color-1)]">
            Driving · 2 seats
          </span>
        </div>

        <ol className="short:mt-3 relative mt-4">
          <motion.span
            aria-hidden
            className="absolute top-3 bottom-3 left-[11px] origin-top border-l-2 border-dashed border-[var(--cc-color-2)]"
            initial={reduce ? false : { scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 1.1, delay: 0.3, ease }}
          />
          {route.map((stop, i) => {
            const end = i === 0 || i === last;
            return (
              <motion.li
                key={stop.name}
                className="relative flex items-center gap-3 py-[5px]"
                initial={reduce ? false : { opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.45, delay: 0.35 + i * 0.12, ease }}
              >
                <span className="grid w-6 shrink-0 place-items-center">
                  {i === 0 ? (
                    <span className="grid size-6 place-items-center rounded-full bg-[var(--cc-color-3)] ring-4 ring-[color-mix(in_srgb,var(--cc-color-3)_20%,transparent)]">
                      <span className="size-2 rounded-full bg-white" />
                    </span>
                  ) : i === last ? (
                    <span className="grid size-6 place-items-center rounded-full bg-[var(--cc-color-1)]">
                      <MapPin className="size-3.5 text-white" />
                    </span>
                  ) : (
                    <span className="size-3 rounded-full border-2 border-[var(--cc-color-2)] bg-white" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={
                      end
                        ? "block truncate text-[15px] leading-tight font-semibold"
                        : "block truncate text-[14px] leading-tight font-medium"
                    }
                  >
                    {stop.name}
                  </span>
                  <span className="block text-[11.5px] text-[var(--color-fg-muted)]">
                    {stop.note}
                  </span>
                </span>
                <span
                  className={
                    end
                      ? "text-[13px] font-bold text-[var(--cc-color-1)] tabular-nums"
                      : "text-[12.5px] font-medium text-[var(--color-fg-muted)] tabular-nums"
                  }
                >
                  {stop.time}
                </span>
              </motion.li>
            );
          })}
        </ol>

        <div className="short:mt-3 mt-4 flex items-center justify-between gap-3 border-t border-dashed border-[var(--color-border)] pt-4">
          <div className="flex flex-wrap gap-1">
            {days.map((d, i) => (
              <span
                key={d}
                className={
                  i < 5
                    ? "rounded-full bg-[var(--cc-color-1)] px-2.5 py-0.5 text-[11.5px] font-semibold text-white"
                    : "rounded-full bg-[var(--color-bg-muted)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--color-fg-muted)]"
                }
              >
                {d}
              </span>
            ))}
          </div>
          <span className="flex shrink-0 items-center gap-1.5 text-[12px] text-[var(--color-fg-muted)]">
            <Clock className="size-3.5 text-[var(--cc-color-3)]" />
            Back 6:00 PM
          </span>
        </div>
      </div>
    </>
  );
}

function StepOne() {
  return (
    <Screen id="step-1" className="bg-[var(--color-bg-muted)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
        <Reveal>
          <Eyebrow>Step 1 · Find a ride</Eyebrow>
          <Heading>Tell us the road you already take.</Heading>
          <Lead>
            Where you start, where you&apos;re going, and roughly when you
            leave. That&apos;s all we need to work out who passes your way.
          </Lead>
          <ul className="short:mt-5 short:space-y-2.5 mt-7 space-y-3 text-[15.5px] text-[var(--color-fg-secondary)]">
            {[
              "Your area and your office or campus",
              "The days you travel and the time you usually leave",
              "Whether you're driving or looking for a seat",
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

        {/* A route card, drawn instead of a screenshot */}
        <Reveal delay={0.1} className="relative mx-auto w-full max-w-md">
          <RouteCard />
        </Reveal>
      </Wrap>
    </Screen>
  );
}

/* ---------- 3. Step two: request ---------- */

function StepTwo() {
  return (
    <Screen id="step-2" className="bg-[var(--color-bg)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
        <Reveal className="relative order-2 lg:order-1">
          <MotionImage
            src="/images/landing/cc-how-phone.jpg"
            alt="A man in his car laughing as he reads a message on his phone"
            sizes="(max-width: 1024px) 100vw, 600px"
            reveal="left"
            className="aspect-[4/3] rounded-[2rem] rounded-tr-[9rem] rounded-bl-[9rem] lg:aspect-auto lg:h-[min(60svh,31rem)]"
            imgClassName="object-[42%_center]"
          />
          <Float className="absolute -bottom-5 left-4 sm:left-8" delay={0.5}>
            <div className="flex items-center gap-3 rounded-2xl bg-[var(--color-bg-elevated)] px-4 py-3 shadow-xl ring-1 ring-[var(--color-border)]">
              <span className="grid size-10 place-items-center rounded-full bg-[var(--cc-color-2)] text-[13px] font-bold text-[var(--cc-color-1)]">
                HR
              </span>
              <span>
                <span className="block text-[12px] text-[var(--color-fg-muted)]">
                  Request accepted
                </span>
                <span className="block text-[14px] font-semibold">
                  Hamza · Mon–Fri, 8:15 AM
                </span>
              </span>
            </div>
          </Float>
        </Reveal>

        <Reveal delay={0.08} className="order-1 lg:order-2">
          <Eyebrow>Step 2 · Join a ride</Eyebrow>
          <Heading>Nothing is fixed until you both say yes.</Heading>
          <Lead>
            Your dashboard shows the people heading your way. Send a request, or
            accept one. You see their profile, they see yours, and you agree on
            timings before anyone commits to anything.
          </Lead>
          <p className="short:mt-5 mt-7 border-l-[3px] border-[var(--cc-color-2)] pl-4 text-[15.5px] leading-relaxed text-[var(--color-fg-secondary)]">
            Not sure about someone? Don&apos;t send it. There&apos;s no score to
            protect and nobody to explain yourself to.
          </p>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

/* ---------- 4. Step three: ride ---------- */

function StepThree() {
  return (
    <Screen id="step-3" className="bg-[var(--color-bg-muted)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1fr_0.85fr] lg:gap-20">
        <Reveal>
          <Eyebrow>Step 3 · Travel together</Eyebrow>
          <Heading>Then it just becomes how you get to work.</Heading>
          <Lead>
            The Captain picks you up at a stop that&apos;s already on their
            road. Same car, same faces, most mornings. You split the petrol the
            way you agreed, and the drive stops feeling like dead time.
          </Lead>
          <div className="short:mt-6 mt-8 grid max-w-md grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[var(--color-bg-elevated)] p-4 ring-1 ring-[var(--color-border)]">
              <p className="font-[family-name:var(--font-display)] text-[15px] font-bold text-[var(--cc-color-1)]">
                Plans change?
              </p>
              <p className="mt-1 text-[13.5px] leading-snug text-[var(--color-fg-secondary)]">
                Update your days or times and your matches update with them.
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--color-bg-elevated)] p-4 ring-1 ring-[var(--color-border)]">
              <p className="font-[family-name:var(--font-display)] text-[15px] font-bold text-[var(--cc-color-1)]">
                Switch roles
              </p>
              <p className="mt-1 text-[13.5px] leading-snug text-[var(--color-fg-secondary)]">
                Drive some weeks, ride others. You can be either.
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
            src="/images/landing/cc-how-door.jpg"
            alt="A man opening the door of a grey SUV parked on a quiet street"
            sizes="(max-width: 1024px) 100vw, 440px"
            reveal="up"
            className="aspect-[4/5] rounded-t-full rounded-b-[2rem] lg:aspect-auto lg:h-[min(64svh,34rem)]"
            imgClassName="object-[center_60%]"
          />
          <Float className="absolute bottom-10 -left-2 sm:-left-8" delay={0.5}>
            <div className="rotate-[-3deg] rounded-xl bg-[var(--cc-color-1)] px-4 py-2.5 text-sm font-semibold text-white shadow-lg">
              Picked up at Nipa · 8:21
            </div>
          </Float>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

/* ---------- 5. Captain or Circler ---------- */

const roles = [
  {
    name: "Captain",
    tag: "If you drive",
    points: [
      "Set your route and the stops you're happy to use",
      "Choose how many seats you offer",
      "Accept the people you want to ride with",
      "Split the petrol with them",
    ],
  },
  {
    name: "Circler",
    tag: "If you need a seat",
    points: [
      "Add where you start and where you're headed",
      "See Captains who already pass your way",
      "Request a seat and agree on timings",
      "Get in at a stop on their route",
    ],
  },
] as const;

function Roles() {
  return (
    <Screen id="roles" className="bg-[var(--cc-color-1)]">
      <svg
        aria-hidden
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <path
          d="M-60 120 C 300 40, 520 220, 820 150 S 1260 40, 1500 120"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth="60"
          fill="none"
        />
      </svg>
      <Wrap className="relative">
        <Reveal className="max-w-2xl">
          <Eyebrow light>Two ways in</Eyebrow>
          <Heading light>Drive, or take a seat. Same app either way.</Heading>
        </Reveal>
        <div className="short:mt-7 mt-10 grid gap-5 md:grid-cols-2">
          {roles.map((role, i) => (
            <Reveal key={role.name} delay={0.08 * i}>
              <div
                className={
                  i === 0
                    ? "h-full rounded-[2rem] rounded-tr-[6rem] bg-white/[0.06] p-7 ring-1 ring-white/15"
                    : "h-full rounded-[2rem] rounded-bl-[6rem] bg-white p-7 text-[var(--color-fg)]"
                }
              >
                <span
                  className={
                    i === 0
                      ? "text-[13px] font-semibold text-[var(--cc-color-2)]"
                      : "text-[13px] font-semibold text-[var(--cc-color-3)]"
                  }
                >
                  {role.tag}
                </span>
                <h3
                  className={
                    i === 0
                      ? "mt-1 font-[family-name:var(--font-display)] text-[26px] font-extrabold text-white"
                      : "mt-1 font-[family-name:var(--font-display)] text-[26px] font-extrabold text-[var(--cc-color-1)]"
                  }
                >
                  You&apos;re a {role.name}
                </h3>
                <ul className="short:mt-4 short:space-y-2 mt-5 space-y-3">
                  {role.points.map((p) => (
                    <li
                      key={p}
                      className={
                        i === 0
                          ? "flex items-start gap-3 text-[15px] text-white/80"
                          : "flex items-start gap-3 text-[15px] text-[var(--color-fg-secondary)]"
                      }
                    >
                      <Check
                        className={
                          i === 0
                            ? "mt-0.5 size-4 shrink-0 text-[var(--cc-color-2)]"
                            : "mt-0.5 size-4 shrink-0 text-[var(--cc-color-3)]"
                        }
                        strokeWidth={3}
                      />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </Wrap>
    </Screen>
  );
}

/* ---------- 6. Questions + start ---------- */

function QuestionsAndStart() {
  return (
    <Screen id="questions" className="bg-[var(--color-bg)]">
      <Wrap className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <Reveal>
          <Eyebrow>Before you start</Eyebrow>
          <Heading>Still wondering about something?</Heading>
          <Lead>
            These come up most. If yours isn&apos;t here, the full FAQ probably
            has it.
          </Lead>
          <div className="short:mt-6 mt-9 flex flex-wrap gap-3">
            <Link
              href={routes.signUp}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--cc-color-3)] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[var(--cc-color-1)]"
            >
              Add your route
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href={routes.faq}
              className="inline-flex h-12 items-center rounded-full border border-[var(--color-border-strong)] px-6 text-[15px] font-semibold text-[var(--color-fg)] transition-colors hover:bg-[var(--color-bg-muted)]"
            >
              Read the full FAQ
            </Link>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <FaqList items={homeCopy.faqs.slice(1, 5)} />
        </Reveal>
      </Wrap>
    </Screen>
  );
}

export function HowItWorksPage() {
  return (
    <SiteShell>
      <SectionScroller />
      <div data-snap-page>
        <Banner />
        <StepOne />
        <StepTwo />
        <StepThree />
        <Roles />
        <QuestionsAndStart />
      </div>
    </SiteShell>
  );
}
