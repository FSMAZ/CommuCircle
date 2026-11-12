import type { Metadata } from "next";

import { MapsLabClient } from "./maps-lab-client";

export const metadata: Metadata = {
  title: "Maps Lab",
  description: "CommuCircle premium self-hosted mapping lab",
  robots: { index: false, follow: false },
};

export default function MapsLabPage() {
  return <MapsLabClient />;
}
