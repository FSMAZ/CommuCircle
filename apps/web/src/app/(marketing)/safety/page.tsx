import { SafetyPage } from "@/features/marketing/safety-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Safety",
  description:
    "CommuCircle safety — verified circles, clear identities, respectful matching, and product design built for calmer shared commutes in Pakistan.",
  path: "/safety",
});

export default function Page() {
  return <SafetyPage />;
}
