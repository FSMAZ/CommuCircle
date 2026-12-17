import type { Metadata } from "next";

import { SignUpPage } from "@/features/auth/sign-up-page";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Sign up free",
    description:
      "Create a free CommuCircle account. Add your route and times, and find people from your office, campus or area who travel your way.",
    path: "/sign-up",
  }),
  robots: { index: true, follow: true },
};

export default function Page() {
  return <SignUpPage />;
}
