"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { APP_NAME } from "@/constants/app";
import { marketingNav, routes } from "@/constants/routes";
import { cn } from "@/lib/utils";

const primaryNav = [
  { href: routes.home, label: "Home" },
  ...marketingNav.filter((item) => item.href !== routes.contact),
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();

  return (
    <>
      <motion.header
        className="pointer-events-none fixed inset-x-0 top-[var(--space-4)] z-[var(--z-sticky)] mx-auto flex w-full max-w-[var(--container-lg)] px-[var(--space-4)]"
        initial={reduce ? false : { opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <div
          className={cn(
            "pointer-events-auto flex w-full items-center justify-between gap-[var(--space-3)]",
            "rounded-[var(--radius-full)] border border-[color-mix(in_srgb,var(--color-border)_55%,transparent)]",
            "bg-[color-mix(in_srgb,var(--color-bg-elevated)_72%,transparent)] px-[var(--space-3)] py-[var(--space-2)]",
            "shadow-[var(--elev-3)] backdrop-blur-md",
          )}
        >
          <Link
            href={routes.home}
            className="group flex items-center gap-[var(--space-2)] px-[var(--space-2)] transition-[var(--transition-premium)] hover:scale-[1.02]"
          >
            <span className="flex size-8 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-fg)] text-[var(--color-bg)] shadow-[var(--elev-1)] transition-[var(--transition-premium)] group-hover:shadow-[var(--elev-2)]">
              <svg
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden
              >
                <circle cx="7" cy="17" r="2.2" />
                <circle cx="17" cy="17" r="2.2" />
                <path d="M4 17h1.2l1.4-5.2A2 2 0 0 1 8.5 10H14l3 4h1.5" />
                <path d="M9 10V8.5A1.5 1.5 0 0 1 10.5 7H13" />
              </svg>
            </span>
            <span className="hidden font-[family-name:var(--font-display)] text-[length:var(--text-md)] font-[number:var(--font-weight-semibold)] tracking-tight text-[var(--color-fg)] sm:inline">
              {APP_NAME}
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-[var(--space-1)] lg:flex"
          >
            {primaryNav.map((item) => {
              const active =
                item.href === routes.home
                  ? pathname === routes.home
                  : pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-[var(--radius-full)] px-[var(--space-4)] py-[var(--space-2)] text-[length:var(--text-sm)] font-[number:var(--font-weight-medium)] transition-[var(--transition-premium)]",
                    active
                      ? "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)] shadow-[inset_0_1px_1px_rgb(255_255_255/0.12)]"
                      : "text-[var(--color-fg-muted)] hover:bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] hover:text-[var(--color-fg)]",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-[var(--space-2)]">
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="hidden rounded-[var(--radius-full)] sm:inline-flex"
            >
              <Link href={routes.signIn}>Sign in</Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="hidden rounded-[var(--radius-full)] sm:inline-flex"
            >
              <Link href={routes.signUp}>Sign up</Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 rounded-[var(--radius-full)] lg:hidden"
              aria-expanded={open}
              aria-controls="site-mobile-nav"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="size-4" /> : <Menu className="size-4" />}
              <span className="sr-only">Menu</span>
            </Button>
          </div>
        </div>
      </motion.header>

      {open ? (
        <nav
          id="site-mobile-nav"
          aria-label="Mobile"
          className="fixed inset-x-[var(--space-4)] top-[calc(var(--space-4)+3.5rem)] z-[var(--z-dropdown)] flex flex-col gap-[var(--space-1)] rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--color-border)_55%,transparent)] bg-[color-mix(in_srgb,var(--color-bg-elevated)_80%,transparent)] p-[var(--space-4)] shadow-[var(--elev-3)] backdrop-blur-2xl lg:hidden"
        >
          {primaryNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-[var(--touch-min)] items-center rounded-[var(--radius-md)] px-[var(--space-4)] text-[length:var(--text-md)] font-[number:var(--font-weight-medium)] transition-[var(--transition-colors)] hover:bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)]"
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href={routes.signIn}
            className="mt-[var(--space-2)] flex min-h-[var(--touch-min)] items-center rounded-[var(--radius-md)] px-[var(--space-4)] text-[length:var(--text-md)] font-[number:var(--font-weight-medium)] transition-[var(--transition-colors)] hover:bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)]"
            onClick={() => setOpen(false)}
          >
            Sign in
          </Link>
          <Link
            href={routes.signUp}
            className="flex min-h-[var(--touch-min)] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-brand)] px-[var(--space-4)] text-[length:var(--text-md)] font-[number:var(--font-weight-semibold)] text-[var(--color-on-brand)]"
            onClick={() => setOpen(false)}
          >
            Sign up
          </Link>
        </nav>
      ) : null}
    </>
  );
}
