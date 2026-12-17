"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  CalendarClock,
  Car,
  Clock,
  GraduationCap,
  Map,
  MapPin,
  Moon,
  ParkingCircle,
  Smile,
  Users,
} from "lucide-react";

import {
  Blob,
  Card,
  CheckList,
  ClosingBand,
  SideNote,
} from "@/components/marketing/blocks";
import { MotionImage } from "@/components/marketing/motion-image";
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

type Icon = React.ComponentType<{ className?: string }>;

type OrgConfig = {
  banner: {
    title: string;
    lead: string;
    image: string;
    imageAlt: string;
    imageClassName: string;
    facts: { icon: Icon; title: string; body: string }[];
  };
  why: {
    eyebrow: string;
    title: string;
    lead: string;
    points: string[];
    image: string;
    imageAlt: string;
    imageClassName: string;
  };
  card: {
    heading: string;
    place: string;
    rows: { icon: Icon; label: string; value: string }[];
    tags: string[];
  };
  steps: { eyebrow: string; title: string; lead: string; note: string };
  closing: { title: string; body: string };
};

function SetupCard({ card }: { card: OrgConfig["card"] }) {
  const reduce = useReducedMotion();
  return (
    <Card>
      <p className="text-[12.5px] font-semibold text-[var(--cc-color-3)]">
        {card.heading}
      </p>
      <p className="font-[family-name:var(--font-display)] text-[19px] font-bold text-[var(--cc-color-1)]">
        {card.place}
      </p>
      <ul className="short:mt-3 mt-4 space-y-2">
        {card.rows.map((row, i) => (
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
            <span className="text-right text-[14px] font-semibold">
              {row.value}
            </span>
          </motion.li>
        ))}
      </ul>
      <div className="short:mt-4 mt-5 flex flex-wrap gap-1.5">
        {card.tags.map((t) => (
          <span
            key={t}
            className="rounded-full bg-[var(--cc-color-1)] px-3 py-1 text-[12px] font-semibold text-white"
          >
            {t}
          </span>
        ))}
      </div>
    </Card>
  );
}

function OrgPage({ config }: { config: OrgConfig }) {
  const c = config;
  return (
    <SiteShell>
      <SectionScroller />
      <div data-snap-page>
        <PageBanner
          title={c.banner.title}
          lead={c.banner.lead}
          image={c.banner.image}
          imageAlt={c.banner.imageAlt}
          imageClassName={c.banner.imageClassName}
          curve="wave"
        >
          <BannerFacts items={c.banner.facts} />
        </PageBanner>

        <Screen id="why" className="bg-[var(--color-bg-muted)]">
          <Wrap className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
            <Reveal className="relative order-2 lg:order-1">
              <MotionImage
                src={c.why.image}
                alt={c.why.imageAlt}
                sizes="(max-width: 1024px) 100vw, 600px"
                reveal="left"
                className="aspect-[4/3] rounded-[2rem] rounded-tr-[9rem] rounded-bl-[9rem] lg:aspect-auto lg:h-[min(60svh,31rem)]"
                imgClassName={c.why.imageClassName}
              />
            </Reveal>
            <Reveal delay={0.08} className="order-1 lg:order-2">
              <Eyebrow>{c.why.eyebrow}</Eyebrow>
              <Heading>{c.why.title}</Heading>
              <Lead>{c.why.lead}</Lead>
              <CheckList items={c.why.points} />
            </Reveal>
          </Wrap>
        </Screen>

        <Screen id="setup" className="bg-[var(--color-bg)]">
          <Wrap className="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
            <Reveal>
              <Eyebrow>{c.steps.eyebrow}</Eyebrow>
              <Heading>{c.steps.title}</Heading>
              <Lead>{c.steps.lead}</Lead>
              <SideNote>{c.steps.note}</SideNote>
            </Reveal>
            <Reveal delay={0.1} className="relative mx-auto w-full max-w-md">
              <Blob />
              <SetupCard card={c.card} />
            </Reveal>
          </Wrap>
        </Screen>

        <ClosingBand
          eyebrow="Let's talk"
          title={c.closing.title}
          body={c.closing.body}
          primary={{ href: routes.contact, label: "Start the conversation" }}
          secondary={{ href: routes.safety, label: "How we keep it safe" }}
        />
      </div>
    </SiteShell>
  );
}

const companies: OrgConfig = {
  banner: {
    title: "For companies",
    lead: "Help your team get to work together. Colleagues on the same road, sharing the same car, arriving calmer.",
    image: "/images/landing/cc-pg-companies.jpg",
    imageAlt: "Two glass office towers against a blue sky in Karachi",
    imageClassName: "object-[50%_35%]",
    facts: [
      {
        icon: ParkingCircle,
        title: "Fewer cars at the gate",
        body: "Empty seats filled by colleagues, less pressure on parking.",
      },
      {
        icon: Clock,
        title: "Calmer arrivals",
        body: "A shared, regular ride is easier to plan around than a rickshaw.",
      },
      {
        icon: Smile,
        title: "A perk people use",
        body: "Not a policy in a handbook. Something that changes Monday morning.",
      },
    ],
  },
  why: {
    eyebrow: "Why it works at work",
    title:
      "Your people already share a destination. Most of them share a road.",
    lead: "Every morning your car park fills with cars carrying one person each, often from the same few neighbourhoods. CommuCircle puts those people in touch, and the trust is already there: they work together.",
    points: [
      "Colleagues match with colleagues first",
      "Built around real shifts, including late and early ones",
      "Captains are checked before anyone rides with them",
    ],
    image: "/images/landing/cc-real-backseat.jpg",
    imageAlt: "Colleagues sharing a car on the way to work",
    imageClassName: "object-[center_62%]",
  },
  card: {
    heading: "Workplace circle",
    place: "Head office, I.I. Chundrigar Road",
    rows: [
      { icon: CalendarClock, label: "Shifts", value: "9 to 6 · 2 to 11" },
      { icon: Map, label: "Main corridors", value: "Gulshan, DHA, Nazimabad" },
      {
        icon: MapPin,
        label: "Pickup points",
        value: "Gate 2, Nipa, Teen Talwar",
      },
    ],
    tags: ["Colleagues first", "Checked Captains", "Free to join"],
  },
  steps: {
    eyebrow: "Getting started",
    title: "We start by listening, not with a mass email.",
    lead: "Tell us where your offices are, the shifts you run and the areas your people come from. We help you invite the first group, so the early rides feel natural. Your team signs up free.",
    note: "Each ride is an arrangement between colleagues. Your company isn't organising or providing the transport, and joining is always each person's own choice.",
  },
  closing: {
    title: "Tell us about your sites and shifts.",
    body: "We'll come back with what a first circle at your company could look like. No obligation.",
  },
};

const universities: OrgConfig = {
  banner: {
    title: "For universities",
    lead: "Students and staff on the same road to the same gate. A safer, cheaper way to get to class.",
    image: "/images/landing/cc-pg-uni.jpg",
    imageAlt:
      "A smiling student in a hijab holding her notes outside a campus building",
    imageClassName: "object-[60%_30%]",
    facts: [
      {
        icon: GraduationCap,
        title: "Classmates first",
        body: "Matches start with people from your own campus.",
      },
      {
        icon: Car,
        title: "Share the cost",
        body: "Ride along on a trip someone's making anyway, and split the running costs.",
      },
      {
        icon: Moon,
        title: "Late classes, covered",
        body: "Ride or walk home with someone after evening labs.",
      },
    ],
  },
  why: {
    eyebrow: "Why it works on campus",
    title: "Your students come from the same few areas, at the same few times.",
    lead: "Some have cars with empty seats, many don't, and most leave at the same time for the same 8:30 class. CommuCircle connects them, and for the walk from the point or the gate, there's a walking partner too.",
    points: [
      "Timetables, not office hours: match by the days you have class",
      "Walking partners for the stretch from the bus stop or gate",
      "Every Captain checked, whether student or staff",
    ],
    image: "/images/landing/cc-pg-uni2.jpg",
    imageAlt: "A sandstone university building with a dome against a blue sky",
    imageClassName: "object-[center_55%]",
  },
  card: {
    heading: "Campus circle",
    place: "Main campus, University Road",
    rows: [
      {
        icon: CalendarClock,
        label: "Busiest times",
        value: "8:30 in · 4:30 out",
      },
      { icon: Map, label: "Main corridors", value: "Gulshan, Johar, Malir" },
      { icon: Users, label: "Who can join", value: "Students and staff" },
    ],
    tags: ["Campus first", "Walking partners", "Free to join"],
  },
  steps: {
    eyebrow: "Getting started",
    title: "We work with student affairs, not around them.",
    lead: "Tell us about your campus, the gates and the areas your students travel from. We help you introduce CommuCircle in a way that suits your community, and students sign up free.",
    note: "Rides are arranged between members, not by the university. Your institution isn't providing the transport, and joining is always each student's own choice.",
  },
  closing: {
    title: "Bring CommuCircle to your campus.",
    body: "Whether you work in student life, transport or administration, we'd like to hear what your students need.",
  },
};

export function CompaniesPage() {
  return <OrgPage config={companies} />;
}

export function UniversitiesPage() {
  return <OrgPage config={universities} />;
}
