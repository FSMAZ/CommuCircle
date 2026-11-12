"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState, type MouseEvent } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

const ROUTE_PATH = "M 8 78 C 22 58, 34 42, 48 50 S 72 32, 92 18";

const STOPS = [
  { x: 8, y: 78, label: "Home", riders: 0, delay: 0.55 },
  { x: 34, y: 44, label: "Gulshan", riders: 1, delay: 0.85 },
  { x: 58, y: 48, label: "FTC", riders: 2, delay: 1.1 },
  { x: 92, y: 18, label: "Office", riders: 0, delay: 1.35 },
] as const;

export function HeroCommuteScene() {
  const reduce = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState(0);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 42, damping: 22 });
  const sy = useSpring(my, { stiffness: 42, damping: 22 });
  const rotateY = useTransform(sx, [-0.5, 0.5], [-14, 14]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [10, -10]);
  const liftZ = useTransform(sy, [-0.5, 0.5], [12, -8]);

  useEffect(() => {
    if (reduce) {
      setPhase(3);
      return;
    }
    const timers = [
      window.setTimeout(() => setPhase(1), 300),
      window.setTimeout(() => setPhase(2), 1200),
      window.setTimeout(() => setPhase(3), 2000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [reduce]);

  function onMove(event: MouseEvent<HTMLDivElement>) {
    if (reduce || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    mx.set((event.clientX - rect.left) / rect.width - 0.5);
    my.set((event.clientY - rect.top) / rect.height - 0.5);
  }

  function onLeave() {
    mx.set(0);
    my.set(0);
  }

  return (
    <div
      ref={stageRef}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="relative aspect-[5/4] w-full max-w-[600px] [perspective:1400px] md:max-w-none"
      aria-hidden
    >
      <motion.div
        className="relative h-full w-full"
        style={
          reduce
            ? undefined
            : {
                rotateX,
                rotateY,
                z: liftZ,
                transformStyle: "preserve-3d",
              }
        }
      >
        {/* Outer chassis */}
        <div className="absolute inset-0 rounded-[2rem] bg-[linear-gradient(155deg,#f8fcf9_0%,#eef8f0_38%,#ffffff_100%)] shadow-[0_40px_100px_rgb(2_88_51/0.18),0_0_0_1px_rgb(2_88_51/0.08)]" />

        {/* Ambient orbs */}
        <motion.div
          className="absolute -left-8 top-6 h-44 w-44 rounded-full bg-[radial-gradient(circle,#70b94b55,transparent_68%)] blur-3xl"
          animate={reduce ? undefined : { x: [0, 18, 0], y: [0, -12, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -right-6 bottom-4 h-52 w-52 rounded-full bg-[radial-gradient(circle,#009e4640,transparent_70%)] blur-3xl"
          animate={reduce ? undefined : { x: [0, -14, 0], y: [0, 10, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
        />

        {/* Main glass panel */}
        <div
          className="absolute inset-[10px] overflow-hidden rounded-[1.65rem] border border-white/60 bg-white/40 shadow-[inset_0_1px_0_rgb(255_255_255/0.8)] backdrop-blur-xl"
          style={{ transform: "translateZ(24px)" }}
        >
          {/* Map base */}
          <div className="absolute inset-0">
            <Image
              src="/images/landing/cc-map-hero.jpg"
              alt=""
              fill
              className="object-cover saturate-[1.08] contrast-[1.04]"
              sizes="(max-width: 768px) 100vw, 560px"
              priority
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(255_255_255/0.08)_0%,rgb(2_88_51/0.12)_55%,rgb(2_88_51/0.28)_100%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgb(112_185_75/0.22),transparent_55%)]" />
          </div>

          {/* Route SVG overlay */}
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="heroRoute" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#025833" />
                <stop offset="45%" stopColor="#009e46" />
                <stop offset="100%" stopColor="#70b94b" />
              </linearGradient>
              <filter id="routeGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="1.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <motion.path
              d={ROUTE_PATH}
              fill="none"
              stroke="url(#heroRoute)"
              strokeWidth="3.5"
              strokeLinecap="round"
              filter="url(#routeGlow)"
              initial={false}
              animate={{
                pathLength: phase >= 1 ? 1 : 0,
                opacity: phase >= 1 ? 0.95 : 0,
              }}
              transition={{ duration: 1.4, ease }}
            />
            <motion.path
              d={ROUTE_PATH}
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeOpacity="0.55"
              initial={false}
              animate={{
                pathLength: phase >= 1 ? 1 : 0,
                opacity: phase >= 1 ? 0.7 : 0,
              }}
              transition={{ duration: 1.4, ease, delay: 0.05 }}
            />
          </svg>

          {/* Stops */}
          {STOPS.map((stop, index) => (
            <motion.div
              key={stop.label}
              className="absolute z-10"
              style={{
                left: `${stop.x}%`,
                top: `${stop.y}%`,
                transform: "translate(-50%, -50%) translateZ(36px)",
              }}
              initial={false}
              animate={{
                scale: phase >= 2 ? 1 : 0,
                opacity: phase >= 2 ? 1 : 0,
              }}
              transition={{ duration: 0.5, delay: stop.delay - 0.55, ease }}
            >
              <motion.div
                animate={reduce ? undefined : { y: [0, -5, 0] }}
                transition={{
                  duration: 3.6,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: index * 0.4,
                }}
                className="flex flex-col items-center gap-1.5"
              >
                <div className="relative">
                  <span className="absolute -inset-2 rounded-full bg-[#70b94b]/25 blur-md" />
                  <div className="relative flex size-10 items-center justify-center rounded-full border-2 border-white bg-[linear-gradient(145deg,#009e46,#025833)] shadow-[0_10px_24px_rgb(2_88_51/0.35)]">
                    <span className="size-2.5 rounded-full bg-white shadow-[0_0_8px_rgb(255_255_255/0.9)]" />
                  </div>
                </div>
                <span className="rounded-full border border-white/70 bg-white/92 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#025833] shadow-[0_4px_12px_rgb(2_88_51/0.12)] backdrop-blur-sm">
                  {stop.label}
                </span>

                {stop.riders > 0
                  ? Array.from({ length: stop.riders }).map((_, riderIndex) => (
                      <motion.div
                        key={`rider-${riderIndex}`}
                        className="absolute -top-7 flex size-7 items-center justify-center rounded-full border-2 border-white bg-[#009e46] text-[9px] font-bold text-white shadow-lg"
                        style={{ left: -10 + riderIndex * 18 }}
                        initial={false}
                        animate={{
                          opacity: phase >= 3 ? 1 : 0,
                          y: phase >= 3 ? -22 : 0,
                          scale: phase >= 3 ? 1 : 0.6,
                        }}
                        transition={{
                          duration: 0.45,
                          delay: 0.15 + riderIndex * 0.1 + index * 0.08,
                          ease,
                        }}
                      >
                        C
                      </motion.div>
                    ))
                  : null}
              </motion.div>
            </motion.div>
          ))}

          {/* Car following route */}
          <motion.div
            className="absolute z-20 size-12"
            initial={false}
            animate={
              phase >= 3 && !reduce
                ? {
                    offsetDistance: ["0%", "100%", "0%"],
                    opacity: 1,
                  }
                : { opacity: phase >= 2 ? 1 : 0 }
            }
            transition={
              reduce
                ? { duration: 0.4 }
                : {
                    offsetDistance: {
                      duration: 8,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: 0.3,
                    },
                    opacity: { duration: 0.5 },
                  }
            }
            style={{
              offsetPath: `path('${ROUTE_PATH}')`,
              offsetRotate: "auto",
              offsetAnchor: "center",
            }}
          >
            <div className="relative flex size-12 items-center justify-center rounded-2xl border border-white/80 bg-[linear-gradient(160deg,#ffffff,#f0faf3)] shadow-[0_16px_32px_rgb(2_88_51/0.28)]">
              <div className="absolute -inset-1 rounded-2xl bg-[#70b94b]/20 blur-md" />
              <svg viewBox="0 0 24 24" className="relative size-6 text-[#025833]" fill="currentColor">
                <path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11v6a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H8v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-6zm2.2-4l-1.2 3.5h11.6L16.2 7H7.2zM7 17.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />
              </svg>
            </div>
          </motion.div>

          {/* HUD chips */}
          <motion.div
            className="absolute left-4 top-4 rounded-xl border border-white/70 bg-white/85 px-3 py-2 shadow-[0_8px_24px_rgb(2_88_51/0.12)] backdrop-blur-md"
            initial={false}
            animate={{ opacity: phase >= 2 ? 1 : 0, y: phase >= 2 ? 0 : 8 }}
            transition={{ duration: 0.45, ease }}
          >
            <p className="text-[8px] font-semibold uppercase tracking-[0.18em] text-[#009e46]">
              Live route
            </p>
            <p className="text-[11px] font-semibold text-[#025833]">Mon · Wed · Fri</p>
          </motion.div>

          <motion.div
            className="absolute bottom-4 right-4 rounded-xl border border-white/70 bg-white/85 px-3 py-2 shadow-[0_8px_24px_rgb(2_88_51/0.12)] backdrop-blur-md"
            initial={false}
            animate={{ opacity: phase >= 3 ? 1 : 0, y: phase >= 3 ? 0 : 8 }}
            transition={{ duration: 0.45, delay: 0.1, ease }}
          >
            <p className="text-[8px] font-semibold uppercase tracking-[0.18em] text-[#009e46]">
              Circlers matched
            </p>
            <p className="text-[11px] font-semibold text-[#025833]">3 along route</p>
          </motion.div>

          {/* Light sweep */}
          {!reduce ? (
            <motion.div
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(105deg,transparent_40%,rgb(255_255_255/0.28)_50%,transparent_60%)]"
              animate={{ x: ["-120%", "120%"] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", repeatDelay: 2 }}
            />
          ) : null}
        </div>

        {/* Floor shadow */}
        <motion.div
          className="absolute -bottom-4 left-1/2 h-10 w-[78%] -translate-x-1/2 rounded-[100%] bg-[rgb(2_88_51/0.16)] blur-2xl"
          animate={reduce ? undefined : { scaleX: [1, 1.06, 1], opacity: [0.45, 0.65, 0.45] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          style={{ transform: "translateZ(-20px)" }}
        />
      </motion.div>
    </div>
  );
}
