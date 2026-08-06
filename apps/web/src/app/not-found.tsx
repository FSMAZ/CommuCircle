import { Button } from "@commucircle/ui";
import Link from "next/link";

import { SiteShell } from "@/components/marketing/site-shell";
import { routes } from "@/constants/routes";

export default function NotFound() {
  return (
    <SiteShell>
      <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-1 flex-col justify-center gap-[var(--space-6)] px-[var(--space-page-x)] py-[var(--space-20)] md:px-[var(--space-page-x-md)]">
        <p className="text-[length:var(--text-sm)] font-[number:var(--font-weight-medium)] text-[var(--color-brand)]">
          404
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-3xl)] font-[number:var(--font-weight-semibold)] text-[var(--color-fg)]">
          This road doesn’t go there.
        </h1>
        <p className="max-w-[28rem] text-[length:var(--text-lg)] leading-[var(--leading-lg)] text-[var(--color-fg-secondary)]">
          The page may have moved, or the link may be tired. Let’s get you back
          to a place that feels familiar.
        </p>
        <div className="flex flex-col gap-[var(--space-3)] sm:flex-row">
          <Button asChild size="lg">
            <Link href={routes.home}>Back home</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href={routes.contact}>Contact us</Link>
          </Button>
        </div>
      </div>
    </SiteShell>
  );
}
