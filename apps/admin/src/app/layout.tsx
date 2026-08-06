import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "CommuCircle Admin",
  description: "Review drivers, users, and community areas",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif",
          background: "#f4f1ea",
          color: "#1a1a1a",
        }}
      >
        {children}
      </body>
    </html>
  );
}
