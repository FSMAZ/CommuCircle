export const SHARED_ONBOARDING_STEPS = [
  "identity",
  "location",
  "preferences",
  "confirm",
] as const;

export type SharedOnboardingStep = (typeof SHARED_ONBOARDING_STEPS)[number];

export const STEP_META: Record<
  SharedOnboardingStep,
  { title: string; subtitle: string }
> = {
  identity: {
    title: "Let’s start with you",
    subtitle:
      "Your name, contact, CNIC, and work details. Same foundation for every member.",
  },
  location: {
    title: "Your daily journey",
    subtitle: "Set start, end, stops, and when you travel each week.",
  },
  preferences: {
    title: "Who you ride with",
    subtitle: "Your gender and who you prefer to share the journey with.",
  },
  confirm: {
    title: "You’re almost in",
    subtitle: "Review once, then join the circle.",
  },
};

/**
 * Onboarding step sequence.
 *
 * Pre-launch (before the public launch date) we keep the join deliberately
 * short — 3 steps, then straight to the welcome / countdown window. The final
 * "confirm" review step (and any richer post-launch additions) only appear once
 * the product is live, so early sign-ups get the quick original experience.
 */
export function buildStepSequence(preLaunch = false): SharedOnboardingStep[] {
  if (preLaunch) {
    return ["identity", "location", "preferences"];
  }
  return [...SHARED_ONBOARDING_STEPS];
}

export function normalizeOnboardingStep(
  step: string | null | undefined,
): SharedOnboardingStep {
  if (
    step === "identity" ||
    step === "you" ||
    step === "welcome" ||
    step === "avatar" ||
    step === "full_name" ||
    step === "persona" ||
    step === "vehicle" ||
    step === "driver_profile" ||
    step === "rider_profile" ||
    step === "contact" ||
    step === "phone"
  ) {
    return "identity";
  }
  if (
    step === "location" ||
    step === "route" ||
    step === "home_area" ||
    step === "work_area" ||
    step === "commute" ||
    step === "corridor" ||
    step === "corridor_routes" ||
    step === "weekly_schedule" ||
    step === "schedule" ||
    step === "schedules"
  ) {
    return "location";
  }
  if (
    step === "preferences" ||
    step === "notifications"
  ) {
    return "preferences";
  }
  if (step === "confirm" || step === "finish") {
    return "confirm";
  }
  return "identity";
}
