"use client";

import { CarFront } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
import { AuthGate } from "@/features/auth/auth-gate";
import { pathAfterAuth } from "@/features/auth/session";
import {
  completeDriverSetup,
  fetchDriverSetup,
  saveDriverSetup,
  type DriverSetupDraft,
} from "@/features/onboarding/driver-setup-api";
import {
  ChoiceCard,
  OnboardingShell,
  PrimaryContinue,
} from "@/features/onboarding/onboarding-shell";
import { routes } from "@/constants/routes";
import { ApiError } from "@/services/api/client";

type StepId =
  | "vehicle_type"
  | "brand"
  | "model"
  | "color"
  | "registration"
  | "seats"
  | "route"
  | "schedule"
  | "summary";

const STEPS: StepId[] = [
  "vehicle_type",
  "brand",
  "model",
  "color",
  "registration",
  "seats",
  "route",
  "schedule",
  "summary",
];

const VEHICLE_TYPES = [
  "Sedan",
  "Hatchback",
  "SUV",
  "Crossover",
  "Van",
  "Other",
];
const COLORS = ["White", "Black", "Silver", "Grey", "Blue", "Red", "Other"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const META: Record<StepId, { title: string; subtitle?: string }> = {
  vehicle_type: {
    title: "What do you drive?",
    subtitle: "Pick the closest type. You can refine later.",
  },
  brand: {
    title: "Vehicle brand",
    subtitle: "Toyota, Honda, Kia…",
  },
  model: {
    title: "Vehicle model",
    subtitle: "Corolla, Civic, Sportage…",
  },
  color: {
    title: "Vehicle color",
    subtitle: "Helps people spot your car calmly.",
  },
  registration: {
    title: "Registration number",
    subtitle: "Optional for now. You can add it before publishing.",
  },
  seats: {
    title: "Seats you can share",
    subtitle: "How many passengers, not including you.",
  },
  route: {
    title: "Default daily route",
    subtitle: "Your usual home → work or campus path.",
  },
  schedule: {
    title: "Preferred ride schedule",
    subtitle: "Days and a departure window that feel natural.",
  },
  summary: {
    title: "Ready to publish",
    subtitle:
      "Your car profile looks solid. First shared ride is one tap away.",
  },
};

function DriverSetupFlow() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState<DriverSetupDraft | null>(null);
  const [step, setStep] = useState<StepId>("vehicle_type");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stepIndex = STEPS.indexOf(step);
  const progress = (stepIndex + 1) / STEPS.length;
  const canBack = stepIndex > 0 && step !== "summary";

  useEffect(() => {
    void fetchDriverSetup()
      .then((d) => {
        setDraft(d);
        const resume = STEPS.includes(d.step as StepId)
          ? (d.step as StepId)
          : "vehicle_type";
        setStep(d.completed ? "summary" : resume);
      })
      .catch(() => router.replace(routes.onboardingSetup));
  }, [router]);

  const persist = useCallback(async (patch: Record<string, unknown>) => {
    setSaving(true);
    setError(null);
    try {
      const next = await saveDriverSetup(patch);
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

  const scheduleDays = useMemo(
    () => draft?.schedule?.days ?? [],
    [draft?.schedule?.days],
  );

  if (!draft) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-[15px] text-[var(--color-fg-muted)]">Preparing…</p>
      </div>
    );
  }

  const meta = META[step];

  return (
    <OnboardingShell
      progress={progress}
      title={meta.title}
      subtitle={meta.subtitle}
      icon={CarFront}
      canBack={canBack}
      onBack={goBack}
      saving={saving}
      footer={
        step === "vehicle_type" ? null : step === "registration" ? (
          <div className="flex flex-col gap-3">
            <PrimaryContinue
              label="Continue"
              onClick={() => {
                void persist({
                  registrationNumber: draft.registrationNumber,
                  step: "registration",
                }).then(goNext);
              }}
            />
            <button
              type="button"
              className="text-[13px] text-[var(--color-fg-muted)]"
              onClick={() => {
                void persist({ registrationNumber: null }).then(goNext);
              }}
            >
              Skip for now
            </button>
          </div>
        ) : step === "brand" ? (
          <PrimaryContinue
            label="Continue"
            disabled={!draft.brand?.trim()}
            onClick={() => {
              void persist({ brand: draft.brand?.trim(), step: "brand" }).then(
                goNext,
              );
            }}
          />
        ) : step === "model" ? (
          <PrimaryContinue
            label="Continue"
            disabled={!draft.model?.trim()}
            onClick={() => {
              void persist({ model: draft.model?.trim(), step: "model" }).then(
                goNext,
              );
            }}
          />
        ) : step === "color" ? null : step === "seats" ? (
          <PrimaryContinue
            label="Continue"
            disabled={!draft.seatsAvailable || draft.seatsAvailable < 1}
            onClick={() => {
              void persist({
                seatsAvailable: draft.seatsAvailable,
                step: "seats",
              }).then(goNext);
            }}
          />
        ) : step === "route" ? (
          <PrimaryContinue
            label="Continue"
            disabled={
              !draft.defaultRoute?.from?.trim() ||
              !draft.defaultRoute?.to?.trim()
            }
            onClick={() => {
              void persist({
                defaultRoute: {
                  from: draft.defaultRoute?.from?.trim(),
                  to: draft.defaultRoute?.to?.trim(),
                },
                step: "route",
              }).then(goNext);
            }}
          />
        ) : step === "schedule" ? (
          <PrimaryContinue
            label="Continue"
            disabled={!scheduleDays.length}
            onClick={() => {
              void persist({ schedule: draft.schedule, step: "schedule" }).then(
                goNext,
              );
            }}
          />
        ) : step === "summary" ? (
          <PrimaryContinue
            label="Finish car setup"
            loading={saving}
            onClick={async () => {
              setSaving(true);
              try {
                const me = await completeDriverSetup();
                router.replace(pathAfterAuth(me));
              } catch (err) {
                setError(
                  err instanceof ApiError
                    ? err.message
                    : "Couldn’t finish car setup.",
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
          {step === "vehicle_type"
            ? VEHICLE_TYPES.map((type) => (
                <ChoiceCard
                  key={type}
                  selected={draft.vehicleType === type}
                  title={type}
                  onClick={() => {
                    setDraft((d) => (d ? { ...d, vehicleType: type } : d));
                    void persist({
                      vehicleType: type,
                      step: "vehicle_type",
                    }).then(goNext);
                  }}
                />
              ))
            : null}

          {step === "brand" ? (
            <div>
              <AuthLabel htmlFor="brand">Brand</AuthLabel>
              <AuthInput
                id="brand"
                autoFocus
                placeholder="e.g. Toyota"
                value={draft.brand ?? ""}
                onChange={(e) =>
                  setDraft((d) => (d ? { ...d, brand: e.target.value } : d))
                }
                onBlur={() => {
                  if (draft.brand?.trim())
                    void persist({ brand: draft.brand.trim() });
                }}
              />
            </div>
          ) : null}

          {step === "model" ? (
            <div>
              <AuthLabel htmlFor="model">Model</AuthLabel>
              <AuthInput
                id="model"
                autoFocus
                placeholder="e.g. Corolla"
                value={draft.model ?? ""}
                onChange={(e) =>
                  setDraft((d) => (d ? { ...d, model: e.target.value } : d))
                }
                onBlur={() => {
                  if (draft.model?.trim())
                    void persist({ model: draft.model.trim() });
                }}
              />
            </div>
          ) : null}

          {step === "color" ? (
            <>
              <div className="flex flex-col gap-3">
                {COLORS.map((color) => (
                  <ChoiceCard
                    key={color}
                    selected={draft.color === color}
                    title={color}
                    onClick={() => {
                      setDraft((d) => (d ? { ...d, color } : d));
                      void persist({ color, step: "color" }).then(goNext);
                    }}
                  />
                ))}
              </div>
              {draft.color === "Other" ? (
                <div className="mt-2">
                  <AuthLabel htmlFor="customColor">Custom color</AuthLabel>
                  <AuthInput
                    id="customColor"
                    placeholder="Describe the color"
                    onChange={(e) =>
                      setDraft((d) =>
                        d ? { ...d, color: e.target.value || "Other" } : d,
                      )
                    }
                  />
                  <div className="mt-4">
                    <PrimaryContinue
                      label="Continue"
                      disabled={!draft.color || draft.color === "Other"}
                      onClick={() =>
                        void persist({
                          color: draft.color,
                          step: "color",
                        }).then(goNext)
                      }
                    />
                  </div>
                </div>
              ) : null}
            </>
          ) : null}

          {step === "registration" ? (
            <div>
              <AuthLabel htmlFor="reg">Plate / registration</AuthLabel>
              <AuthInput
                id="reg"
                autoFocus
                placeholder="Optional"
                value={draft.registrationNumber ?? ""}
                onChange={(e) =>
                  setDraft((d) =>
                    d ? { ...d, registrationNumber: e.target.value } : d,
                  )
                }
              />
            </div>
          ) : null}

          {step === "seats" ? (
            <div className="grid grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    setDraft((d) => (d ? { ...d, seatsAvailable: n } : d));
                    void persist({ seatsAvailable: n });
                  }}
                  className={[
                    "rounded-[18px] py-5 text-[1.25rem] font-semibold transition",
                    draft.seatsAvailable === n
                      ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                      : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]",
                  ].join(" ")}
                >
                  {n}
                </button>
              ))}
            </div>
          ) : null}

          {step === "route" ? (
            <div className="flex flex-col gap-4">
              <div>
                <AuthLabel htmlFor="from">From</AuthLabel>
                <AuthInput
                  id="from"
                  value={draft.defaultRoute?.from ?? ""}
                  placeholder="Home area"
                  onChange={(e) =>
                    setDraft((d) =>
                      d
                        ? {
                            ...d,
                            defaultRoute: {
                              ...(d.defaultRoute ?? {}),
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
                  value={draft.defaultRoute?.to ?? ""}
                  placeholder="Work or campus"
                  onChange={(e) =>
                    setDraft((d) =>
                      d
                        ? {
                            ...d,
                            defaultRoute: {
                              ...(d.defaultRoute ?? {}),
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

          {step === "schedule" ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap gap-2">
                {DAYS.map((day) => {
                  const selected = scheduleDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => {
                        const days = selected
                          ? scheduleDays.filter((d) => d !== day)
                          : [...scheduleDays, day];
                        const schedule = { ...(draft.schedule ?? {}), days };
                        setDraft((d) => (d ? { ...d, schedule } : d));
                        void persist({ schedule });
                      }}
                      className={[
                        "rounded-full px-3.5 py-2 text-[13px] font-medium transition",
                        selected
                          ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                          : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]",
                      ].join(" ")}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <AuthLabel htmlFor="after">Depart after</AuthLabel>
                  <AuthInput
                    id="after"
                    type="time"
                    value={draft.schedule?.departAfter ?? "08:00"}
                    onChange={(e) => {
                      const schedule = {
                        ...(draft.schedule ?? {}),
                        departAfter: e.target.value,
                      };
                      setDraft((d) => (d ? { ...d, schedule } : d));
                    }}
                    onBlur={() => void persist({ schedule: draft.schedule })}
                  />
                </div>
                <div>
                  <AuthLabel htmlFor="before">Depart before</AuthLabel>
                  <AuthInput
                    id="before"
                    type="time"
                    value={draft.schedule?.departBefore ?? "09:30"}
                    onChange={(e) => {
                      const schedule = {
                        ...(draft.schedule ?? {}),
                        departBefore: e.target.value,
                      };
                      setDraft((d) => (d ? { ...d, schedule } : d));
                    }}
                    onBlur={() => void persist({ schedule: draft.schedule })}
                  />
                </div>
              </div>
            </div>
          ) : null}

          {step === "summary" ? (
            <div className="flex flex-col gap-3 rounded-[22px] bg-[var(--color-bg-elevated)] p-5 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
              {[
                [
                  "Vehicle",
                  `${draft.color ?? ""} ${draft.brand ?? ""} ${draft.model ?? ""}`.trim(),
                ],
                ["Type", draft.vehicleType ?? "Not set"],
                [
                  "Seats",
                  draft.seatsAvailable
                    ? String(draft.seatsAvailable)
                    : "Not set",
                ],
                [
                  "Registration",
                  draft.registrationNumber?.trim() || "Add later",
                ],
                [
                  "Route",
                  `${draft.defaultRoute?.from ?? "Not set"} → ${draft.defaultRoute?.to ?? "Not set"}`,
                ],
                [
                  "Schedule",
                  `${(draft.schedule?.days ?? []).join(", ") || "Not set"} · ${draft.schedule?.departAfter ?? ""} to ${draft.schedule?.departBefore ?? ""}`,
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-start justify-between gap-4 border-b border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] py-3 last:border-0"
                >
                  <p className="text-[13px] text-[var(--color-fg-muted)]">
                    {label}
                  </p>
                  <p className="max-w-[60%] text-right text-[14px] font-medium text-[var(--color-fg)]">
                    {value}
                  </p>
                </div>
              ))}
              <p className="pt-2 text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
                You’re ready to publish your first ride when membership opens.
              </p>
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

export function DriverSetupPage() {
  return (
    <AuthGate expectStep="driver_setup">
      <DriverSetupFlow />
    </AuthGate>
  );
}
