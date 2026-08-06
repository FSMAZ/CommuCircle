"use client";

import { ThemeProvider } from "@commucircle/ui";
import type { ReactNode } from "react";

import { QueryProvider } from "@/providers/query-provider";

type AppProvidersProps = {
  children: ReactNode;
};

/** Client-side provider tree for the product shell. */
export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ThemeProvider defaultTheme="light">
      <QueryProvider>{children}</QueryProvider>
    </ThemeProvider>
  );
}
