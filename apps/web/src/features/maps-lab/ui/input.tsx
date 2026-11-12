"use client";

import { cn } from "./cn";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  glass?: boolean;
};

export function Input({ className, glass = true, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "w-full bg-transparent text-sm text-[var(--ml-text)] outline-none placeholder:text-[var(--ml-text-2)]",
        glass && "rounded-2xl",
        className,
      )}
      {...props}
    />
  );
}
