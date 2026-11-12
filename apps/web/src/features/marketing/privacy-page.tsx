"use client";

import { PageHero } from "@/components/marketing/page-hero";
import { Prose } from "@/components/marketing/prose";
import { Reveal } from "@/components/marketing/reveal";
import { Section } from "@/components/marketing/section";
import { SiteShell } from "@/components/marketing/site-shell";

export function PrivacyPage() {
  return (
    <SiteShell>
      <PageHero
        compact
        title="Privacy Policy"
        description="How we think about your information, with the same calm care we bring to the commute."
        imageSrc="/images/landing/cc-morning-commute.jpg"
        imageAlt="Quiet street representing careful handling of personal space"
      />

      <Section className="bg-[var(--color-bg)]" narrow>
        <Reveal>
          <p className="mb-[var(--space-6)] text-[length:var(--text-sm)] text-[var(--color-fg-muted)]">
            Last updated: August 3, 2026
          </p>
          <Prose>
            <p>
              CommuCircle (“we”, “us”) builds a trusted daily commute platform.
              This policy explains what we collect, why we collect it, and the
              choices you have. Plain language is intentional.
            </p>
            <h2>What we collect</h2>
            <p>
              Depending on how you interact with us, we may collect contact
              details you provide (such as name, email, and organization),
              messages you send through our contact channels, and basic technical
              data needed to operate a secure website (such as browser type and
              approximate region derived from network requests).
            </p>
            <h2>Why we collect it</h2>
            <ul>
              <li>To respond to partnership and support inquiries</li>
              <li>To operate, secure, and improve our website</li>
              <li>To prepare future membership circles with care</li>
              <li>To meet legal obligations where they apply</li>
            </ul>
            <h2>How we share information</h2>
            <p>
              We do not sell your personal information. We may use trusted
              service providers who help us host email or infrastructure, under
              agreements that limit how they may use your data. We may disclose
              information if required by law or to protect people from serious
              harm.
            </p>
            <h2>Retention</h2>
            <p>
              We keep information only as long as needed for the purposes above,
              then delete or anonymize it when practical.
            </p>
            <h2>Your choices</h2>
            <p>
              You can request access, correction, or deletion of personal
              information you have provided by emailing{" "}
              <a href="mailto:privacy@commucircle.com">privacy@commucircle.com</a>
              . We will respond within a reasonable time.
            </p>
            <h2>Children</h2>
            <p>
              Our marketing site is not directed to children under 16. If you
              believe a child has provided personal information, contact us and
              we will take appropriate steps.
            </p>
            <h2>Updates</h2>
            <p>
              When this policy changes in a meaningful way, we will update the
              date above and, when appropriate, provide additional notice.
            </p>
            <h2>Contact</h2>
            <p>
              Questions about privacy:{" "}
              <a href="mailto:privacy@commucircle.com">privacy@commucircle.com</a>
            </p>
          </Prose>
        </Reveal>
      </Section>
    </SiteShell>
  );
}
