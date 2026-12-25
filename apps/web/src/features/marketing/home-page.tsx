"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Car,
  Check,
  Footprints,
  GraduationCap,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
  IdCard,
  UserPlus,
} from "lucide-react";
import Link from "next/link";

import { FaqList } from "@/components/marketing/faq-list";
import { HomeHero } from "@/components/marketing/home-hero";
import { Reveal } from "@/components/marketing/reveal";
import { Float, MotionImage } from "@/components/marketing/motion-image";
import { SectionScroller } from "@/components/marketing/section-scroller";
import {
  Eyebrow,
  Heading,
  Lead,
  Screen,
  Wrap,
} from "@/components/marketing/screen";
import { SiteShell } from "@/components/marketing/site-shell";
import { isComingSoon } from "@/constants/coming-soon";
import { routes } from "@/constants/routes";
import { homeCopy } from "@/features/marketing/content/home";
import { siteConfig } from "@/config/site";
import { jsonLdScript } from "@/lib/json-ld";

const ease = [0.22, 1, 0.36, 1] as const;

function JsonLd() {
  const org = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    slogan: siteConfig.tagline,
  };
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: homeCopy.faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(org) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }}
      />
    </>
  );
}

/* ---------- sections ---------- */

const steps = [
  {
    icon: Search,
    title: "Find a ride",
    body: "Enter your area and your office or campus. You'll see people who drive past you, not only people who start where you start.",
  },
  {
    icon: UserPlus,
    title: "Join a ride",
    body: "Send a request. You see their profile, they see yours, and you agree on timings before anyone commits to anything.",
  },
  {
    icon: Navigation,
    title: "Travel together",
    body: "Same car, same faces, most mornings. The petrol gets split and the drive stops feeling like dead time.",
  },
] as const;

function HowItWorks() {
  const reduce = useReducedMotion();
  return (
    <Screen id="how-it-works">
      <Wrap className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div>
          <Reveal>
            <Eyebrow>How it works</Eyebrow>
            <Heading>
              You already know the route.
              <br className="hidden sm:block" /> That was the hard part.
            </Heading>
            <Lead>
              Tell us where you start, where you end up and roughly when. After
              that, the matching happens on its own, every day.
            </Lead>
          </Reveal>

          <ol className="short:mt-4 short:space-y-1 mt-8 space-y-3">
            {steps.map(({ icon: Icon, title, body }, i) => (
              <motion.li
                key={title}
                initial={reduce ? false : { opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.5, delay: i * 0.08, ease }}
                className="group short:p-2.5 flex gap-4 rounded-2xl border border-transparent p-3 transition hover:border-[var(--color-border)] hover:bg-[var(--color-bg-elevated)]"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--cc-color-1)] text-white transition group-hover:bg-[var(--cc-color-3)]">
                  <Icon className="size-5" strokeWidth={1.9} />
                </span>
                <div>
                  <h3 className="text-[17px] font-bold text-[var(--color-fg)]">
                    <span className="mr-2 text-[var(--cc-color-2)]">
                      0{i + 1}
                    </span>
                    {title}
                  </h3>
                  <p className="mt-1 text-[14.5px] leading-relaxed text-[var(--color-fg-secondary)]">
                    {body}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>

        {/* Arch window with an offset outline behind it */}
        <Reveal
          delay={0.08}
          className="relative mx-auto w-full max-w-md lg:max-w-none"
        >
          <div
            aria-hidden
            className="absolute -top-3 -right-3 bottom-6 left-6 rounded-t-full rounded-b-[2rem] border-2 border-[color-mix(in_srgb,var(--cc-color-2)_60%,transparent)]"
          />
          <MotionImage
            src="/images/landing/cc-real-backseat.jpg"
            alt="Two men in the front seats of a car on the motorway, seen from the back seat"
            sizes="(max-width: 1024px) 100vw, 520px"
            reveal="up"
            className="aspect-[4/5] rounded-t-full rounded-b-[2rem] lg:aspect-auto lg:h-[min(64svh,36rem)]"
            imgClassName="object-[center_62%]"
          />
          <Float className="absolute -bottom-4 -left-2 sm:-left-6" delay={0.4}>
            <div className="rotate-[-3deg] rounded-xl bg-[var(--cc-color-1)] px-4 py-2.5 text-sm font-semibold text-white shadow-lg">
              Leaves 8:15 · two seats free
            </div>
          </Float>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

function FindRideBand() {
  return (
    <Screen
      id="find-a-ride"
      className="bg-[var(--color-bg-muted)]"
      wave="var(--color-bg)"
    >
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr]">
        <Reveal>
          <Eyebrow>Find a ride</Eyebrow>
          <Heading>
            Somebody already drives
            <br className="hidden sm:block" /> past your gate.
          </Heading>
          <Lead>
            Search by area, landmark or office. We check the whole route, so a
            driver who passes your stop on the way to theirs shows up as well.
          </Lead>

          <form
            action={routes.signUp}
            className="short:mt-6 mt-8 flex max-w-lg items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-1.5 pl-5 shadow-[0_14px_40px_-24px_rgba(2,88,51,0.4)] focus-within:border-[var(--cc-color-3)]"
          >
            <Search
              className="size-4 shrink-0 text-[var(--color-fg-muted)]"
              aria-hidden
            />
            <label htmlFor="home-ride-search" className="sr-only">
              Search by area, route or location
            </label>
            <input
              id="home-ride-search"
              name="q"
              placeholder="Your area, office or landmark"
              className="min-w-0 flex-1 bg-transparent py-2 text-[15px] text-[var(--color-fg)] outline-none placeholder:text-[var(--color-fg-muted)]"
            />
            <button
              type="submit"
              className="h-11 shrink-0 rounded-full bg-[var(--cc-color-3)] px-5 text-sm font-semibold text-white transition hover:bg-[var(--cc-color-1)]"
            >
              Search
            </button>
          </form>
          <p className="mt-3 pl-5 text-[13px] text-[var(--color-fg-muted)]">
            Try “Gulshan to I.I. Chundrigar” or “DHA Phase 6”.
          </p>
        </Reveal>

        {/* Organic blob frame */}
        <Reveal delay={0.1} className="relative">
          <MotionImage
            src="/images/landing/cc-real-islamabad.jpg"
            alt="Morning traffic on an Islamabad avenue with the Margalla Hills behind"
            sizes="(max-width: 1024px) 100vw, 620px"
            reveal="circle"
            className="aspect-[4/3] rounded-[58%_42%_48%_52%/46%_54%_46%_54%] shadow-[0_30px_70px_-35px_rgba(2,88,51,0.55)] lg:aspect-auto lg:h-[min(58svh,32rem)]"
            imgClassName="object-[center_70%]"
          />
          <Float
            className="short:-bottom-4 absolute right-2 -bottom-6 md:right-6"
            delay={0.8}
          >
            <div className="w-60 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4 shadow-xl">
              <ol className="relative space-y-3 text-sm">
                <span
                  className="absolute top-3 left-[5px] h-[calc(100%-1.5rem)] border-l-2 border-dashed border-[var(--color-border)]"
                  aria-hidden
                />
                <li className="relative flex gap-3">
                  <span className="mt-1 size-3 shrink-0 rounded-full border-[3px] border-[var(--cc-color-3)] bg-white" />
                  <span>
                    <span className="block text-[11px] tracking-wider text-[var(--color-fg-muted)] uppercase">
                      From
                    </span>
                    <span className="font-medium text-[var(--color-fg)]">
                      Gulshan-e-Iqbal
                    </span>
                  </span>
                </li>
                <li className="relative flex gap-3">
                  <MapPin className="mt-0.5 -ml-0.5 size-4 shrink-0 text-[var(--cc-color-1)]" />
                  <span>
                    <span className="block text-[11px] tracking-wider text-[var(--color-fg-muted)] uppercase">
                      To
                    </span>
                    <span className="font-medium text-[var(--color-fg)]">
                      Shahrah-e-Faisal
                    </span>
                  </span>
                </li>
              </ol>
              <div className="mt-3 flex items-center justify-between border-t border-[var(--color-border)] pt-3 text-[13px]">
                <span className="text-[var(--color-fg-muted)]">
                  Mon – Fri · 8:30 AM
                </span>
                <span className="rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_20%,white)] px-2 py-0.5 font-semibold text-[var(--cc-color-1)]">
                  2 seats
                </span>
              </div>
            </div>
          </Float>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

function WaysToMove() {
  return (
    <Screen id="ways">
      <Wrap>
        <Reveal className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <Eyebrow>Ways to move</Eyebrow>
            <Heading>Pick the seat that suits your week.</Heading>
          </div>
          <p className="max-w-xs text-[15px] leading-relaxed text-[var(--color-fg-secondary)]">
            Your week isn&apos;t the same every day, so your account
            doesn&apos;t lock you into one role. Drive on Monday, ride on
            Thursday.
          </p>
        </Reveal>

        <div className="short:mt-7 mt-10 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[1.3fr_1fr_1fr]">
          <Reveal className="min-w-0">
            <Link
              href={routes.shareRide}
              className="group relative block h-full overflow-hidden rounded-[2rem] rounded-tr-[7rem] max-sm:aspect-[4/5] lg:min-h-[min(54svh,27rem)]"
            >
              <MotionImage
                src="/images/landing/cc-real-driving.jpg"
                alt="A young man driving on a sunny morning, passenger seat beside him"
                sizes="(max-width: 1024px) 100vw, 520px"
                reveal="left"
                parallax={4}
                className="absolute inset-0"
              />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_30%,color-mix(in_srgb,var(--cc-color-1)_60%,transparent)_58%,color-mix(in_srgb,var(--cc-color-1)_95%,transparent)_100%)]" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white md:p-7">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
                  <Car className="size-3.5" />
                  If you drive
                </span>
                <h3 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-extrabold md:text-[1.75rem]">
                  Share a ride
                </h3>
                <p className="mt-1.5 max-w-sm text-[15px] leading-relaxed text-white/85">
                  Those empty seats cost you the same whether anyone sits in
                  them or not. Fill them and split the petrol.
                </p>
                <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--cc-color-3)] px-5 py-2.5 text-sm font-semibold transition group-hover:bg-[var(--cc-color-2)]">
                  Share your ride
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          </Reveal>

          {/* Walking partner */}
          <Reveal delay={0.08} className="min-w-0">
            <Link
              href={routes.walkingPartner}
              className="group relative flex h-full flex-col justify-end overflow-hidden rounded-[2rem] rounded-bl-[7rem] bg-[var(--cc-color-1)] px-6 pt-6 pb-8 text-white max-sm:aspect-[4/5] md:px-7 md:pt-7 md:pb-10 lg:min-h-[min(54svh,27rem)]"
            >
              <MotionImage
                src="/images/landing/cc-real-walk.jpg"
                alt="People walking a tree-lined path together in the early morning"
                sizes="(max-width: 1024px) 100vw, 400px"
                reveal="up"
                parallax={4}
                className="absolute inset-0"
                imgClassName="object-[center_45%]"
              />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_20%,color-mix(in_srgb,var(--cc-color-1)_65%,transparent)_55%,color-mix(in_srgb,var(--cc-color-1)_96%,transparent)_100%)]" />
              <div className="relative">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
                  <Footprints className="size-3.5" />
                  If you walk
                </span>
                <h3 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-extrabold md:text-[1.75rem]">
                  Find a walking partner
                </h3>
                <p className="mt-1.5 max-w-sm text-[15px] leading-relaxed text-white/80">
                  The ten minutes from the bus stop feel shorter, and a lot
                  safer after dark, with someone from your area beside you.
                </p>
                <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[var(--cc-color-1)] transition group-hover:bg-[color-mix(in_srgb,var(--cc-color-2)_25%,white)]">
                  {isComingSoon("walking")
                    ? "Coming soon"
                    : "Walk with someone"}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          </Reveal>

          {/* Hire a driver: a booking slip instead of a stock photo */}
          <Reveal delay={0.16} className="min-w-0">
            <Link
              href={routes.hireDriver}
              className="group relative flex h-full flex-col justify-between overflow-hidden rounded-[2rem] rounded-tl-[7rem] border border-[var(--color-border)] bg-[color-mix(in_srgb,var(--cc-color-2)_14%,var(--color-bg-elevated))] p-6 max-sm:aspect-[4/5] md:p-7 lg:min-h-[min(54svh,27rem)]"
            >
              <Float className="ml-auto w-full max-w-[13.5rem]" distance={5}>
                <div className="rotate-[2deg] rounded-2xl bg-[var(--color-bg-elevated)] p-4 shadow-[0_18px_40px_-20px_rgba(2,88,51,0.45)] ring-1 ring-[var(--color-border)] transition-transform duration-500 group-hover:rotate-0">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-full bg-[var(--cc-color-1)] text-sm font-bold text-white">
                      AK
                    </span>
                    <div>
                      <p className="text-[14px] font-semibold text-[var(--color-fg)]">
                        Your driver
                      </p>
                      <p className="text-[12px] text-[var(--color-fg-muted)]">
                        Mon – Sat · 8:00 AM
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 border-t border-dashed border-[var(--color-border)] pt-3 text-[13px] text-[var(--color-fg-secondary)]">
                    <MapPin className="size-3.5 text-[var(--cc-color-3)]" />
                    DHA → Clifton
                  </div>
                </div>
              </Float>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cc-color-1)] px-3 py-1 text-xs font-medium text-white">
                  <IdCard className="size-3.5" />
                  If you&apos;d rather not drive
                </span>
                <h3 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--cc-color-1)] md:text-[1.75rem]">
                  Hire a driver
                </h3>
                <p className="mt-1.5 max-w-sm text-[15px] leading-relaxed text-[var(--color-fg-secondary)]">
                  Your car, someone else at the wheel. Find a driver from your
                  area for the office run and get that hour back.
                </p>
                <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--cc-color-3)] px-5 py-2.5 text-sm font-semibold text-white transition group-hover:bg-[var(--cc-color-1)]">
                  {isComingSoon("need-driver")
                    ? "Coming soon"
                    : "Find a driver"}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          </Reveal>
        </div>
      </Wrap>
    </Screen>
  );
}

const trustList = [
  "Phone, email and profile checks before anyone shares a seat",
  "Chat inside the app, so your number stays yours",
  "Reviews after rides, and an easy way to report anything that feels off",
] as const;

function SafetyTrust() {
  return (
    <Screen id="trust">
      <Wrap>
        <div className="relative overflow-hidden rounded-[2rem] bg-[color-mix(in_srgb,var(--cc-color-2)_10%,var(--color-bg-elevated))] ring-1 ring-[var(--color-border)]">
          <div className="grid lg:grid-cols-[1.1fr_1fr]">
            <Reveal className="short:p-9 p-8 md:p-12">
              <Eyebrow>Safety &amp; trust</Eyebrow>
              <Heading>
                You&apos;ll know who&apos;s driving before the door opens.
              </Heading>
              <Lead>
                We built this for people who would never get into a
                stranger&apos;s car. Honestly, neither would we.
              </Lead>
              <ul className="short:mt-5 mt-7 space-y-3.5">
                {trustList.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-[15px] text-[var(--color-fg)]"
                  >
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[var(--cc-color-3)] text-white">
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                href={routes.safety}
                className="short:mt-6 mt-8 inline-flex items-center gap-2 text-[15px] font-semibold text-[var(--cc-color-1)] underline decoration-[var(--cc-color-2)] decoration-2 underline-offset-[6px] hover:text-[var(--cc-color-3)]"
              >
                Read how we handle safety
                <ArrowRight className="size-4" />
              </Link>
            </Reveal>

            <Reveal
              delay={0.1}
              className="relative min-h-[20rem] lg:min-h-full"
            >
              <div className="absolute inset-0 lg:[clip-path:ellipse(95%_100%_at_100%_50%)]">
                <MotionImage
                  src="/images/landing/cc-real-community.jpg"
                  alt="Three friends in shalwar kameez standing together outside their university"
                  sizes="(max-width: 1024px) 100vw, 560px"
                  reveal="right"
                  parallax={4}
                  className="h-full w-full"
                />
              </div>
              <div className="absolute top-6 left-6 grid size-20 place-items-center rounded-[1.4rem] bg-[var(--cc-color-1)] text-white shadow-xl lg:top-10 lg:-left-6">
                <ShieldCheck className="size-10" strokeWidth={1.6} />
              </div>
            </Reveal>
          </div>
        </div>
      </Wrap>
    </Screen>
  );
}

const communityLinks = [
  {
    icon: Building2,
    title: "For companies",
    body: "Fewer parking headaches, and a team that walks in less frazzled.",
    href: routes.companies,
  },
  {
    icon: GraduationCap,
    title: "For universities",
    body: "Cheaper, safer travel for students and staff on the same roads.",
    href: routes.universities,
  },
] as const;

function Community() {
  return (
    <Screen id="communities">
      <Wrap className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        {/* Round porthole with a dashed route orbiting it */}
        <Reveal className="relative order-2 mx-auto w-full max-w-[22rem] lg:order-1 lg:max-w-[min(64svh,30rem)]">
          <svg
            aria-hidden
            viewBox="0 0 100 100"
            className="absolute -inset-5 h-[calc(100%+2.5rem)] w-[calc(100%+2.5rem)] animate-[spin_60s_linear_infinite] motion-reduce:animate-none"
          >
            <circle
              cx="50"
              cy="50"
              r="48"
              fill="none"
              stroke="var(--cc-color-2)"
              strokeWidth="0.6"
              strokeDasharray="1.5 3"
            />
            <circle cx="50" cy="2" r="2.2" fill="var(--cc-color-3)" />
          </svg>
          <MotionImage
            src="/images/landing/cc-real-trust.jpg"
            alt="Two university students checking something in a book together"
            sizes="(max-width: 1024px) 90vw, 480px"
            reveal="circle"
            className="aspect-square rounded-full"
            imgClassName="object-[center_60%]"
          />
          <Float className="absolute -right-2 bottom-8 sm:-right-8" delay={0.3}>
            <div className="rounded-2xl bg-[var(--color-bg-elevated)] px-4 py-3 shadow-xl ring-1 ring-[var(--color-border)]">
              <p className="text-[12px] text-[var(--color-fg-muted)]">
                Every morning
              </p>
              <p className="text-[15px] font-bold text-[var(--cc-color-1)]">
                Same road, same rush
              </p>
            </div>
          </Float>
        </Reveal>
        <Reveal delay={0.08} className="order-1 lg:order-2">
          <Eyebrow>Community</Eyebrow>
          <Heading>Most people in that traffic are going your way.</Heading>
          <Lead>
            Offices, campuses and housing societies already share the same roads
            every morning. When they start sharing cars too, the road gets
            lighter and the mornings get friendlier.
          </Lead>
          <div className="short:mt-6 mt-8 grid gap-3 sm:grid-cols-2">
            {communityLinks.map(({ icon: Icon, ...item }) => (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-5 transition hover:border-[var(--cc-color-3)]"
              >
                <Icon
                  className="size-6 text-[var(--cc-color-3)]"
                  strokeWidth={1.7}
                />
                <p className="mt-3 font-semibold text-[var(--color-fg)] group-hover:text-[var(--cc-color-3)]">
                  {item.title}
                </p>
                <p className="mt-1 text-sm text-[var(--color-fg-muted)]">
                  {item.body}
                </p>
              </Link>
            ))}
          </div>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

function Faq() {
  return (
    <Screen id="faq">
      <Wrap className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <Reveal>
          <Eyebrow>Questions</Eyebrow>
          <Heading>The things people ask us first.</Heading>
          <p className="mt-4 text-[15px] text-[var(--color-fg-secondary)]">
            Still unsure? The{" "}
            <Link
              href={routes.faq}
              className="font-semibold text-[var(--cc-color-3)] underline-offset-4 hover:underline"
            >
              full FAQ
            </Link>{" "}
            goes deeper, or you can{" "}
            <Link
              href={routes.contact}
              className="font-semibold text-[var(--cc-color-3)] underline-offset-4 hover:underline"
            >
              write to us
            </Link>
            . A real person replies.
          </p>
        </Reveal>
        <Reveal delay={0.08}>
          <FaqList items={homeCopy.faqs} />
        </Reveal>
      </Wrap>
    </Screen>
  );
}

function JoinBand() {
  return (
    <Screen id="join" className="bg-[var(--cc-color-1)]" wave="var(--color-bg)">
      {/* Hand-drawn route lines instead of a background photo */}
      <svg
        aria-hidden
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <path
          d="M720 760 C 820 560, 980 600, 1060 430 S 1250 200, 1480 160"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="70"
          fill="none"
        />
        <path
          d="M880 760 C 960 600, 1120 640, 1200 470 S 1360 330, 1500 330"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth="46"
          fill="none"
        />
        <path
          d="M760 720 C 840 560, 990 590, 1070 430 S 1250 210, 1460 170"
          stroke="var(--cc-color-2)"
          strokeWidth="3"
          strokeDasharray="2 14"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="1070" cy="430" r="10" fill="var(--cc-color-2)" />
        <circle
          cx="1070"
          cy="430"
          r="26"
          fill="none"
          stroke="var(--cc-color-2)"
          strokeOpacity="0.35"
          strokeWidth="2"
        />
        <circle cx="1270" cy="235" r="8" fill="white" />
      </svg>
      <Wrap className="relative">
        <Reveal className="max-w-2xl">
          <Eyebrow light>Join the circle</Eyebrow>
          <h2 className="short:text-[3rem] mt-4 font-[family-name:var(--font-display)] text-[clamp(2.4rem,5.5vw,4rem)] leading-[1.04] font-extrabold tracking-[-0.03em] text-white">
            Tomorrow morning
            <br />
            could go differently.
          </h2>
          <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-white/80">
            Make an account, add your route and the times you usually leave, and
            see who&apos;s already heading your way. It&apos;s free.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href={routes.signUp}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-[15px] font-semibold text-[var(--cc-color-1)] transition hover:bg-[color-mix(in_srgb,var(--cc-color-2)_25%,white)]"
            >
              Create free account
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href={routes.signIn}
              className="inline-flex h-12 items-center rounded-full border border-white/40 px-7 text-[15px] font-semibold text-white transition hover:bg-white/10"
            >
              Sign in
            </Link>
          </div>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

export function HomePage() {
  return (
    <SiteShell>
      <JsonLd />
      <SectionScroller />
      <div data-snap-page>
        <HomeHero />
        <HowItWorks />
        <FindRideBand />
        <WaysToMove />
        <SafetyTrust />
        <Community />
        <Faq />
        <JoinBand />
      </div>
    </SiteShell>
  );
}
