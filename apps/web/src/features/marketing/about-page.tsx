"use client";

import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  GraduationCap,
  Home,
  Mail,
  Target,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";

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

const CONTACT_EMAIL = "hello@commucircle.com";

/* ---------- 1. Opening: skyline banner, curve, mission ---------- */

const ease = [0.22, 1, 0.36, 1] as const;

/*
 * The ride photo covers the right 52% of the block under the banner. This mask
 * keeps only the part below the curve: the curve's own shape for the top 8rem
 * (the svg's height on laptop), then everything underneath it.
 */
const curveShape = encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="691.2 0 748.8 160" preserveAspectRatio="none"><path d="M0 70 C 260 150, 560 150, 820 96 S 1240 10, 1440 40 V160 H0 Z"/></svg>',
);
const maskLayers = `url("data:image/svg+xml,${curveShape}"), linear-gradient(#000, #000)`;
const belowCurveMask = {
  maskImage: maskLayers,
  WebkitMaskImage: maskLayers,
  maskSize: "100% 8rem, 100% calc(100% - 8rem + 1px)",
  WebkitMaskSize: "100% 8rem, 100% calc(100% - 8rem + 1px)",
  maskPosition: "0 0, 0 calc(8rem - 1px)",
  WebkitMaskPosition: "0 0, 0 calc(8rem - 1px)",
  maskRepeat: "no-repeat",
  WebkitMaskRepeat: "no-repeat",
} as const;

function AboutHero() {
  const reduce = useReducedMotion();

  return (
    <section
      data-snap-section
      className="relative flex flex-col overflow-hidden bg-[var(--color-bg)] lg:min-h-svh"
    >
      {/* Banner */}
      <div className="relative isolate min-h-[40rem] flex-1 md:min-h-[42rem] lg:flex lg:min-h-0 lg:flex-col lg:justify-center">
        <motion.div
          className="absolute inset-y-0 right-0 -z-10 w-full overflow-hidden lg:w-[74%]"
          initial={reduce ? false : { opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.4, ease }}
        >
          <Image
            src="/images/landing/cc-about-minar.jpg"
            alt="Minar-e-Pakistan and a minaret of the Badshahi Mosque above the rooftops of Lahore"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 75vw"
            className="object-cover object-[62%_center] motion-safe:animate-[cc-kenburns_30s_ease-in-out_infinite_alternate]"
          />
        </motion.div>
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,var(--color-bg)_0%,var(--color-bg)_36%,color-mix(in_srgb,var(--color-bg)_55%,transparent)_52%,transparent_70%)] lg:bg-[linear-gradient(90deg,var(--color-bg)_0%,var(--color-bg)_27%,color-mix(in_srgb,var(--color-bg)_70%,transparent)_40%,transparent_62%)]"
        />

        <Wrap className="short:pt-[calc(4.5rem+3rem)] short:pb-20 pt-[calc(4rem+3.5rem+env(safe-area-inset-top))] md:pt-[calc(4.5rem+4.5rem)] lg:pt-[calc(4.5rem+3rem)] lg:pb-28">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease }}
            className="max-w-md"
          >
            <h1 className="short:text-[2.75rem] font-[family-name:var(--font-display)] text-[clamp(2.4rem,5vw,3.6rem)] leading-[1.04] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
              About CommuCircle
            </h1>
            <p className="short:mt-3 mt-4 max-w-sm text-[17px] leading-relaxed text-[var(--color-fg-secondary)] md:text-[18px]">
              People on the same road, sharing the same ride. That&apos;s the
              whole idea, and we&apos;re building it for Pakistan.
            </p>
            <a
              href="#story"
              className="group short:mt-5 mt-7 inline-flex items-center gap-2 text-[15px] font-semibold text-[var(--cc-color-3)]"
            >
              How it began
              <ArrowDown className="size-4 transition-transform group-hover:translate-y-0.5" />
            </a>
          </motion.div>
        </Wrap>
      </div>

      {/* The curve, with a route drawn along it */}
      <div className="relative -mt-20 md:-mt-28 lg:-mt-32">
        <div
          aria-hidden
          className="absolute inset-x-0 top-[4.75rem] bottom-0 bg-[var(--color-bg)] md:top-[6.75rem] lg:top-[7.75rem]"
        />
        {/* Laptop and up: the ride photo sits in the bottom-right corner, flush
            with the edge. Its top edge is the banner's own curve and its left
            side sweeps down in an arc, so it reads as part of the banner. */}
        <div className="pointer-events-none absolute top-0 right-0 bottom-0 z-[1] hidden w-[52%] overflow-hidden rounded-tl-[70%_100%] lg:block">
          <div className="h-full w-full" style={belowCurveMask}>
            <MotionImage
              src="/images/landing/cc-about-ride.jpg"
              alt="A driver and a smiling passenger sharing a ride on a bright morning"
              sizes="52vw"
              reveal="right"
              parallax={0}
              className="h-full w-full"
              imgClassName="object-[center_22%]"
            />
          </div>
        </div>
        <svg
          aria-hidden
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-20 w-full md:h-28 lg:h-32"
        >
          <motion.path
            d="M0 70 C 260 150, 560 150, 820 96 S 1240 10, 1440 40"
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
        <Float
          className="absolute right-[6%] bottom-8 z-10 hidden lg:block"
          delay={0.9}
        >
          <div className="flex items-center gap-3 rounded-2xl bg-[var(--color-bg-elevated)] px-4 py-3 shadow-xl ring-1 ring-[var(--color-border)]">
            <span className="flex -space-x-2">
              <span className="grid size-8 place-items-center rounded-full bg-[var(--cc-color-1)] text-[11px] font-bold text-white ring-2 ring-white">
                SA
              </span>
              <span className="grid size-8 place-items-center rounded-full bg-[var(--cc-color-2)] text-[11px] font-bold text-[var(--cc-color-1)] ring-2 ring-white">
                HR
              </span>
            </span>
            <span>
              <span className="block text-[12px] text-[var(--color-fg-muted)]">
                Same office, same time
              </span>
              <span className="block text-[14px] font-semibold text-[var(--color-fg)]">
                One car instead of two
              </span>
            </span>
          </div>
        </Float>
        <svg
          aria-hidden
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-0 h-20 w-full md:h-28 lg:h-32"
        >
          <path
            d="M0 70 C 260 150, 560 150, 820 96 S 1240 10, 1440 40 V160 H0 Z"
            fill="var(--color-bg)"
          />
        </svg>

        <Wrap className="short:pb-3 short:pt-[9.25rem] relative z-[2] pt-20 pb-12 md:pt-28 lg:pt-36 lg:pb-10">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.35, ease }}
            className="max-w-md lg:max-w-[26rem]"
          >
            <h2 className="flex items-center gap-3 font-[family-name:var(--font-display)] text-[22px] font-extrabold text-[var(--cc-color-1)] md:text-[26px]">
              <span className="grid size-9 place-items-center rounded-full bg-[var(--cc-color-1)] text-white">
                <Target className="size-[18px]" strokeWidth={2} />
              </span>
              Our mission
            </h2>
            <p className="short:text-[15px] mt-3 text-[16px] leading-relaxed text-[var(--color-fg-secondary)] md:text-[17px]">
              Make the daily commute cheaper, calmer and a lot less lonely, by
              putting people who already share a road into the same car. Easier
              on your pocket, and on the city.
            </p>
          </motion.div>

          {/* Phones and tablets: the photo sits under the text */}
          <div className="relative mt-8 lg:hidden">
            <MotionImage
              src="/images/landing/cc-about-ride.jpg"
              alt="A driver and a smiling passenger sharing a ride on a bright morning"
              sizes="100vw"
              reveal="circle"
              parallax={0}
              className="aspect-[4/3] rounded-[2rem] rounded-tl-[8rem] md:aspect-[16/9] md:rounded-tl-[12rem]"
              imgClassName="object-[center_42%]"
            />
          </div>
        </Wrap>
      </div>
    </section>
  );
}

/* ---------- 2. Why it exists ---------- */

function Story() {
  return (
    <Screen id="story" className="bg-[var(--color-bg-muted)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <Reveal className="relative order-2 mx-auto w-full max-w-md lg:order-1 lg:max-w-none">
          <div
            aria-hidden
            className="absolute inset-0 translate-x-4 translate-y-4 rounded-[46%_54%_42%_58%/55%_45%_55%_45%] border-2 border-[color-mix(in_srgb,var(--cc-color-3)_45%,transparent)]"
          />
          <MotionImage
            src="/images/landing/cc-about-karachi.jpg"
            alt="Morning traffic on a wide Karachi road, with an office tower ahead"
            sizes="(max-width: 1024px) 100vw, 480px"
            reveal="left"
            className="aspect-[4/5] rounded-[46%_54%_42%_58%/55%_45%_55%_45%] lg:aspect-auto lg:h-[min(62svh,32rem)]"
            imgClassName="object-[center_70%]"
          />
        </Reveal>

        <Reveal delay={0.08} className="order-1 lg:order-2">
          <Eyebrow>Why it exists</Eyebrow>
          <Heading>
            The traffic was never the real problem. Facing it alone was.
          </Heading>
          <div className="short:mt-4 short:space-y-3 short:text-[15px] mt-6 max-w-xl space-y-4 text-[16px] leading-relaxed text-[var(--color-fg-secondary)] md:text-[17px]">
            <p>
              Petrol keeps getting dearer. Rickshaw fares change with the
              driver&apos;s mood, and the bus never seems to stop where you need
              it. Meanwhile someone from the next block drives your exact road,
              at your exact time, with three empty seats.
            </p>
            <p>
              Nobody asks, because asking a near-stranger for a lift feels
              awkward. And saying yes to one feels like a risk. CommuCircle
              exists to take the awkwardness out of the ask and the guesswork
              out of the yes.
            </p>
          </div>
          <p className="short:mt-5 mt-8 border-l-[3px] border-[var(--cc-color-2)] pl-4 font-[family-name:var(--font-display)] text-[18px] font-semibold text-[var(--cc-color-1)] md:text-[20px]">
            Same road, fewer cars, and people you can actually place.
          </p>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

/* ---------- 3. What we believe ---------- */

const beliefs = [
  {
    title: "Trust comes from knowing who someone is.",
    body: "A star rating from strangers tells you very little. Knowing the person works two floors up, or studies in your department, tells you a lot.",
  },
  {
    title: "Cheaper should never mean less careful.",
    body: "Saving on petrol is the nice part. Getting home safely is the part that matters, so it gets the most attention.",
  },
  {
    title: "You don't owe anyone a reason.",
    body: "If a ride doesn't feel right, you can skip it. No explanation, no awkward message, no hard feelings.",
  },
  {
    title: "The best commute is the one you stop thinking about.",
    body: "Same people, same time, every morning. Once it's set up, it should just happen.",
  },
] as const;

function Beliefs() {
  return (
    <Screen id="beliefs" className="bg-[var(--cc-color-1)] text-white">
      <svg
        aria-hidden
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <path
          d="M-60 620 C 240 540, 420 690, 700 600 S 1180 420, 1500 470"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth="60"
          fill="none"
        />
      </svg>
      <Wrap className="relative grid items-center gap-12 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
        <div>
          <Reveal>
            <Eyebrow light>What we believe</Eyebrow>
            <Heading light>A few things we feel strongly about.</Heading>
          </Reveal>
          <ol className="short:mt-6 short:gap-y-5 mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {beliefs.map((item, i) => (
              <Reveal key={item.title} delay={0.06 * i}>
                <li className="border-t border-white/15 pt-4">
                  <span className="font-[family-name:var(--font-display)] text-[13px] font-bold text-[var(--cc-color-2)]">
                    0{i + 1}
                  </span>
                  <h3 className="short:text-[16px] mt-1.5 font-[family-name:var(--font-display)] text-[17px] leading-snug font-bold md:text-[18px]">
                    {item.title}
                  </h3>
                  <p className="short:text-[14px] mt-2 text-[15px] leading-relaxed text-white/70">
                    {item.body}
                  </p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>

        <Reveal
          delay={0.12}
          className="relative mx-auto hidden w-full max-w-sm lg:block"
        >
          <MotionImage
            src="/images/landing/cc-about-woman.jpg"
            alt="A woman in a bright printed dupatta walking along a city road in the morning"
            sizes="380px"
            reveal="up"
            className="rounded-[10rem_10rem_2rem_10rem] lg:h-[min(64svh,33rem)]"
            imgClassName="object-[center_40%]"
          />
          <Float className="absolute -bottom-3 -left-8" delay={0.5}>
            <div className="rounded-2xl bg-white px-4 py-3 text-[var(--color-fg)] shadow-xl">
              <p className="text-[12px] text-[var(--color-fg-muted)]">
                Not feeling it?
              </p>
              <p className="text-[14px] font-semibold">
                Skip the ride. No questions.
              </p>
            </div>
          </Float>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

/* ---------- 4. Who it's for ---------- */

const audiences = [
  {
    icon: Building2,
    title: "Offices",
    body: "Colleagues already leave the same gate within minutes of each other. They just never compare notes.",
    href: routes.companies,
  },
  {
    icon: GraduationCap,
    title: "Universities",
    body: "Students and staff on the same roads every morning, most of them paying for it on their own.",
    href: routes.universities,
  },
  {
    icon: Home,
    title: "Neighbourhoods",
    body: "The people on your street who leave when you do. You've probably nodded at them for years.",
    href: routes.signUp,
  },
] as const;

function WhoFor() {
  return (
    <Screen id="who" className="bg-[var(--color-bg)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
        <Reveal className="relative order-2 mx-auto w-full max-w-lg lg:order-1 lg:max-w-none">
          <MotionImage
            src="/images/landing/cc-about-saddar-walk.jpg"
            alt="A man in shalwar kameez walking to work along a sunlit street in Saddar"
            sizes="(max-width: 1024px) 100vw, 560px"
            reveal="right"
            className="aspect-[5/4] rounded-[2rem] rounded-tl-[9rem] rounded-br-[9rem] lg:aspect-auto lg:h-[min(60svh,31rem)]"
            imgClassName="object-[center_58%]"
          />
          <Float className="absolute top-6 -right-2 sm:-right-6" delay={0.4}>
            <div className="rotate-[2deg] rounded-xl bg-[var(--cc-color-2)] px-4 py-2.5 text-sm font-semibold text-[var(--cc-color-1)] shadow-lg">
              Saddar to I.I. Chundrigar · 8:20
            </div>
          </Float>
        </Reveal>

        <div className="order-1 lg:order-2">
          <Reveal>
            <Eyebrow>Who it&apos;s for</Eyebrow>
            <Heading>People who make the same trip every single day.</Heading>
            <Lead>
              CommuCircle isn&apos;t for the odd trip to the airport. It&apos;s
              for the commute you could do with your eyes closed.
            </Lead>
          </Reveal>
          <ul className="short:mt-5 mt-8 divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
            {audiences.map((item, i) => (
              <Reveal key={item.title} delay={0.06 * i}>
                <li>
                  <Link
                    href={item.href}
                    className="group short:py-3 flex items-start gap-4 py-4"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[color-mix(in_srgb,var(--cc-color-2)_18%,white)] text-[var(--cc-color-1)] transition-colors group-hover:bg-[var(--cc-color-1)] group-hover:text-white">
                      <item.icon className="size-5" strokeWidth={1.8} />
                    </span>
                    <span className="flex-1">
                      <span className="block font-[family-name:var(--font-display)] text-[17px] font-bold text-[var(--color-fg)]">
                        {item.title}
                      </span>
                      <span className="short:text-[14px] mt-0.5 block text-[15px] leading-relaxed text-[var(--color-fg-secondary)]">
                        {item.body}
                      </span>
                    </span>
                    <ArrowUpRight className="mt-1 size-5 shrink-0 text-[var(--color-fg-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--cc-color-3)]" />
                  </Link>
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
      </Wrap>
    </Screen>
  );
}

/* ---------- 5. The people behind it ---------- */

function Team() {
  return (
    <Screen id="team" className="bg-[var(--color-bg-muted)]">
      <Wrap>
        <Reveal className="max-w-2xl">
          <Eyebrow>The people behind it</Eyebrow>
          <Heading>
            Built in Pakistan, by people stuck in the same traffic.
          </Heading>
          <Lead className="max-w-xl">
            We aren&apos;t building this from somewhere far away. These are our
            roads, our signals and our petrol prices too. If something in the
            app feels off, you&apos;ll be telling the people who use it every
            morning as well.
          </Lead>
        </Reveal>

        <div className="short:mt-7 mt-10 grid gap-5 md:grid-cols-2">
          <Reveal>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="group short:min-h-[12rem] relative flex min-h-[14rem] flex-col justify-between overflow-hidden rounded-[2rem] rounded-tr-[6rem] bg-[var(--color-bg-elevated)] p-7 ring-1 ring-[var(--color-border)] transition-shadow hover:shadow-[0_30px_60px_-35px_rgba(2,88,51,0.45)]"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-[var(--cc-color-1)] text-white">
                <Mail className="size-5" strokeWidth={1.8} />
              </span>
              <span>
                <span className="block font-[family-name:var(--font-display)] text-[22px] font-bold text-[var(--cc-color-1)]">
                  Write to us
                </span>
                <span className="mt-1 block text-[15px] leading-relaxed text-[var(--color-fg-secondary)]">
                  An idea, a complaint, or a route you wish we covered.
                </span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--cc-color-3)]">
                  {CONTACT_EMAIL}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </span>
            </a>
          </Reveal>

          <Reveal delay={0.08}>
            <Link
              href={routes.careers}
              className="group short:min-h-[12rem] relative flex min-h-[14rem] flex-col justify-between overflow-hidden rounded-[2rem] rounded-bl-[6rem] bg-[var(--cc-color-3)] p-7 text-white transition-colors hover:bg-[var(--cc-color-1)]"
            >
              <svg
                aria-hidden
                viewBox="0 0 400 240"
                preserveAspectRatio="xMidYMid slice"
                className="absolute inset-0 h-full w-full"
              >
                <path
                  d="M120 260 C 180 170, 260 200, 300 120 S 380 30, 440 20"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="2.5"
                  strokeDasharray="2 10"
                  strokeLinecap="round"
                  fill="none"
                />
                <circle cx="300" cy="120" r="6" fill="var(--cc-color-2)" />
              </svg>
              <span className="relative grid size-11 place-items-center rounded-xl bg-white/15 text-white">
                <Briefcase className="size-5" strokeWidth={1.8} />
              </span>
              <span className="relative">
                <span className="block font-[family-name:var(--font-display)] text-[22px] font-bold">
                  Work with us
                </span>
                <span className="mt-1 block max-w-sm text-[15px] leading-relaxed text-white/80">
                  If fixing the daily commute sounds like a problem worth your
                  time, have a look at what&apos;s open.
                </span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-white">
                  See open roles
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </span>
            </Link>
          </Reveal>
        </div>
      </Wrap>
    </Screen>
  );
}

/* ---------- 6. Close ---------- */

function Closing() {
  return (
    <Screen id="join" className="bg-[var(--cc-color-1)]" wave="var(--color-bg)">
      <svg
        aria-hidden
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <path
          d="M700 760 C 800 560, 960 600, 1040 430 S 1230 200, 1480 160"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="70"
          fill="none"
        />
        <path
          d="M740 720 C 820 560, 970 590, 1050 430 S 1230 210, 1460 170"
          stroke="var(--cc-color-2)"
          strokeWidth="3"
          strokeDasharray="2 14"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="1050" cy="430" r="10" fill="var(--cc-color-2)" />
        <circle cx="1250" cy="236" r="8" fill="white" />
      </svg>
      <Wrap className="relative">
        <Reveal className="max-w-2xl">
          <Eyebrow light>Your turn</Eyebrow>
          <h2 className="short:text-[2.9rem] mt-4 font-[family-name:var(--font-display)] text-[clamp(2.4rem,5.5vw,4rem)] leading-[1.04] font-extrabold tracking-[-0.03em] text-white">
            Someone on your road
            <br />
            is leaving at 8:15 too.
          </h2>
          <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-white/80">
            Add your route once and see who&apos;s already heading the same way.
            Joining is free, and you decide who you ride with.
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
              href={routes.contact}
              className="inline-flex h-12 items-center rounded-full border border-white/30 px-7 text-[15px] font-semibold text-white transition hover:bg-white/10"
            >
              Ask us something first
            </Link>
          </div>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

export function AboutPage() {
  return (
    <SiteShell>
      <SectionScroller />
      <div data-snap-page>
        <AboutHero />
        <Story />
        <Beliefs />
        <WhoFor />
        <Team />
        <Closing />
      </div>
    </SiteShell>
  );
}
