"use client";

import { Button } from "@/components/ui/button";

type ShellErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ShellError({ reset }: ShellErrorProps) {
  return (
    <div className="flex flex-1 flex-col justify-center gap-4">
      <div className="space-y-2">
        <h1 className="font-display text-ink text-2xl font-semibold">
          Something went wrong
        </h1>
        <p className="text-ink-secondary text-base">
          Please try again. If it keeps happening, come back in a moment.
        </p>
      </div>
      <Button type="button" onClick={reset} className="w-full md:w-auto">
        Try again
      </Button>
    </div>
  );
}
