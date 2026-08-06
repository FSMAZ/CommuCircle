"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import * as React from "react";

import { cn } from "../lib/utils";
import { Button } from "./button";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

const sheetVariants = cva(
  "fixed z-[var(--z-modal)] flex flex-col gap-[var(--space-4)] bg-[var(--color-bg-elevated)] shadow-[var(--elev-2)] transition-[var(--transition-transform)]",
  {
    variants: {
      side: {
        bottom:
          "inset-x-0 bottom-0 max-h-[90vh] rounded-t-[var(--radius-lg)] border-t border-[var(--color-border)] p-[var(--space-4)] pb-[calc(var(--space-4)+env(safe-area-inset-bottom))]",
        right:
          "inset-y-0 right-0 h-full w-full max-w-[var(--container-sm)] border-l border-[var(--color-border)] p-[var(--space-4)]",
        left:
          "inset-y-0 left-0 h-full w-full max-w-[var(--container-sm)] border-r border-[var(--color-border)] p-[var(--space-4)]",
      },
    },
    defaultVariants: { side: "bottom" },
  },
);

export const SheetContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> &
    VariantProps<typeof sheetVariants>
>(({ side = "bottom", className, children, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-0 z-[var(--z-overlay)] bg-[var(--color-overlay)]" />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(sheetVariants({ side }), className)}
      {...props}
    >
      {side === "bottom" ? (
        <div
          className="mx-auto mb-[var(--space-2)] h-1 w-10 rounded-[var(--radius-full)] bg-[var(--color-border)]"
          aria-hidden
        />
      ) : null}
      {children}
      <DialogPrimitive.Close asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute right-[var(--space-2)] top-[var(--space-2)]"
          aria-label="Close"
        >
          <X aria-hidden />
        </Button>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
));
SheetContent.displayName = "SheetContent";

export const SheetTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "pr-[var(--space-8)] font-[family-name:var(--font-display)] text-[length:var(--text-xl)] font-[number:var(--font-weight-semibold)]",
      className,
    )}
    {...props}
  />
));
SheetTitle.displayName = DialogPrimitive.Title.displayName;

export const SheetDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn(
      "text-[length:var(--text-sm)] text-[var(--color-fg-secondary)]",
      className,
    )}
    {...props}
  />
));
SheetDescription.displayName = DialogPrimitive.Description.displayName;

/** Drawer uses the same sheet primitive (side=right default for desktop patterns). */
export const Drawer = Sheet;
export const DrawerTrigger = SheetTrigger;
export const DrawerContent = React.forwardRef<
  React.ElementRef<typeof SheetContent>,
  React.ComponentPropsWithoutRef<typeof SheetContent>
>((props, ref) => <SheetContent ref={ref} side="right" {...props} />);
DrawerContent.displayName = "DrawerContent";
export const DrawerTitle = SheetTitle;
export const DrawerDescription = SheetDescription;
