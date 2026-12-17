"use client";

import { Armchair } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
import { routes } from "@/constants/routes";
import { AuthGate } from "@/features/auth/auth-gate";
import {
  ChoiceCard,
  OnboardingShell,
  PrimaryContinue,
} from "@/features/onboarding/onboarding-shell";
import {
  completeRiderSetup,
  fetchRiderSetup,
  fetchSuggestedRides,
  saveRiderSetup,
  type RiderSetupDraft,
  type SuggestedRide,
  type SuggestedRidesResponse,
} from "@/features/onboarding/rider-setup-api";
import { ApiError } from "@/services/api/client";

type StepId =
  | "route"
  | "pickup"
  | "dropoff"
  | "travel_time"
  | "preferences"
  | "recommendations";

const STEPS: StepId[] = [
  "route",
  "pickup",
  "dropoff",
  "travel_time",
  "preferences",
  "recommendations",
];

const META: Record<StepId, { title: string; subtitle?: string }> = {
  route: {
    title: "Your daily commute",
    subtitle: "The corridor you travel most mornings.",
  },
  pickup: {
    title: "Preferred pickup",
    subtitle: "Where should people pick you up?",
  },
  dropoff: {
    title: "Preferred drop-off",
    subtitle: "Where do you like to arrive?",
  },
  travel_time: {
    title: "Typical travel window",
    subtitle: "We’ll match rides that leave in this range.",
  },
  preferences: {
    title: "How you like to ride",
    subtitle: "Small preferences, better mornings.",
  },
  recommendations: {
    title: "Matched for you",
    subtitle: "Personalized from your route and preferences.",
  },
};

function RidePreviewCard({
  ride,
  index,
}: {
  ride: SuggestedRide;
  index: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: reduce ? 0 : 0.06 * index,
        duration: 0.4,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="rounded-[22px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--color-fg)]">
            {ride.driverName}
          </p>
          <p className="mt-0.5 text-[13px] text-[var(--color-fg-muted)]">
            {ride.vehicle || ride.vehicleType}
          </p>
        </div>
        <span className="rounded-full bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] px-2.5 py-1 text-[12px] font-semibold text-[var(--color-brand)]">
          {ride.matchScore}% match
        </span>
      </div>
      <p className="mt-3 text-[14px] font-medium text-[var(--color-fg)]">
        {ride.from} → {ride.to}
      </p>
      <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
        {ride.window} · {ride.seats} seat{ride.seats === 1 ? "" : "s"}
      </p>
      <p className="mt-3 text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
        {ride.why}
      </p>
      {ride.tags.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {ride.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-[color-mix(in_srgb,var(--color-fg)_7%,transparent)] px-2.5 py-1 text-[11px] text-[var(--color-fg-muted)]"
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}
    </motion.article>
  );
}

function RiderSetupFlow() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState<RiderSetupDraft | null>(null);
  const [step, setStep] = useState<StepId>("route");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<SuggestedRidesResponse | null>(
    null,
  );

  const stepIndex = STEPS.indexOf(step);
  const progress = (stepIndex + 1) / STEPS.length;
  const canBack = stepIndex > 0;

  useEffect(() => {
    void fetchRiderSetup()
      .then((d) => {
        setDraft(d);
        const resume = STEPS.includes(d.step as StepId)
          ? (d.step as StepId)
          : "route";
        setStep(d.completed ? "recommendations" : resume);
      })
      .catch(() => router.replace(routes.onboardingSetup));
  }, [router]);

  useEffect(() => {
    if (step !== "recommendations") return;
    void fetchSuggestedRides()
      .then(setSuggestions)
      .catch(() => setSuggestions(null));
  }, [step]);

  const persist = useCallback(async (patch: Record<string, unknown>) => {
    setSaving(true);
    setError(null);
    try {
      const next = await saveRiderSetup(patch);
      setDraft(next);
      return next;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t save.");
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  function goTo(next: StepId) {
    setStep(next);
    void persist({ step: next });
  }

  function goNext() {
    const i = STEPS.indexOf(step);
    goTo(STEPS[Math.min(i + 1, STEPS.length - 1)]!);
  }

  function goBack() {
    const i = STEPS.indexOf(step);
    if (i > 0) goTo(STEPS[i - 1]!);
  }

  function updatePrefs(
    patch: Partial<NonNullable<RiderSetupDraft["preferences"]>>,
  ) {
    const preferences = { ...(draft?.preferences ?? {}), ...patch };
    setDraft((d) => (d ? { ...d, preferences } : d));
    void persist({ preferences });
  }

  if (!draft) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-[15px] text-[var(--color-fg-muted)]">Preparing…</p>
      </div>
    );
  }

  const meta =
    step === "recommendations" && suggestions
      ? {
          title: suggestions.headline,
          subtitle: suggestions.subtitle,
        }
      : META[step];

  const firstName = draft.displayName.split(" ")[0] || "there";

  return (
    <OnboardingShell
      progress={progress}
      title={meta.title}
      subtitle={meta.subtitle}
      icon={Armchair}
      canBack={canBack}
      onBack={goBack}
      saving={saving}
      footer={
        step === "route" ? (
          <PrimaryContinue
            label="Continue"
            disabled={
              !draft.commuteRoute?.from?.trim() ||
              !draft.commuteRoute?.to?.trim()
            }
            onClick={() => {
              void persist({
                commuteRoute: {
                  from: draft.commuteRoute?.from?.trim(),
                  to: draft.commuteRoute?.to?.trim(),
                },
                step: "route",
              }).then(goNext);
            }}
          />
        ) : step === "pickup" ? (
          <PrimaryContinue
            label="Continue"
            disabled={!draft.pickupArea?.trim()}
            onClick={() => {
              void persist({
                pickupArea: draft.pickupArea.trim(),
                step: "pickup",
              }).then(goNext);
            }}
          />
        ) : step === "dropoff" ? (
          <PrimaryContinue
            label="Continue"
            disabled={!draft.dropoffArea?.trim()}
            onClick={() => {
              void persist({
                dropoffArea: draft.dropoffArea.trim(),
                step: "dropoff",
              }).then(goNext);
            }}
          />
        ) : step === "travel_time" ? (
          <PrimaryContinue
            label="Continue"
            disabled={
              !draft.travelTime?.departAfter || !draft.travelTime?.departBefore
            }
            onClick={() => {
              void persist({
                travelTime: draft.travelTime,
                step: "travel_time",
              }).then(goNext);
            }}
          />
        ) : step === "preferences" ? (
          <PrimaryContinue
            label="See matches"
            onClick={() => {
              void persist({
                preferences: draft.preferences,
                step: "preferences",
              }).then(goNext);
            }}
          />
        ) : step === "recommendations" ? (
          <PrimaryContinue
            label="Show my suggested rides"
            loading={saving}
            onClick={async () => {
              setSaving(true);
              try {
                await completeRiderSetup();
                router.replace(routes.riderDashboard);
              } catch (err) {
                setError(
                  err instanceof ApiError
                    ? err.message
                    : "Couldn’t finish seat setup.",
                );
                setSaving(false);
              }
            }}
          />
        ) : null
      }
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={reduce ? false : { opacity: 0, x: 22 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? undefined : { opacity: 0, x: -16 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-3"
        >
          {step === "route" ? (
            <div className="flex flex-col gap-4">
              <p className="text-[13px] text-[var(--color-fg-muted)]">
                Hi {firstName}. We’ll use this to personalize every suggestion.
              </p>
              <div>
                <AuthLabel htmlFor="from">From</AuthLabel>
                <AuthInput
                  id="from"
                  autoFocus
                  placeholder="Home area"
                  value={draft.commuteRoute?.from ?? ""}
                  onChange={(e) =>
                    setDraft((d) =>
                      d
                        ? {
                            ...d,
                            commuteRoute: {
                              ...(d.commuteRoute ?? {}),
                              from: e.target.value,
                            },
                          }
                        : d,
                    )
                  }
                />
              </div>
              <div>
                <AuthLabel htmlFor="to">To</AuthLabel>
                <AuthInput
                  id="to"
                  placeholder="Work or campus"
                  value={draft.commuteRoute?.to ?? ""}
                  onChange={(e) =>
                    setDraft((d) =>
                      d
                        ? {
                            ...d,
                            commuteRoute: {
                              ...(d.commuteRoute ?? {}),
                              to: e.target.value,
                            },
                          }
                        : d,
                    )
                  }
                />
              </div>
            </div>
          ) : null}

          {step === "pickup" ? (
            <div>
              <AuthLabel htmlFor="pickup">Pickup area</AuthLabel>
              <AuthInput
                id="pickup"
                autoFocus
                placeholder="e.g. Gate 2, main street corner"
                value={draft.pickupArea}
                onChange={(e) =>
                  setDraft((d) =>
                    d ? { ...d, pickupArea: e.target.value } : d,
                  )
                }
              />
            </div>
          ) : null}

          {step === "dropoff" ? (
            <div>
              <AuthLabel htmlFor="dropoff">Drop-off area</AuthLabel>
              <AuthInput
                id="dropoff"
                autoFocus
                placeholder="e.g. Office lobby, campus gate"
                value={draft.dropoffArea}
                onChange={(e) =>
                  setDraft((d) =>
                    d ? { ...d, dropoffArea: e.target.value } : d,
                  )
                }
              />
            </div>
          ) : null}

          {step === "travel_time" ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <AuthLabel htmlFor="after">Depart after</AuthLabel>
                <AuthInput
                  id="after"
                  type="time"
                  value={draft.travelTime?.departAfter ?? "08:00"}
                  onChange={(e) => {
                    const travelTime = {
                      ...(draft.travelTime ?? {}),
                      departAfter: e.target.value,
                    };
                    setDraft((d) => (d ? { ...d, travelTime } : d));
                  }}
                  onBlur={() => void persist({ travelTime: draft.travelTime })}
                />
              </div>
              <div>
                <AuthLabel htmlFor="before">Depart before</AuthLabel>
                <AuthInput
                  id="before"
                  type="time"
                  value={draft.travelTime?.departBefore ?? "09:30"}
                  onChange={(e) => {
                    const travelTime = {
                      ...(draft.travelTime ?? {}),
                      departBefore: e.target.value,
                    };
                    setDraft((d) => (d ? { ...d, travelTime } : d));
                  }}
                  onBlur={() => void persist({ travelTime: draft.travelTime })}
                />
              </div>
            </div>
          ) : null}

          {step === "preferences" ? (
            <div className="flex flex-col gap-3">
              <ChoiceCard
                selected={Boolean(draft.preferences?.preferQuiet)}
                title="Prefer a quieter ride"
                description="Less chat, more calm"
                onClick={() =>
                  updatePrefs({ preferQuiet: !draft.preferences?.preferQuiet })
                }
              />
              <ChoiceCard
                selected={Boolean(draft.preferences?.flexiblePickup)}
                title="Flexible on exact pickup"
                description="Okay walking a short distance"
                onClick={() =>
                  updatePrefs({
                    flexiblePickup: !draft.preferences?.flexiblePickup,
                  })
                }
              />
              <ChoiceCard
                selected={Boolean(draft.preferences?.womenPreferred)}
                title="Prefer women sharing seats when available"
                description="We’ll prioritize when the circle allows"
                onClick={() =>
                  updatePrefs({
                    womenPreferred: !draft.preferences?.womenPreferred,
                  })
                }
              />
              <div className="pt-2">
                <AuthLabel htmlFor="walk">
                  Max walk to meetup (minutes)
                </AuthLabel>
                <AuthInput
                  id="walk"
                  type="number"
                  min={1}
                  max={30}
                  placeholder="8"
                  value={draft.preferences?.maxWalkMinutes ?? 8}
                  onChange={(e) => {
                    const maxWalkMinutes = Number(e.target.value) || 8;
                    const preferences = {
                      ...(draft.preferences ?? {}),
                      maxWalkMinutes,
                    };
                    setDraft((d) => (d ? { ...d, preferences } : d));
                  }}
                  onBlur={() =>
                    void persist({ preferences: draft.preferences })
                  }
                />
              </div>
            </div>
          ) : null}

          {step === "recommendations" ? (
            <div className="flex flex-col gap-3">
              {suggestions?.items?.length ? (
                suggestions.items
                  .slice(0, 3)
                  .map((ride, index) => (
                    <RidePreviewCard key={ride.id} ride={ride} index={index} />
                  ))
              ) : (
                <p className="text-[14px] text-[var(--color-fg-muted)]">
                  Finding rides tuned to your mornings…
                </p>
              )}
            </div>
          ) : null}

          {error ? (
            <p className="text-[13px] text-[var(--color-danger)]" role="alert">
              {error}
            </p>
          ) : null}
        </motion.div>
      </AnimatePresence>
    </OnboardingShell>
  );
}

export function RiderSetupPage() {
  return (
    <AuthGate expectStep="rider_setup">
      <RiderSetupFlow />
    </AuthGate>
  );
}
