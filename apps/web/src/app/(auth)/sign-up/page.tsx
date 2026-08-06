import type { Metadata } from "next";

import { SignUpPage } from "@/features/auth/sign-up-page";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Sign up",
    description:
      "Create a CommuCircle account and join a trusted circle for your daily commute.",
    path: "/sign-up",
  }),
  robots: { index: false, follow: false },
};

export default function Page() {
  return <SignUpPage />;
}
