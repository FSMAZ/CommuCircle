"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  BadgeCheck,
  CalendarDays,
  Car,
  Clock,
  FileCheck2,
  Flag,
  MapPin,
  Wallet,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import {
  Blob,
  Card,
  CheckList,
  ClosingBand,
  SideNote,
} from "@/components/marketing/blocks";
import {
  ComingSoonCard,
  ComingSoonTag,
} from "@/components/marketing/coming-soon";
import { Float, MotionImage } from "@/components/marketing/motion-image";
import { PageBanner } from "@/components/marketing/page-banner";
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

const ease = [0.22, 1, 0.36, 1] as const;
const DRAFT_KEY = "cc-hire-driver-draft";
const soon = isComingSoon("need-driver");

function RequestForm() {
  const router = useRouter();
  const [car, setCar] = useState("");
  const [route, setRoute] = useState("");
  const [time, setTime] = useState("08:00");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ car, route, time }));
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
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--cc-color-1)] text-white">
          <Car className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={label}>Your car</span>
          <input
            value={car}
            onChange={(e) => setCar(e.target.value)}
            placeholder="Corolla, automatic"
            className={input}
            autoComplete="off"
          />
        </span>
      </label>
      <label className={field}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--cc-color-3)] text-white">
          <MapPin className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={label}>Daily route</span>
          <input
            value={route}
            onChange={(e) => setRoute(e.target.value)}
            placeholder="DHA to I.I. Chundrigar"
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
          <span className={label}>Shift starts</span>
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
        <FileCheck2 className="size-4" />
        Post my request
      </button>
    </form>
  );
}

function TheHour() {
  return (
    <Screen id="the-hour" className="bg-[var(--color-bg-muted)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1fr_0.8fr] lg:gap-20">
        <Reveal>
          <Eyebrow>Why people hire</Eyebrow>
          <Heading>
            Two hours a day behind the wheel is a lot of your life.
          </Heading>
          <Lead>
            You already own the car. What you&apos;re short of is the time and
            the patience for Shahrah-e-Faisal at 8:30. A regular driver on a
            fixed shift gives you that time back, to work, to call home, or just
            to sit.
          </Lead>
          <CheckList
            items={[
              "A fixed driver for your fixed route, not a different face each day",
              "Monthly, per-trip or a mix, whatever suits you both",
              "Your car stays yours. They drive it, you keep the keys",
            ]}
          />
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
            src="/images/landing/cc-pg-hire2.jpg"
            alt="A man in a suit working on his laptop while seated"
            sizes="(max-width: 1024px) 100vw, 420px"
            reveal="up"
            className="aspect-[4/5] rounded-t-full rounded-b-[2rem] lg:aspect-auto lg:h-[min(64svh,34rem)]"
            imgClassName="object-[center_35%]"
          />
          <Float className="absolute bottom-10 -left-2 sm:-left-8" delay={0.5}>
            <div className="rotate-[-3deg] rounded-xl bg-[var(--cc-color-1)] px-4 py-2.5 text-sm font-semibold text-white shadow-lg">
              Back seat, inbox done by 9
            </div>
          </Float>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

function RequestCard() {
  const reduce = useReducedMotion();
  const rows = [
    { icon: Car, label: "Car", value: "Corolla 2019 · Automatic" },
    { icon: Flag, label: "Route", value: "DHA → I.I. Chundrigar" },
    { icon: CalendarDays, label: "Shift", value: "Mon–Sat · 8:00 to 6:30" },
    { icon: Wallet, label: "Pay", value: "Monthly · fuel separate" },
  ] as const;
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <p className="font-[family-name:var(--font-display)] text-[17px] font-bold text-[var(--cc-color-1)]">
          Your driver request
        </p>
        <span className="rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_18%,transparent)] px-3 py-1 text-[12px] font-semibold text-[var(--cc-color-1)]">
          Open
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
      <div className="short:mt-4 mt-5 flex flex-wrap gap-2">
        {["LTV licence, 5+ years", "Police verification", "Urdu & English"].map(
          (t) => (
            <span
              key={t}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cc-color-1)] px-3 py-1 text-[12px] font-semibold text-white"
            >
              <BadgeCheck className="size-3.5" />
              {t}
            </span>
          ),
        )}
      </div>
    </Card>
  );
}

function YourTerms() {
  return (
    <Screen id="your-terms" className="bg-[var(--color-bg)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
        <Reveal className="relative order-2 mx-auto w-full max-w-md lg:order-1">
          <Blob variant={1} />
          <RequestCard />
        </Reveal>
        <Reveal delay={0.08} className="order-1 lg:order-2">
          <Eyebrow>You set the terms</Eyebrow>
          <Heading>Write down exactly what you need, once.</Heading>
          <Lead>
            Your car and gearbox, the route, the shift and the days. How you
            want to pay and your budget, whether fuel is included, how much
            experience you want, and the languages you&apos;d like spoken. We
            only suggest drivers who fit.
          </Lead>
          <SideNote>
            The arrangement is between you and the driver: pay, leave, fuel and
            insurance are agreed by the two of you. We make the introduction and
            check the driver; we don&apos;t employ them.
          </SideNote>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

function Requirements() {
  const reduce = useReducedMotion();
  const cols = [
    {
      title: "What we ask of every driver",
      items: [
        "A valid LTV or HTV licence, held for at least five years",
        "Police verification or a background check",
        "A clean driving record",
        "References from a previous employer",
      ],
      dark: true,
    },
    {
      title: "What we ask of car owners",
      items: [
        "Registration book, original or attested copy",
        "Token tax and insurance up to date",
        "Photos of the car: front, back and inside",
        "A fixed pickup, drop-off and shift time",
      ],
      dark: false,
    },
  ] as const;

  return (
    <Screen id="requirements" className="bg-[var(--color-bg-muted)]">
      <Wrap>
        <Reveal className="max-w-2xl">
          <Eyebrow>Both sides are checked</Eyebrow>
          <Heading>Trust has to go both ways.</Heading>
          <Lead>
            Someone driving your car every day should be properly vetted. And a
            driver taking a regular job should know the car is legal and the job
            is real.
          </Lead>
        </Reveal>
        <div className="short:mt-7 mt-10 grid gap-5 md:grid-cols-2">
          {cols.map((col, i) => (
            <motion.div
              key={col.title}
              initial={reduce ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.55, delay: 0.1 + i * 0.12, ease }}
              className={
                col.dark
                  ? "rounded-[2rem] rounded-tr-[6rem] bg-[var(--cc-color-1)] p-7 text-white"
                  : "rounded-[2rem] rounded-bl-[6rem] bg-[var(--color-bg-elevated)] p-7 ring-1 ring-[var(--color-border)]"
              }
            >
              <h3
                className={
                  col.dark
                    ? "font-[family-name:var(--font-display)] text-[22px] font-extrabold"
                    : "font-[family-name:var(--font-display)] text-[22px] font-extrabold text-[var(--cc-color-1)]"
                }
              >
                {col.title}
              </h3>
              <ul className="short:mt-4 short:space-y-2 mt-5 space-y-3">
                {col.items.map((t) => (
                  <li
                    key={t}
                    className={
                      col.dark
                        ? "flex items-start gap-3 text-[15px] text-white/85"
                        : "flex items-start gap-3 text-[15px] text-[var(--color-fg-secondary)]"
                    }
                  >
                    <BadgeCheck
                      className={
                        col.dark
                          ? "mt-0.5 size-4 shrink-0 text-[var(--cc-color-2)]"
                          : "mt-0.5 size-4 shrink-0 text-[var(--cc-color-3)]"
                      }
                    />
                    {t}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </Wrap>
    </Screen>
  );
}

export function HireDriverPage() {
  return (
    <SiteShell>
      <SectionScroller />
      <div data-snap-page>
        <PageBanner
          eyebrow={soon ? <ComingSoonTag /> : "Early access"}
          title="Hire a driver"
          lead="Your car, someone else at the wheel. A regular, checked driver for your daily office run."
          image="/images/landing/cc-pg-hire.jpg"
          imageAlt="A driver in a dark suit standing at the open door of a black car"
          imageClassName="object-[55%_55%]"
          curve="wave"
          roomy={soon}
          note={
            soon
              ? undefined
              : "Early access: we're adding drivers area by area. Post your request now and we'll get in touch when there's a good fit."
          }
        >
          {soon ? (
            <ComingSoonCard
              title="Hire a driver isn't open yet"
              body="We're still working on it. Below is how it will work."
            />
          ) : (
            <RequestForm />
          )}
        </PageBanner>
        <TheHour />
        <YourTerms />
        <Requirements />
        <ClosingBand
          comingSoon={soon}
          eyebrow={soon ? "Coming soon" : "Start with your shift"}
          title={
            soon
              ? "A driver for your own car, soon."
              : "Tell us your route and your hours. We'll do the looking."
          }
          body={
            soon
              ? "You'll be able to post your car, your route and your hours here once it opens."
              : "It's free to post a request. You only commit once you've met the driver and agreed the terms."
          }
          primary={{ href: appTab("need-driver"), label: "Post a request" }}
          secondary={{
            href: routes.shareRide,
            label: "I'd rather share my car",
          }}
        />
      </div>
    </SiteShell>
  );
}
