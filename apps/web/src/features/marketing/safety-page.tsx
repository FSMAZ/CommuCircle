"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  BadgeCheck,
  Car,
  CreditCard,
  Eye,
  Flag,
  Phone,
  Route,
  ShieldAlert,
  SquareAsterisk,
  Camera,
  UserCheck,
} from "lucide-react";
import Link from "next/link";

import {
  Blob,
  Card,
  CheckList,
  ClosingBand,
  SideNote,
} from "@/components/marketing/blocks";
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
import { routes } from "@/constants/routes";

const ease = [0.22, 1, 0.36, 1] as const;

const checks = [
  { icon: CreditCard, label: "CNIC" },
  { icon: Car, label: "Car make, model and colour" },
  { icon: SquareAsterisk, label: "Number plate" },
  { icon: Camera, label: "Photos of driver and car" },
] as const;

function VerificationCard() {
  const reduce = useReducedMotion();
  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-full bg-[var(--cc-color-1)] font-[family-name:var(--font-display)] font-bold text-white">
          HR
        </span>
        <span className="flex-1">
          <span className="block font-[family-name:var(--font-display)] text-[17px] font-bold">
            Hamza R.
          </span>
          <span className="block text-[13px] text-[var(--color-fg-muted)]">
            Captain application
          </span>
        </span>
      </div>
      <ul className="short:mt-4 mt-5 space-y-2">
        {checks.map((c, i) => (
          <motion.li
            key={c.label}
            className="flex items-center gap-3 rounded-2xl bg-[var(--color-bg-muted)] px-4 py-2.5"
            initial={reduce ? false : { opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.45, delay: 0.3 + i * 0.12, ease }}
          >
            <c.icon className="size-4 shrink-0 text-[var(--cc-color-3)]" />
            <span className="flex-1 text-[14px] font-medium">{c.label}</span>
            <motion.span
              className="grid size-5 place-items-center rounded-full bg-[var(--cc-color-3)] text-white"
              initial={reduce ? false : { scale: 0 }}
              whileInView={{ scale: 1 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.3, delay: 0.6 + i * 0.12 }}
            >
              <BadgeCheck className="size-3.5" />
            </motion.span>
          </motion.li>
        ))}
      </ul>
      <motion.div
        className="short:mt-4 mt-5 flex items-center justify-between rounded-2xl bg-[var(--cc-color-1)] px-4 py-3 text-white"
        initial={reduce ? false : { opacity: 0, y: 8 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.5, delay: 1.2, ease }}
      >
        <span className="text-[14px] font-semibold">Reviewed by our team</span>
        <span className="rounded-full bg-[var(--cc-color-2)] px-3 py-0.5 text-[12px] font-bold text-[var(--cc-color-1)]">
          Approved
        </span>
      </motion.div>
    </Card>
  );
}

function CaptainChecks() {
  return (
    <Screen id="captains" className="bg-[var(--color-bg-muted)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
        <Reveal>
          <Eyebrow>Every Captain</Eyebrow>
          <Heading>
            Nobody drives on CommuCircle until we&apos;ve looked.
          </Heading>
          <Lead>
            Before a Captain can take a single rider, they send us their CNIC,
            their car&apos;s details, the number plate and photos of themselves
            and the car. A person on our team checks it and approves or rejects
            it. Members also confirm their email when they join.
          </Lead>
          <SideNote>
            The plate and the face you see on the profile are the ones that
            should pull up at your stop. If they don&apos;t match, don&apos;t
            get in.
          </SideNote>
        </Reveal>
        <Reveal delay={0.1} className="relative mx-auto w-full max-w-md">
          <Blob />
          <VerificationCard />
        </Reveal>
      </Wrap>
    </Screen>
  );
}

function YourHabits() {
  return (
    <Screen id="before-you-ride" className="bg-[var(--color-bg)]">
      <Wrap className="grid items-center gap-12 lg:grid-cols-[0.8fr_1fr] lg:gap-20">
        <Reveal className="relative order-2 mx-auto w-full max-w-sm lg:order-1 lg:max-w-none">
          <div
            aria-hidden
            className="absolute -top-3 right-6 bottom-6 -left-3 rounded-t-full rounded-b-[2rem] border-2 border-[color-mix(in_srgb,var(--cc-color-2)_60%,transparent)]"
          />
          <MotionImage
            src="/images/landing/cc-pg-safety2.jpg"
            alt="A woman in the passenger seat looking out of the car window"
            sizes="(max-width: 1024px) 100vw, 420px"
            reveal="up"
            className="aspect-[4/5] rounded-t-full rounded-b-[2rem] lg:aspect-auto lg:h-[min(64svh,34rem)]"
            imgClassName="object-[center_30%]"
          />
          <Float
            className="absolute -right-2 bottom-10 sm:-right-8"
            delay={0.5}
          >
            <div className="rotate-[3deg] rounded-xl bg-[var(--cc-color-1)] px-4 py-2.5 text-sm font-semibold text-white shadow-lg">
              Plate matches · LEB 4471
            </div>
          </Float>
        </Reveal>
        <Reveal delay={0.08} className="order-1 lg:order-2">
          <Eyebrow>Your part</Eyebrow>
          <Heading>Five habits that make every ride safer.</Heading>
          <CheckList
            items={[
              <>
                <b className="text-[var(--color-fg)]">
                  Check the plate and the face
                </b>{" "}
                against the profile before you open the door.
              </>,
              <>
                <b className="text-[var(--color-fg)]">Tell someone at home</b>{" "}
                who you&apos;re riding with and when you expect to arrive.
              </>,
              <>
                <b className="text-[var(--color-fg)]">
                  Meet at the agreed stop,
                </b>{" "}
                somewhere public, not outside your front door on day one.
              </>,
              <>
                <b className="text-[var(--color-fg)]">Keep payment simple</b>{" "}
                and agreed up front. Never send money before you&apos;ve met.
              </>,
              <>
                <b className="text-[var(--color-fg)]">Trust your gut.</b> If
                something feels off, you can cancel. No reason needed.
              </>,
            ]}
          />
        </Reveal>
      </Wrap>
    </Screen>
  );
}

function Limits() {
  return (
    <Screen id="limits" className="bg-[var(--color-bg-muted)]">
      <Wrap className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
        <Reveal>
          <Eyebrow>Being honest</Eyebrow>
          <Heading>What we can&apos;t promise, and what to do instead.</Heading>
          <Lead>
            CommuCircle connects people who share a road. We don&apos;t employ
            the drivers, own the cars or ride along. Checks lower the risk; they
            can&apos;t remove it. You decide who you travel with, and you can
            always say no.
          </Lead>
          <p className="short:mt-5 mt-7 text-[14px] text-[var(--color-fg-muted)]">
            The full terms are in our{" "}
            <Link
              href={routes.terms}
              className="font-semibold text-[var(--cc-color-3)] underline-offset-4 hover:underline"
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href={routes.guidelines}
              className="font-semibold text-[var(--cc-color-3)] underline-offset-4 hover:underline"
            >
              Community Guidelines
            </Link>
            .
          </p>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="grid gap-3">
            <div className="flex gap-4 rounded-[1.5rem] bg-[#7a1f1f] p-5 text-white">
              <ShieldAlert className="mt-0.5 size-6 shrink-0" />
              <div>
                <p className="font-[family-name:var(--font-display)] text-[17px] font-bold">
                  In an emergency, call first
                </p>
                <p className="mt-1 text-[14.5px] leading-snug text-white/85">
                  Police <b>15</b> · Rescue <b>1122</b> · Ambulance (Edhi){" "}
                  <b>115</b>. Then tell us. We are not an emergency service.
                </p>
              </div>
            </div>
            <div className="flex gap-4 rounded-[1.5rem] bg-[var(--color-bg-elevated)] p-5 ring-1 ring-[var(--color-border)]">
              <Flag className="mt-0.5 size-6 shrink-0 text-[var(--cc-color-3)]" />
              <div>
                <p className="font-[family-name:var(--font-display)] text-[17px] font-bold text-[var(--cc-color-1)]">
                  Report from inside the app
                </p>
                <p className="mt-1 text-[14.5px] leading-snug text-[var(--color-fg-secondary)]">
                  Any member can be reported from their ride request. Reports go
                  to our team, and accounts that break the guidelines can be
                  suspended or removed.
                </p>
              </div>
            </div>
            <div className="flex gap-4 rounded-[1.5rem] bg-[var(--color-bg-elevated)] p-5 ring-1 ring-[var(--color-border)]">
              <Phone className="mt-0.5 size-6 shrink-0 text-[var(--cc-color-3)]" />
              <div>
                <p className="font-[family-name:var(--font-display)] text-[17px] font-bold text-[var(--cc-color-1)]">
                  Or write to us
                </p>
                <p className="mt-1 text-[14.5px] leading-snug text-[var(--color-fg-secondary)]">
                  <a
                    href="mailto:hello@commucircle.com?subject=Safety"
                    className="font-semibold text-[var(--cc-color-3)]"
                  >
                    hello@commucircle.com
                  </a>{" "}
                  with &ldquo;Safety&rdquo; in the subject.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </Wrap>
    </Screen>
  );
}

export function SafetyPage() {
  return (
    <SiteShell>
      <SectionScroller />
      <div data-snap-page>
        <PageBanner
          title="Safety & trust"
          lead="You should know who's driving before you get in. Here's how we make that possible, and where your own judgement still matters."
          image="/images/landing/cc-pg-safety.jpg"
          imageAlt="A passenger fastening their seatbelt in the front seat of a car"
          imageClassName="object-[60%_40%]"
          curve="rise"
        >
          <BannerFacts
            items={[
              {
                icon: UserCheck,
                title: "Checked Captains",
                body: "CNIC, car, plate and photos, reviewed by a person.",
                href: "#captains",
              },
              {
                icon: Eye,
                title: "You choose who",
                body: "See the profile first. Nothing is fixed until both say yes.",
                href: "#before-you-ride",
              },
              {
                icon: Route,
                title: "Routes you know",
                body: "Matches come from your own road, office or campus.",
                href: "#limits",
              },
            ]}
          />
        </PageBanner>
        <CaptainChecks />
        <YourHabits />
        <Limits />
        <ClosingBand
          eyebrow="Questions first?"
          title="Ask us anything about safety before you sign up."
          body="We'd rather you ask than wonder. A real person writes back."
          primary={{ href: routes.contact, label: "Ask a safety question" }}
          secondary={{ href: routes.guidelines, label: "Read the guidelines" }}
        />
      </div>
    </SiteShell>
  );
}
