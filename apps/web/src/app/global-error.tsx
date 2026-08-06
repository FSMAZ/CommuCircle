"use client";

import { DM_Sans } from "next/font/google";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalError({ reset }: GlobalErrorProps) {
  return (
    <html lang="en">
      <body
        className={`${dmSans.className} flex min-h-full flex-col items-start justify-center bg-[#faf7f2] px-4 text-[#1c1917]`}
      >
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-2 max-w-md text-base text-[#57534e]">
          CommuCircle hit an unexpected error. Please try again.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex h-12 items-center rounded-xl bg-[#0f5c4c] px-5 text-sm font-medium text-white"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
