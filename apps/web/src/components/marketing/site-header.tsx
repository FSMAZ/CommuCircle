"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  ChevronDown,
  CircleHelp,
  Footprints,
  IdCard,
  Mail,
  Menu,
  Route,
  ShieldCheck,
  X,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { BrandLogo } from "@/components/brand-logo";
import { homeNav, moreNav, routes, sitePages } from "@/constants/routes";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

const icons: Record<string, LucideIcon> = {
  [sitePages.howItWorks.label]: Route,
  [sitePages.walkingPartner.label]: Footprints,
  [sitePages.hireDriver.label]: IdCard,
  [sitePages.safety.label]: ShieldCheck,
  [sitePages.faq.label]: CircleHelp,
  [sitePages.careers.label]: Briefcase,
  [sitePages.contact.label]: Mail,
};

function isActive(pathname: string, href: string) {
  return !href.includes("#") && pathname === href;
}

/* ---------------- desktop "More" panel ---------------- */

function MorePanel({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  /** When hover opened the panel; a click right after must not close it again. */
  const hoverOpenedAt = useRef(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !ref.current?.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const show = () => {
    window.clearTimeout(closeTimer.current);
    if (!open) hoverOpenedAt.current = performance.now();
    setOpen(true);
  };
  // Small delay so moving the pointer from the button into the panel doesn't close it.
  const hide = () => {
    closeTimer.current = window.setTimeout(() => setOpen(false), 140);
  };

  return (
    <div ref={ref} onMouseEnter={show} onMouseLeave={hide}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() =>
          setOpen((v) =>
            v && performance.now() - hoverOpenedAt.current < 500 ? true : !v,
          )
        }
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[14px] font-medium transition-colors",
          open
            ? "text-[var(--color-fg)]"
            : "text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]",
        )}
      >
        More
        <ChevronDown
          className={cn(
            "size-3.5 transition-transform duration-300",
            open && "rotate-180",
          )}
        />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease }}
            className="absolute inset-x-0 top-full flex justify-center px-[var(--space-page-x-md)] pt-2"
          >
            <div className="grid w-full max-w-[56rem] grid-cols-[1fr_1fr_17rem] gap-2 rounded-[1.75rem] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-2.5 shadow-[0_40px_80px_-40px_rgba(28,25,23,0.45),0_2px_6px_-2px_rgba(28,25,23,0.06)]">
              {moreNav.map((group) => (
                <div key={group.title} className="p-3">
                  <p className="px-3 pb-2 text-[12px] font-medium text-[var(--color-fg-muted)]">
                    {group.title}
                  </p>
                  <ul>
                    {group.links.map((item) => {
                      const Icon = icons[item.label] ?? ArrowRight;
                      const active = isActive(pathname, item.href);
                      return (
                        <li key={item.label}>
                          <Link
                            href={item.href}
                            onClick={() => setOpen(false)}
                            className="group/link flex items-start gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-[var(--color-bg-muted)]"
                          >
                            <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-[color-mix(in_srgb,var(--cc-color-2)_16%,white)] text-[var(--cc-color-1)] transition-colors group-hover/link:bg-[var(--cc-color-1)] group-hover/link:text-white">
                              <Icon className="size-[18px]" strokeWidth={1.8} />
                            </span>
                            <span>
                              <span
                                className={cn(
                                  "block text-[14.5px] font-semibold",
                                  active
                                    ? "text-[var(--cc-color-3)]"
                                    : "text-[var(--color-fg)]",
                                )}
                              >
                                {item.label}
                              </span>
                              <span className="mt-0.5 block text-[13px] leading-snug text-[var(--color-fg-muted)]">
                                {item.note}
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}

              <Link
                href={routes.signUp}
                onClick={() => setOpen(false)}
                className="group/feat relative flex min-h-[17rem] flex-col justify-end overflow-hidden rounded-[1.35rem] p-5 text-white"
              >
                <Image
                  src="/images/landing/cc-real-menu.jpg"
                  alt=""
                  fill
                  sizes="272px"
                  className="object-cover object-[60%_center] transition-transform duration-700 group-hover/feat:scale-105"
                />
                <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_25%,color-mix(in_srgb,var(--cc-color-1)_92%,transparent))]" />
                <span className="relative">
                  <span className="block text-[12px] text-white/75">
                    Leaving at 8:15 tomorrow?
                  </span>
                  <span className="mt-1 block font-[family-name:var(--font-display)] text-[19px] leading-tight font-bold">
                    Add your route and see who&apos;s on it.
                  </span>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--cc-color-2)]">
                    Start free
                    <ArrowUpRight className="size-3.5 transition-transform group-hover/feat:translate-x-0.5 group-hover/feat:-translate-y-0.5" />
                  </span>
                </span>
              </Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/* ---------------- mobile sheet ---------------- */

function MobileSheet({ onClose }: { onClose: () => void }) {
  const reduce = useReducedMotion();
  const item = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.4, delay: 0.05 + i * 0.04, ease },
        };

  return (
    <motion.div
      id="site-mobile-nav"
      data-native-scroll
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduce ? undefined : { opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-x-0 top-[calc(4rem+env(safe-area-inset-top))] bottom-0 z-[var(--z-dropdown)] flex flex-col overflow-y-auto bg-[var(--color-bg)] md:top-[calc(4.5rem+env(safe-area-inset-top))] lg:hidden"
    >
      <nav
        aria-label="Mobile"
        className="flex-1 px-[var(--space-page-x)] pt-4 pb-6 md:px-[var(--space-page-x-md)]"
      >
        <ul className="border-b border-[var(--color-border)] pb-4">
          {homeNav.map((link, i) => (
            <motion.li key={link.label} {...item(i)}>
              <Link
                href={link.href}
                onClick={onClose}
                className="group flex items-center justify-between py-3"
              >
                <span>
                  <span className="block font-[family-name:var(--font-display)] text-[28px] leading-tight font-bold tracking-[-0.02em] text-[var(--cc-color-1)]">
                    {link.label}
                  </span>
                  <span className="block text-[13.5px] text-[var(--color-fg-muted)]">
                    {link.note}
                  </span>
                </span>
                <ArrowRight className="size-5 text-[var(--cc-color-3)] transition-transform group-active:translate-x-1" />
              </Link>
            </motion.li>
          ))}
        </ul>

        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6">
          {moreNav.map((group, g) => (
            <motion.div key={group.title} {...item(homeNav.length + g)}>
              <p className="text-[12px] font-medium text-[var(--color-fg-muted)]">
                {group.title}
              </p>
              <ul className="mt-1.5">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      onClick={onClose}
                      className="flex min-h-11 items-center text-[15.5px] font-medium text-[var(--color-fg)]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </nav>

      <div className="sticky bottom-0 grid grid-cols-2 gap-2 border-t border-[var(--color-border)] bg-[var(--color-bg)] px-[var(--space-page-x)] py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:px-[var(--space-page-x-md)]">
        <Link
          href={routes.signIn}
          onClick={onClose}
          className="flex min-h-12 items-center justify-center rounded-full border border-[var(--color-border-strong)] text-[15px] font-semibold text-[var(--color-fg)]"
        >
          Log in
        </Link>
        <Link
          href={routes.signUp}
          onClick={onClose}
          className="flex min-h-12 items-center justify-center rounded-full bg-[var(--cc-color-3)] text-[15px] font-semibold text-white"
        >
          Sign up free
        </Link>
      </div>
    </motion.div>
  );
}

/* ---------------- header ---------------- */

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();

  // Lock page scroll behind the open mobile sheet.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <motion.header
        className="fixed inset-x-0 top-0 z-[var(--z-sticky)] border-b border-[color-mix(in_srgb,var(--color-border)_70%,transparent)] bg-[color-mix(in_srgb,var(--color-bg)_94%,white)] backdrop-blur-sm"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
        initial={reduce ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease }}
      >
        <div className="mx-auto flex h-16 w-full max-w-[var(--container-lg)] items-center justify-between gap-3 px-[var(--space-page-x)] md:h-[4.5rem] md:gap-4 md:px-[var(--space-page-x-md)]">
          <BrandLogo size={44} className="shrink-0" />

          <nav
            aria-label="Primary"
            className="hidden items-center gap-0.5 lg:flex"
          >
            {homeNav.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full px-3.5 py-2 text-[14px] font-medium transition-colors",
                    active
                      ? "text-[var(--cc-color-3)]"
                      : "text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <MorePanel pathname={pathname} />
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href={routes.signIn}
              className="hidden h-10 items-center rounded-full px-4 text-[14px] font-semibold text-[var(--color-fg)] transition-colors hover:bg-[var(--color-bg-muted)] md:inline-flex"
            >
              Log in
            </Link>
            <Link
              href={routes.signUp}
              className="hidden h-10 items-center rounded-full bg-[var(--cc-color-3)] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[var(--cc-color-1)] md:inline-flex"
            >
              Sign up
            </Link>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-full text-[var(--color-fg)] transition-colors hover:bg-[var(--color-bg-muted)] lg:hidden"
              aria-expanded={open}
              aria-controls="site-mobile-nav"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
              <span className="sr-only">
                {open ? "Close menu" : "Open menu"}
              </span>
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open ? <MobileSheet onClose={() => setOpen(false)} /> : null}
      </AnimatePresence>
    </>
  );
}
