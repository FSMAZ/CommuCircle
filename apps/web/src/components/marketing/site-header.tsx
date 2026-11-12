"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { BrandLogo } from "@/components/brand-logo";
import { homeNav, routes } from "@/constants/routes";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();

  return (
    <>
      <motion.header
        className="fixed inset-x-0 top-0 z-[var(--z-sticky)] border-b border-[color-mix(in_srgb,var(--color-border)_70%,transparent)] bg-[color-mix(in_srgb,var(--color-bg)_94%,white)] backdrop-blur-sm"
        initial={reduce ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="relative mx-auto flex h-[5.5rem] w-full max-w-[var(--container-lg)] items-center justify-between gap-4 px-[var(--space-page-x)] md:px-[var(--space-page-x-md)]">
          <BrandLogo size={64} className="hidden shrink-0 lg:inline-flex" />

          <div className="size-9 shrink-0 lg:hidden" aria-hidden />

          <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center lg:hidden">
            <BrandLogo size={52} className="pointer-events-auto shrink-0" />
          </div>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 lg:flex"
          >
            {homeNav.map((item) => {
              const isAnchor = item.href.startsWith("/#");
              const active = !isAnchor && pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-[var(--radius-md)] px-3.5 py-2 text-[length:var(--text-sm)] font-[number:var(--font-weight-medium)] transition-[var(--transition-colors)]",
                    active
                      ? "text-[var(--color-brand)]"
                      : "text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="ghost"
              size="sm"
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
              className="size-9 rounded-[var(--radius-md)] lg:hidden"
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
          className="fixed inset-x-4 top-[6rem] z-[var(--z-dropdown)] flex flex-col gap-1 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4 shadow-[var(--elev-2)] lg:hidden"
        >
          {homeNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-[var(--touch-min)] items-center rounded-[var(--radius-md)] px-4 text-[length:var(--text-md)] font-[number:var(--font-weight-medium)] transition-[var(--transition-colors)] hover:bg-[var(--color-bg-muted)]"
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href={routes.signIn}
            className="mt-2 flex min-h-[var(--touch-min)] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 text-[length:var(--text-md)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]"
            onClick={() => setOpen(false)}
          >
            Sign in
          </Link>
          <Link
            href={routes.signUp}
            className="flex min-h-[var(--touch-min)] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-brand)] px-4 text-[length:var(--text-md)] font-[number:var(--font-weight-semibold)] text-[var(--color-on-brand)]"
            onClick={() => setOpen(false)}
          >
            Sign up
          </Link>
        </nav>
      ) : null}
    </>
  );
}
