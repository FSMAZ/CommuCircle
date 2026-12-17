"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";

import { BrandLogo } from "@/components/brand-logo";
import { APP_NAME, APP_TAGLINE } from "@/constants/app";
import { siteConfig } from "@/config/site";
import { footerColumns, routes } from "@/constants/routes";

function SocialIconLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="flex size-10 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-fg-secondary)] transition-[var(--transition-colors)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)]"
    >
      {children}
    </a>
  );
}

export function SiteFooter() {
  const year = new Date().getFullYear();
  const reduce = useReducedMotion();

  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-bg)]">
      <div className="short:py-9 mx-auto w-full max-w-[var(--container-lg)] px-[var(--space-page-x)] py-14 md:px-[var(--space-page-x-md)] md:py-16">
        <motion.div
          className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_repeat(4,1fr)] lg:gap-8"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="md:col-span-2 lg:col-span-1">
            <BrandLogo size={56} />
            <p className="mt-4 max-w-[16rem] font-[family-name:var(--font-display)] text-xl leading-snug font-bold tracking-tight text-[var(--cc-color-1)]">
              {APP_TAGLINE} Travel better.
            </p>
            <p className="mt-2 text-sm text-[var(--color-fg-muted)]">
              Built in Pakistan, for Pakistani roads.
            </p>
            <div
              className="mt-5 flex items-center gap-2"
              aria-label="Social media"
            >
              <SocialIconLink
                href={siteConfig.social.linkedin}
                label="LinkedIn"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-[18px]"
                  fill="currentColor"
                  aria-hidden
                >
                  <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.73V1.73C24 .77 23.21 0 22.23 0z" />
                </svg>
              </SocialIconLink>
              <SocialIconLink
                href={siteConfig.social.instagram}
                label="Instagram"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-[18px]"
                  fill="currentColor"
                  aria-hidden
                >
                  <path d="M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92-.06-1.27-.07-1.64-.07-4.85s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16zm0-2.16C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98 1.28.06 1.69.07 4.95.07s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95C23.73 2.7 21.31.27 16.95.07 15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.41-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88z" />
                </svg>
              </SocialIconLink>
              <SocialIconLink href={siteConfig.social.x} label="X (Twitter)">
                <svg
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="currentColor"
                  aria-hidden
                >
                  <path d="M18.9 1.15h3.37l-7.37 8.43L24 22.85h-7.42l-5.81-7.6-6.65 7.6H.73l7.88-9.01L0 1.15h7.61l5.25 6.94 6.04-6.94zm-1.18 19.5h1.87L6.42 3.07H4.41l13.31 17.58z" />
                </svg>
              </SocialIconLink>
            </div>
          </div>

          {footerColumns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="text-[12px] font-semibold tracking-[0.14em] text-[var(--color-fg-muted)] uppercase">
                {col.title}
              </p>
              <ul className="mt-3 space-y-0.5">
                {col.links.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="inline-flex min-h-9 items-center text-[14px] text-[var(--color-fg-secondary)] transition-colors hover:text-[var(--cc-color-3)] lg:min-h-8"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </motion.div>

        <div className="short:mt-7 short:pt-4 mt-10 flex flex-col gap-2 border-t border-[var(--color-border)] pt-6 text-sm text-[var(--color-fg-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {APP_NAME}. All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            <Link
              href={routes.signIn}
              className="hover:text-[var(--cc-color-3)]"
            >
              Log in
            </Link>
            <Link
              href={routes.signUp}
              className="hover:text-[var(--cc-color-3)]"
            >
              Sign up
            </Link>
            <a
              href="mailto:hello@commucircle.com"
              className="hover:text-[var(--cc-color-3)]"
            >
              hello@commucircle.com
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
