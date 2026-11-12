"use client";

import { Calendar, MapPin, Route } from "lucide-react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { Reveal, RevealText } from "@/components/marketing/reveal";
import { Section, SectionHeading } from "@/components/marketing/section";

const ease = [0.22, 1, 0.36, 1] as const;

const ROUTE_PATH =
  "M 48 220 C 48 180, 120 170, 160 150 S 280 120, 320 95 S 400 70, 452 58";

const STOPS = [
  { id: "home", x: 48, y: 220, label: "Home", riders: 0 },
  { id: "s1", x: 160, y: 150, label: "Gulshan", riders: 1 },
  { id: "s2", x: 280, y: 115, label: "FTC", riders: 2 },
  { id: "work", x: 452, y: 58, label: "Office", riders: 0 },
] as const;

const CONCEPTS = [
  {
    icon: Route,
    title: "Your route",
    body: "The corridor you travel regularly, from where you start to where you need to be.",
  },
  {
    icon: MapPin,
    title: "Stops along the way",
    body: "Pick-up and drop-off points where Circlers can join a Captain already on that path.",
  },
  {
    icon: Calendar,
    title: "Weekly schedule",
    body: "The days and times you travel, so matching stays close to real life.",
  },
] as const;

export function RouteNetworkDemo() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: false, margin: "-15% 0px" });
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!inView || reduce) return;
    setPhase(0);
    const timers = [
      window.setTimeout(() => setPhase(1), 400),
      window.setTimeout(() => setPhase(2), 1400),
      window.setTimeout(() => setPhase(3), 2400),
    ];
    return () => timers.forEach(clearTimeout);
  }, [inView, reduce]);

  return (
    <Section id="your-route" shade="soft" className="border-y border-[var(--color-border)]">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-16">
        <div>
          <RevealText>
            <SectionHeading
              eyebrow="Routes, stops & schedule"
              title="See how a shared commute comes together."
              description="Captains publish a familiar corridor. Circlers join near stops that already sit on that path. Your weekly rhythm keeps it grounded."
            />
          </RevealText>
          <ul className="mt-8 flex flex-col gap-6">
            {CONCEPTS.map((item, i) => (
              <Reveal key={item.title} delay={i * 0.08}>
                <li className="flex gap-4 border-t border-[var(--color-border)] pt-5">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--color-brand)_10%,white)] text-[var(--color-brand)]">
                    <item.icon className="size-5" strokeWidth={2} />
                  </div>
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-[length:var(--text-lg)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[length:var(--text-md)] leading-[var(--leading-md)] text-[var(--color-fg-secondary)]">
                      {item.body}
                    </p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ul>
        </div>

        <Reveal delay={0.1}>
          <div
            ref={ref}
            className="relative overflow-hidden rounded-[1.75rem] border border-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] bg-[linear-gradient(160deg,white,color-mix(in_srgb,var(--color-brand-subtle)_60%,white))] p-4 shadow-[0_24px_64px_rgb(2_88_51/0.1)] md:p-6"
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-brand)]">
                Live preview
              </p>
              <p className="text-[11px] text-[var(--color-fg-muted)]">
                Mon · Wed · Fri · 8:00 AM
              </p>
            </div>

            <svg
              viewBox="0 0 500 260"
              className="h-auto w-full"
              role="img"
              aria-label="Animated route map with stops and members"
            >
              <defs>
                <linearGradient id="mapRoute" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#025833" />
                  <stop offset="100%" stopColor="#70b94b" />
                </linearGradient>
              </defs>

              {[40, 80, 120, 160, 200].map((y) => (
                <line
                  key={`grid-h-${y}`}
                  x1="20"
                  y1={y}
                  x2="480"
                  y2={y}
                  stroke="#025833"
                  strokeOpacity="0.06"
                  strokeWidth="1"
                />
              ))}
              {[80, 160, 240, 320, 400].map((x) => (
                <line
                  key={`grid-v-${x}`}
                  x1={x}
                  y1="30"
                  x2={x}
                  y2="240"
                  stroke="#025833"
                  strokeOpacity="0.06"
                  strokeWidth="1"
                />
              ))}

              <motion.path
                d={ROUTE_PATH}
                fill="none"
                stroke="url(#mapRoute)"
                strokeWidth="5"
                strokeLinecap="round"
                initial={false}
                animate={{
                  pathLength: phase >= 1 ? 1 : 0,
                  opacity: phase >= 1 ? 1 : 0.2,
                }}
                transition={{ duration: 1.1, ease }}
              />

              {STOPS.map((stop, index) => (
                <g key={stop.id}>
                  <motion.circle
                    cx={stop.x}
                    cy={stop.y}
                    r="10"
                    fill="white"
                    stroke="#025833"
                    strokeWidth="2.5"
                    initial={false}
                    animate={{
                      scale: phase >= 2 ? 1 : 0,
                      opacity: phase >= 2 ? 1 : 0,
                    }}
                    transition={{ duration: 0.4, delay: index * 0.15, ease }}
                    style={{ transformOrigin: `${stop.x}px ${stop.y}px` }}
                  />
                  <motion.text
                    x={stop.x}
                    y={stop.y + 24}
                    textAnchor="middle"
                    className="fill-[#025833] text-[11px] font-semibold"
                    initial={false}
                    animate={{ opacity: phase >= 2 ? 1 : 0 }}
                    transition={{ duration: 0.3, delay: index * 0.15 + 0.1 }}
                  >
                    {stop.label}
                  </motion.text>

                  {stop.riders > 0
                    ? Array.from({ length: stop.riders }).map((_, riderIndex) => (
                        <motion.g
                          key={`${stop.id}-rider-${riderIndex}`}
                          initial={false}
                          animate={{
                            opacity: phase >= 3 ? 1 : 0,
                            y: phase >= 3 ? 0 : 8,
                          }}
                          transition={{
                            duration: 0.45,
                            delay: 0.2 + riderIndex * 0.12 + index * 0.1,
                            ease,
                          }}
                        >
                          <circle
                            cx={stop.x - 14 + riderIndex * 14}
                            cy={stop.y - 22}
                            r="9"
                            fill="#009e46"
                          />
                          <text
                            x={stop.x - 14 + riderIndex * 14}
                            y={stop.y - 18}
                            textAnchor="middle"
                            className="fill-white text-[9px] font-bold"
                          >
                            C
                          </text>
                        </motion.g>
                      ))
                    : null}
                </g>
              ))}
            </svg>

            <div className="mt-2 grid grid-cols-3 gap-2 border-t border-[var(--color-border)] pt-3 text-center text-[10px] font-medium uppercase tracking-wider text-[var(--color-fg-muted)]">
              <span>Route drawn</span>
              <span>Stops placed</span>
              <span>Members matched</span>
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
