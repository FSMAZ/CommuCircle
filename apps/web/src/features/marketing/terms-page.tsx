"use client";

import { PageHero } from "@/components/marketing/page-hero";
import { Prose } from "@/components/marketing/prose";
import { Reveal } from "@/components/marketing/reveal";
import { Section } from "@/components/marketing/section";
import { SiteShell } from "@/components/marketing/site-shell";

export function TermsPage() {
  return (
    <SiteShell>
      <PageHero
        compact
        title="Terms of Service"
        description="The ground rules for using CommuCircle’s public website and early conversations with our team."
        imageSrc="/images/landing/cc-dawn-journey.jpg"
        imageAlt="Open road representing clear terms for the journey ahead"
      />

      <Section className="bg-[var(--color-bg)]" narrow>
        <Reveal>
          <p className="mb-[var(--space-6)] text-[length:var(--text-sm)] text-[var(--color-fg-muted)]">
            Last updated: August 3, 2026
          </p>
          <Prose>
            <p>
              These Terms govern your use of the CommuCircle marketing website
              and related contact channels. Product membership terms for rides
              will be provided separately when authentication and circles open.
            </p>
            <h2>Using this website</h2>
            <p>
              You may browse our pages for lawful, personal, or organizational
              evaluation purposes. Do not attempt to disrupt the service, scrape
              content in abusive ways, or misrepresent your identity when
              contacting us.
            </p>
            <h2>No current ride service on this site</h2>
            <p>
              This website describes CommuCircle’s vision and partnership paths.
              It does not itself provide ride matching, payments, or membership
              authentication. Those features will arrive under their own terms.
            </p>
            <h2>Conversations and proposals</h2>
            <p>
              Messages you send us may be used to evaluate partnerships and
              improve our offering. Informal discussions do not create a binding
              commercial contract unless both parties sign a separate agreement.
            </p>
            <h2>Intellectual property</h2>
            <p>
              CommuCircle name, brand marks, and site content are owned by us or
              our licensors. You may not copy or reuse them for commercial
              purposes without permission.
            </p>
            <h2>Disclaimer</h2>
            <p>
              The site is provided “as is.” We work hard for accuracy and
              calm reliability, but we do not warrant uninterrupted access or
              that every preview description will match a future product detail.
            </p>
            <h2>Limitation of liability</h2>
            <p>
              To the fullest extent permitted by law, CommuCircle is not liable
              for indirect or consequential damages arising from your use of this
              marketing website.
            </p>
            <h2>Governing law</h2>
            <p>
              These Terms are governed by the laws applicable in the jurisdiction
              where CommuCircle is organized, without regard to conflict-of-law
              rules, unless mandatory local law says otherwise.
            </p>
            <h2>Contact</h2>
            <p>
              Questions about these Terms:{" "}
              <a href="mailto:hello@commucircle.com">hello@commucircle.com</a>
            </p>
          </Prose>
        </Reveal>
      </Section>
    </SiteShell>
  );
}
