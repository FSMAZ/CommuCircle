"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Camera, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
import { AuthGate } from "@/features/auth/auth-gate";
import {
  completeOnboarding,
  fetchOnboardingDraft,
  saveOnboardingDraft,
} from "@/features/onboarding/api";
import {
  getCity,
  type CityId,
} from "@/features/onboarding/pakistan-geo";
import {
  ChoiceCard,
  OnboardingShell,
  PrimaryContinue,
} from "@/features/onboarding/onboarding-shell";
import {
  SchedulesStep,
  schedulesAreValid,
} from "@/features/onboarding/schedules-step";
import {
  buildStepSequence,
  normalizeOnboardingStep,
  type FixedSchedule,
  type OnboardingDraft,
  type OnboardingStepId,
  type Persona,
} from "@/features/onboarding/types";
import { routes } from "@/constants/routes";
import { ApiError } from "@/services/api/client";
import { pathAfterAuth } from "@/features/auth/session";

const PERSONAS: Array<{ id: Persona; title: string; description: string }> = [
  { id: "employee", title: "Employee", description: "I commute to a workplace" },
  { id: "student", title: "Student", description: "I commute to campus" },
  { id: "freelancer", title: "Freelancer", description: "Flexible days, familiar routes" },
  { id: "business_owner", title: "Business owner", description: "I lead a team’s commute" },
  { id: "other", title: "Other", description: "Something else entirely" },
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const META: Record<
  OnboardingStepId,
  { title: string; subtitle?: string }
> = {
  welcome: {
    title: "Welcome to CommuCircle",
    subtitle: "A calmer way to share the roads you already take.",
  },
  avatar: {
    title: "Add a photo",
    subtitle: "Optional, but it helps your circle recognize you.",
  },
  full_name: {
    title: "What’s your name?",
    subtitle: "This is how people in your circle will see you.",
  },
  phone: {
    title: "Your number",
    subtitle: "We’ll use this later for ride coordination. No code needed now.",
  },
  persona: {
    title: "Who are you?",
    subtitle: "We’ll tune the experience around your mornings.",
  },
  vehicle: {
    title: "How will you commute?",
    subtitle: "This is seat-sharing. Pick the side that fits your mornings.",
  },
  driver_profile: {
    title: "Your car",
    subtitle: "Continued after you open your dashboard.",
  },
  rider_profile: {
    title: "Your seat",
    subtitle: "Tell us how you like to travel.",
  },
  commute: {
    title: "Your daily rhythm",
    subtitle: "Pick the days and window that feel natural.",
  },
  schedules: {
    title: "Your fixed schedules",
    subtitle: "Set up to 3 regular routes. Go anywhere else on the spot later.",
  },
  corridor: {
    title: "Your fixed schedules",
    subtitle: "Set up to 3 regular routes. Go anywhere else on the spot later.",
  },
  corridor_routes: {
    title: "Your fixed schedules",
    subtitle: "Set up to 3 regular routes. Go anywhere else on the spot later.",
  },
  home_area: {
    title: "Your fixed schedules",
    subtitle: "Set up to 3 regular routes. Go anywhere else on the spot later.",
  },
  work_area: {
    title: "Your fixed schedules",
    subtitle: "Set up to 3 regular routes. Go anywhere else on the spot later.",
  },
  notifications: {
    title: "Stay gently informed",
    subtitle: "Ride updates only. No noise.",
  },
  finish: {
    title: "Welcome aboard",
    subtitle: "Next you’ll add a few details on your dashboard. No rush.",
  },
};

function OnboardingFlow() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState<OnboardingDraft | null>(null);
  const [step, setStep] = useState<OnboardingStepId>("welcome");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [cityId, setCityId] = useState<CityId | null>(null);
  const [schedules, setSchedules] = useState<FixedSchedule[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const sequence = useMemo(
    () => buildStepSequence(draft?.hasVehicle ?? null),
    [draft?.hasVehicle],
  );

  const stepIndex = Math.max(0, sequence.indexOf(step));
  const progress = (stepIndex + 1) / sequence.length;
  const canBack = stepIndex > 0 && step !== "finish";

  useEffect(() => {
    void fetchOnboardingDraft()
      .then((d) => {
        setDraft(d);
        setPhoneInput(d.phoneE164 ?? "");
        const savedCity = (d.commutePrefs?.cityId as CityId | undefined) ?? null;
        setCityId(savedCity);
        const savedSchedules = d.commutePrefs?.fixedSchedules ?? [];
        if (savedSchedules.length) {
          setSchedules(savedSchedules);
        } else if (d.homeArea && d.workArea) {
          setSchedules([
            {
              id: crypto.randomUUID(),
              category: "work",
              label: "Work",
              from: d.homeArea,
              to: d.workArea,
              days: d.commutePrefs?.days ?? ["Mon", "Tue", "Wed", "Thu", "Fri"],
              leaveAfter: d.commutePrefs?.leaveAfter ?? "08:00",
              leaveBefore: d.commutePrefs?.leaveBefore ?? "09:30",
            },
          ]);
        }
        const seq = buildStepSequence(d.hasVehicle);
        const normalized = normalizeOnboardingStep(d.step);
        const resume = seq.includes(normalized) ? normalized : "welcome";
        setStep(d.completed ? "finish" : resume);
      })
      .catch(() => {
        router.replace(routes.signIn);
      });
  }, [router]);

  const persist = useCallback(async (patch: Record<string, unknown>) => {
    setSaving(true);
    setError(null);
    try {
      const next = await saveOnboardingDraft(patch);
      setDraft(next);
      return next;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t save.");
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  function goNext(from = step) {
    const seq = buildStepSequence(draft?.hasVehicle ?? null);
    const i = seq.indexOf(from);
    const next = seq[Math.min(i + 1, seq.length - 1)] ?? "finish";
    setStep(next);
    void persist({ step: next });
  }

  function goBack() {
    const i = sequence.indexOf(step);
    if (i <= 0) return;
    const prev = sequence[i - 1]!;
    setStep(prev);
    void persist({ step: prev });
  }

  async function onAvatar(file: File | null) {
    if (!file) {
      await persist({ avatarUrl: null, step: "avatar" });
      return;
    }
    if (file.size > 1_200_000) {
      setError("Keep photos under 1MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      void persist({ avatarUrl: String(reader.result), step: "avatar" });
    };
    reader.readAsDataURL(file);
  }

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
      canBack={canBack}
      onBack={goBack}
      saving={saving}
      footer={
        step === "welcome" ? (
          <PrimaryContinue
            label="Let’s begin"
            onClick={() => goNext("welcome")}
          />
        ) : step === "avatar" ? (
          <div className="flex flex-col gap-3">
            <PrimaryContinue label="Continue" onClick={() => goNext("avatar")} />
            <button
              type="button"
              className="text-[13px] text-[var(--color-fg-muted)]"
              onClick={() => {
                void persist({ avatarUrl: null }).then(() => goNext("avatar"));
              }}
            >
              Skip for now
            </button>
          </div>
        ) : step === "full_name" ? (
          <PrimaryContinue
            label="Continue"
            disabled={!draft.fullName || draft.fullName.trim().length < 2}
            onClick={() => {
              if (draft.fullName.trim().length < 2) {
                setError("Enter at least 2 characters.");
                return;
              }
              void persist({ fullName: draft.fullName.trim(), step: "full_name" }).then(
                () => goNext("full_name"),
              );
            }}
          />
        ) : step === "persona" ? (
          <PrimaryContinue
            label="Continue"
            disabled={!draft.persona}
            onClick={() => goNext("persona")}
          />
        ) : step === "vehicle" ? null : step === "commute" ? (
          <PrimaryContinue label="Continue" onClick={() => goNext("commute")} />
        ) : step === "schedules" ? (
          <PrimaryContinue
            label="Continue"
            disabled={!cityId || !schedulesAreValid(schedules)}
            onClick={() => {
              const city = getCity(cityId);
              const primary = schedules[0]!;
              void persist({
                homeArea: primary.from.trim(),
                workArea: primary.to.trim(),
                commutePrefs: {
                  ...(draft.commutePrefs ?? {}),
                  cityId: cityId ?? undefined,
                  cityName: city?.name,
                  days: primary.days,
                  leaveAfter: primary.leaveAfter,
                  leaveBefore: primary.leaveBefore,
                  fixedSchedules: schedules,
                },
                step: "schedules",
              }).then(() => goNext("schedules"));
            }}
          />
        ) : step === "notifications" ? (
          <div className="flex flex-col gap-3">
            <PrimaryContinue
              label="Enable notifications"
              onClick={async () => {
                let enabled = false;
                if (typeof Notification !== "undefined") {
                  const perm = await Notification.requestPermission();
                  enabled = perm === "granted";
                }
                await persist({ notificationsEnabled: enabled, step: "notifications" });
                goNext("notifications");
              }}
            />
            <button
              type="button"
              className="text-[13px] text-[var(--color-fg-muted)]"
              onClick={() => {
                void persist({ notificationsEnabled: false }).then(() =>
                  goNext("notifications"),
                );
              }}
            >
              Not now
            </button>
          </div>
        ) : step === "finish" ? (
          <PrimaryContinue
            label="Finish"
            loading={saving}
            onClick={async () => {
              setSaving(true);
              try {
                const me = await completeOnboarding();
                router.replace(pathAfterAuth(me));
              } catch (err) {
                setError(
                  err instanceof ApiError ? err.message : "Couldn’t finish yet.",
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
          initial={reduce ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? undefined : { opacity: 0, x: -18 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-4"
        >
          {step === "welcome" ? (
            <div className="rounded-[24px] bg-[color-mix(in_srgb,var(--color-brand)_10%,var(--color-bg))] px-6 py-8">
              <p className="font-[family-name:var(--font-display)] text-[1.25rem] font-medium tracking-tight text-[var(--color-fg)]">
                Trust first. Ride second.
              </p>
              <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
                A few calm questions, under two minutes. You can go back anytime.
              </p>
            </div>
          ) : null}

          {step === "avatar" ? (
            <div className="flex flex-col items-center gap-5 py-4">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="relative flex size-28 items-center justify-center overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,var(--color-bg))] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-fg)_8%,transparent)]"
              >
                {draft.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={draft.avatarUrl}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  <Camera className="size-7 text-[var(--color-fg-muted)]" />
                )}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  void onAvatar(e.target.files?.[0] ?? null);
                }}
              />
              <p className="text-[13px] text-[var(--color-fg-muted)]">
                Tap to choose a photo
              </p>
            </div>
          ) : null}

          {step === "full_name" ? (
            <div>
              <AuthLabel htmlFor="fullName">Full name</AuthLabel>
              <AuthInput
                id="fullName"
                value={draft.fullName}
                autoFocus
                autoComplete="name"
                placeholder="Your name"
                onChange={(e) => {
                  const fullName = e.target.value;
                  setDraft((d) => (d ? { ...d, fullName } : d));
                  setError(
                    fullName.trim().length > 0 && fullName.trim().length < 2
                      ? "Enter at least 2 characters."
                      : null,
                  );
                }}
                onBlur={() => {
                  if (draft.fullName.trim().length >= 2) {
                    void persist({ fullName: draft.fullName.trim() });
                  }
                }}
              />
            </div>
          ) : null}

          {step === "phone" ? (
            <div className="flex flex-col gap-4">
              <div>
                <AuthLabel htmlFor="phone">Phone number</AuthLabel>
                <AuthInput
                  id="phone"
                  value={phoneInput}
                  placeholder="03001234567"
                  inputMode="tel"
                  autoComplete="tel"
                  onChange={(e) => setPhoneInput(e.target.value)}
                />
                <p className="mt-2 text-[12px] text-[var(--color-fg-muted)]">
                  No code now. You can verify later from your dashboard.
                </p>
              </div>
              <PrimaryContinue
                label="Continue"
                loading={saving}
                disabled={phoneInput.trim().length < 10}
                onClick={async () => {
                  try {
                    setError(null);
                    setSaving(true);
                    await persist({
                      phoneE164: phoneInput.trim(),
                      step: "phone",
                    });
                    setSaving(false);
                    goNext("phone");
                  } catch (err) {
                    setSaving(false);
                    setError(
                      err instanceof ApiError
                        ? err.message
                        : "Couldn’t save phone number.",
                    );
                  }
                }}
              />
            </div>
          ) : null}

          {step === "persona" ? (
            <div className="flex flex-col gap-3">
              {PERSONAS.map((p) => (
                <ChoiceCard
                  key={p.id}
                  selected={draft.persona === p.id}
                  title={p.title}
                  description={p.description}
                  onClick={() => {
                    setDraft((d) => (d ? { ...d, persona: p.id } : d));
                    void persist({ persona: p.id, step: "persona" });
                  }}
                />
              ))}
            </div>
          ) : null}

          {step === "vehicle" ? (
            <div className="flex flex-col gap-3">
              <ChoiceCard
                selected={draft.hasVehicle === true}
                title="I drive and share seats"
                description="I have a car and empty seats people can join on my way"
                onClick={() => {
                  setDraft((d) => (d ? { ...d, hasVehicle: true } : d));
                  void persist({ hasVehicle: true, step: "vehicle" }).then(() => {
                    goNext("vehicle");
                  });
                }}
              />
              <ChoiceCard
                selected={draft.hasVehicle === false}
                title="I need a seat"
                description="I’ll go with someone already headed my way"
                onClick={() => {
                  setDraft((d) => (d ? { ...d, hasVehicle: false } : d));
                  void persist({ hasVehicle: false, step: "vehicle" }).then(() => {
                    goNext("vehicle");
                  });
                }}
              />
            </div>
          ) : null}

          {step === "commute" ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap gap-2">
                {DAYS.map((day) => {
                  const selected = draft.commutePrefs?.days?.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => {
                        const current = draft.commutePrefs?.days ?? [];
                        const days = selected
                          ? current.filter((d) => d !== day)
                          : [...current, day];
                        const commutePrefs = {
                          ...(draft.commutePrefs ?? {}),
                          days,
                        };
                        setDraft((d) => (d ? { ...d, commutePrefs } : d));
                        void persist({ commutePrefs });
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
                  <AuthLabel htmlFor="after">Leave after</AuthLabel>
                  <AuthInput
                    id="after"
                    type="time"
                    value={draft.commutePrefs?.leaveAfter ?? "08:00"}
                    onChange={(e) => {
                      const commutePrefs = {
                        ...(draft.commutePrefs ?? {}),
                        leaveAfter: e.target.value,
                      };
                      setDraft((d) => (d ? { ...d, commutePrefs } : d));
                    }}
                    onBlur={() => void persist({ commutePrefs: draft.commutePrefs })}
                  />
                </div>
                <div>
                  <AuthLabel htmlFor="before">Leave before</AuthLabel>
                  <AuthInput
                    id="before"
                    type="time"
                    value={draft.commutePrefs?.leaveBefore ?? "09:30"}
                    onChange={(e) => {
                      const commutePrefs = {
                        ...(draft.commutePrefs ?? {}),
                        leaveBefore: e.target.value,
                      };
                      setDraft((d) => (d ? { ...d, commutePrefs } : d));
                    }}
                    onBlur={() => void persist({ commutePrefs: draft.commutePrefs })}
                  />
                </div>
              </div>
            </div>
          ) : null}

          {step === "schedules" ? (
            <SchedulesStep
              cityId={cityId}
              schedules={schedules}
              onCityChange={setCityId}
              onChange={setSchedules}
            />
          ) : null}

          {step === "notifications" ? (
            <div className="rounded-[22px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] px-5 py-6">
              <p className="text-[15px] leading-relaxed text-[var(--color-fg-secondary)]">
                We’ll nudge you about matches and morning departures, never spam.
              </p>
            </div>
          ) : null}

          {step === "finish" ? (
            <div className="rounded-[24px] bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] px-6 py-8 text-center">
              <p className="font-[family-name:var(--font-display)] text-[1.35rem] font-semibold tracking-tight text-[var(--color-fg)]">
                Nice work, {draft.fullName.split(" ")[0] || "friend"}
              </p>
              <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
                Your dashboard opens next. Then you can add vehicles, NIC, and
                verify contact when you&apos;re ready.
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

export function ProductOnboardingPage() {
  return (
    <AuthGate expectStep="product_onboarding">
      <OnboardingFlow />
    </AuthGate>
  );
}
