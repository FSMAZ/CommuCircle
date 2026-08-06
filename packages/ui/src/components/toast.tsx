"use client";

import * as ToastPrimitive from "@radix-ui/react-toast";
import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import * as React from "react";

import { cn } from "../lib/utils";
import { Button } from "./button";

export const ToastProvider = ToastPrimitive.Provider;
export const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Viewport
    ref={ref}
    className={cn(
      "fixed bottom-[calc(var(--bottom-nav-height)+var(--space-4))] right-0 z-[var(--z-toast)] flex max-h-screen w-full max-w-[var(--container-xs)] flex-col gap-[var(--space-2)] p-[var(--space-4)] sm:bottom-[var(--space-4)]",
      className,
    )}
    {...props}
  />
));
ToastViewport.displayName = ToastPrimitive.Viewport.displayName;

const toastVariants = cva(
  "pointer-events-auto relative flex w-full items-start gap-[var(--space-3)] overflow-hidden rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] p-[var(--space-4)] shadow-[var(--elev-2)] transition-[var(--transition-transform)] data-[swipe=cancel]:translate-x-0 data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)] data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)]",
  {
    variants: {
      variant: {
        default: "border-[var(--color-border)] text-[var(--color-fg)]",
        success:
          "border-[var(--color-success-border)] text-[var(--color-success)]",
        danger:
          "border-[var(--color-danger-border)] text-[var(--color-danger)]",
        warning:
          "border-[var(--color-warning-border)] text-[var(--color-warning)]",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export const Toast = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Root> &
    VariantProps<typeof toastVariants>
>(({ className, variant, ...props }, ref) => (
  <ToastPrimitive.Root
    ref={ref}
    className={cn(toastVariants({ variant }), className)}
    {...props}
  />
));
Toast.displayName = ToastPrimitive.Root.displayName;

export const ToastTitle = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Title
    ref={ref}
    className={cn(
      "text-[length:var(--text-sm)] font-[number:var(--font-weight-semibold)]",
      className,
    )}
    {...props}
  />
));
ToastTitle.displayName = ToastPrimitive.Title.displayName;

export const ToastDescription = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Description
    ref={ref}
    className={cn(
      "text-[length:var(--text-sm)] text-[var(--color-fg-secondary)]",
      className,
    )}
    {...props}
  />
));
ToastDescription.displayName = ToastPrimitive.Description.displayName;

export const ToastClose = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Close>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Close>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Close ref={ref} asChild {...props}>
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("absolute right-[var(--space-1)] top-[var(--space-1)]", className)}
      aria-label="Dismiss"
    >
      <X aria-hidden />
    </Button>
  </ToastPrimitive.Close>
));
ToastClose.displayName = ToastPrimitive.Close.displayName;

export const ToastAction = ToastPrimitive.Action;
