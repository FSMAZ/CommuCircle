import type { Metadata } from "next";

import { CareersApplyPage } from "@/features/careers/apply-page";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return {
    ...pageMetadata({
      title: "Apply",
      description: "Submit your application for a CommuCircle careers opening.",
      path: `/careers/${slug}/apply`,
    }),
    robots: { index: false, follow: false },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <CareersApplyPage slug={slug} />;
}
