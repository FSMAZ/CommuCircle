"use client";

import * as AvatarPrimitive from "@radix-ui/react-avatar";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "../lib/utils";

const avatarSizes = cva(
  "relative flex shrink-0 overflow-hidden rounded-[var(--radius-full)] bg-[var(--color-brand-subtle)] text-[var(--color-brand)]",
  {
    variants: {
      size: {
        sm: "size-6 text-[length:var(--text-xs)]",
        md: "size-8 text-[length:var(--text-sm)]",
        lg: "size-10 text-[length:var(--text-sm)]",
        xl: "size-14 text-[length:var(--text-md)]",
        "2xl": "size-[var(--avatar-size-2xl)] text-[length:var(--text-lg)]",
      },
    },
    defaultVariants: { size: "md" },
  },
);

export type AvatarSize = VariantProps<typeof avatarSizes>["size"];

export const AvatarRoot = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root> &
    VariantProps<typeof avatarSizes>
>(({ className, size, ...props }, ref) => (
  <AvatarPrimitive.Root
    ref={ref}
    className={cn(avatarSizes({ size }), className)}
    {...props}
  />
));
AvatarRoot.displayName = AvatarPrimitive.Root.displayName;

export const AvatarImage = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Image>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Image
    ref={ref}
    className={cn("aspect-square size-full object-cover", className)}
    {...props}
  />
));
AvatarImage.displayName = AvatarPrimitive.Image.displayName;

export const AvatarFallback = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Fallback>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Fallback
    ref={ref}
    className={cn(
      "flex size-full items-center justify-center font-[number:var(--font-weight-medium)]",
      className,
    )}
    {...props}
  />
));
AvatarFallback.displayName = AvatarPrimitive.Fallback.displayName;

export type AvatarProps = Omit<
  React.ComponentPropsWithoutRef<typeof AvatarRoot>,
  "children"
> & {
  src?: string;
  alt?: string;
  fallback?: React.ReactNode;
};

/** Composed avatar for product surfaces. */
export function Avatar({
  src,
  alt = "",
  fallback,
  size,
  className,
  ...props
}: AvatarProps) {
  return (
    <AvatarRoot size={size} className={className} {...props}>
      {src ? <AvatarImage src={src} alt={alt} /> : null}
      <AvatarFallback>{fallback}</AvatarFallback>
    </AvatarRoot>
  );
}
