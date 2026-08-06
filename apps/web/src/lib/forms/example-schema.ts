import { z } from "zod";

/**
 * Example schema proving React Hook Form + Zod wiring.
 * Not used for product features yet.
 */
export const foundationExampleSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Use at least 2 characters")
    .max(40, "Keep this under 40 characters"),
});

export type FoundationExampleValues = z.infer<typeof foundationExampleSchema>;
