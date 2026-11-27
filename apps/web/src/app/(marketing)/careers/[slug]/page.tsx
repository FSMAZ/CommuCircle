import type { Metadata } from "next";

import { JobDetailPage } from "@/features/careers/job-detail-page";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const title =
    slug === "junior-social-media-content-creator"
      ? "Junior Social Media Content Creator"
      : "Open role";
  return pageMetadata({
    title,
    description:
      "View this CommuCircle careers opening. Browse the role details publicly and apply after signing in.",
    path: `/careers/${slug}`,
  });
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <JobDetailPage slug={slug} />;
}
