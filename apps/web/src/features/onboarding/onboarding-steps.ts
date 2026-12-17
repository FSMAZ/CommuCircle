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
    title: "First, a little about you",
    subtitle:
      "Your name, number and where you work. It's what people see before they share a car with you.",
  },
  location: {
    title: "Where does your day go?",
    subtitle:
      "Where you start, where you end up, and the days you make the trip. We match you on this.",
  },
  preferences: {
    title: "Who you're comfortable with",
    subtitle:
      "Tell us who you'd rather share the ride with. You can change this whenever you like.",
  },
  confirm: {
    title: "That's everything",
    subtitle: "Have a quick look over it. If it's right, you're in.",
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
  if (step === "preferences" || step === "notifications") {
    return "preferences";
  }
  if (step === "confirm" || step === "finish") {
    return "confirm";
  }
  return "identity";
}
