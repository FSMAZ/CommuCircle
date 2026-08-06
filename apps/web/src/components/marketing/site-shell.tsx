import type { ReactNode } from "react";

import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

type SiteShellProps = {
  children: ReactNode;
  hideFooter?: boolean;
};

export function SiteShell({ children, hideFooter = false }: SiteShellProps) {
  return (
    <>
      <SiteHeader />
      <main id="main-content">{children}</main>
      {hideFooter ? null : <SiteFooter />}
    </>
  );
}
