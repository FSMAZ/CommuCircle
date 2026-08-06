import { SafetyPage } from "@/features/marketing/safety-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Safety",
  description:
    "How CommuCircle designs for emotional and practical safety, verified circles, clear identities, and calm product craft.",
  path: "/safety",
});

export default function Page() {
  return <SafetyPage />;
}
