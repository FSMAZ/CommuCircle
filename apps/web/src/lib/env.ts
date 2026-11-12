import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_ENV: z
    .enum(["local", "staging", "production"])
    .default("local"),
  /** Empty = same-origin (Next rewrite → API). Absolute URL also allowed. */
  NEXT_PUBLIC_API_BASE_URL: z
    .string()
    .default("")
    .refine(
      (v) => v === "" || z.string().url().safeParse(v).success,
      "Must be empty (same-origin) or a valid URL",
    ),
  NEXT_PUBLIC_GOOGLE_CLIENT_ID: z.string().optional().default(""),
  /** Browser Maps key only. Restrict it by HTTP referrer in Google Cloud. Never put a server secret in NEXT_PUBLIC_. */
  NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: z.string().optional().default(""),
  /** maplibre (default) or google — product path uses MapLibre. */
  NEXT_PUBLIC_MAP_PROVIDER: z.string().optional().default("maplibre"),
  /** Optional MapLibre style URL override. Empty = OpenFreeMap Liberty. */
  NEXT_PUBLIC_MAP_STYLE_URL: z.string().optional().default(""),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

/**
 * Typed public environment. Safe for client bundles.
 * Secrets must never be exposed via NEXT_PUBLIC_*.
 */
export function getPublicEnv(): PublicEnv {
  return publicEnvSchema.parse({
    NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
    NEXT_PUBLIC_GOOGLE_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "",
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY:
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "",
    NEXT_PUBLIC_MAP_PROVIDER: process.env.NEXT_PUBLIC_MAP_PROVIDER ?? "maplibre",
    NEXT_PUBLIC_MAP_STYLE_URL: process.env.NEXT_PUBLIC_MAP_STYLE_URL ?? "",
  });
}
