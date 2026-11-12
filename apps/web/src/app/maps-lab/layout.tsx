import { Inter } from "next/font/google";

import { LaunchGate } from "@/features/launch/launch-gate";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-maps-lab",
});

export default function MapsLabLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LaunchGate>
      <div className={`${inter.variable} ${inter.className}`}>{children}</div>
    </LaunchGate>
  );
}
