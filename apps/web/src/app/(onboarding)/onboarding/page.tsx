import type { Metadata } from "next";

import { ProductOnboardingPage } from "@/features/onboarding/product-onboarding-page";

export const metadata: Metadata = {
  title: "Set up your circle",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ProductOnboardingPage />;
}
