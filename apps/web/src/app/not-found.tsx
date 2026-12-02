import { Button } from "@commucircle/ui";
import Link from "next/link";

import { SiteShell } from "@/components/marketing/site-shell";
import { routes } from "@/constants/routes";

export default function NotFound() {
  return (
    <SiteShell>
      <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-1 flex-col justify-center gap-6 px-[var(--space-page-x)] py-16 sm:py-20 md:px-[var(--space-page-x-md)]">
        <p className="text-sm font-semibold tracking-[0.14em] text-[var(--color-brand)] uppercase">
          Error 404
        </p>
        <h1 className="max-w-[18ch] font-[family-name:var(--font-display)] text-[clamp(1.85rem,5vw,2.75rem)] font-semibold leading-tight text-[var(--color-fg)]">
          This road doesn’t go there.
        </h1>
        <p className="max-w-[34rem] text-base leading-relaxed text-[var(--color-fg-secondary)] sm:text-lg">
          The page may have moved, the link may be outdated, or the address may
          have a typo. Head home, or tell us what you were looking for.
        </p>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
          <Button asChild size="lg" className="min-h-12 w-full sm:w-auto">
            <Link href={routes.home}>Back home</Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="min-h-12 w-full sm:w-auto"
          >
            <Link href={routes.contact}>Contact us</Link>
          </Button>
          <Link
            href={routes.faq}
            className="min-h-12 px-1 text-center text-sm font-semibold text-[var(--color-brand)] underline-offset-4 hover:underline sm:text-left"
          >
            Browse FAQ
          </Link>
        </div>
      </div>
    </SiteShell>
  );
}
