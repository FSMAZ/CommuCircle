import type { Metadata } from "next";

import { SignInPage } from "@/features/auth/sign-in-page";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Sign in",
    description:
      "Sign in to CommuCircle, your trusted circle for sharing the daily commute.",
    path: "/sign-in",
  }),
  robots: { index: false, follow: false },
};

export default function Page() {
  return <SignInPage />;
}
