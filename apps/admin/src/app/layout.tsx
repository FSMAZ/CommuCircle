import type { Metadata } from "next";
import { Monda } from "next/font/google";
import type { ReactNode } from "react";

const monda = Monda({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-monda",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CommuCircle Admin",
  description: "Review drivers, users, and community areas",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={monda.variable}>
      <body
        style={{
          margin: 0,
          fontFamily: "var(--font-monda), system-ui, sans-serif",
          background: "#f4f1ea",
          color: "#1a1a1a",
        }}
      >
        {children}
      </body>
    </html>
  );
}
