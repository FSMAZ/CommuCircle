"use client";

import {
  BadgeCheck,
  Check,
  HeartHandshake,
  MapPinned,
  UserRound,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { routes } from "@/constants/routes";
import { getMe, acceptConsents } from "@/features/auth/api";
import { AuthGate } from "@/features/auth/auth-gate";
import { pathAfterAuth } from "@/features/auth/session";
import {
  completeOnboarding,
  fetchOnboardingDraft,
  saveOnboardingDraft,
} from "@/features/onboarding/api";
import { IdentityStep } from "@/features/onboarding/identity-step";
import {
  buildCommutePrefsPatch,
  buildFinishPatch,
  buildIdentityPatch,
  buildLocationStepPatch,
  buildPreferencesPatch,
  identityStepBlockReason,
  isIdentityStepValid,
  readCaptainVehicleFromDriverData,
  readEmployerFromPrefs,
  type CaptainVehicleFormState,
  type IdentityFormState,
} from "@/features/onboarding/onboarding-payload";
import type { OnboardingViaStop } from "@/features/onboarding/onboarding-route-map";
import {
  getRouteLocationScheduleValidationMessage,
  isRouteLocationScheduleValid,
  RouteLocationScheduleStep,
} from "@/features/onboarding/route-location-schedule-step";
import {
  selectedFromDraft,
  searchLocalPlaces,
} from "@/features/location/location-utils";
import type { SelectedLocation } from "@/features/location/types";
import {
  OnboardingShell,
  PrimaryContinue,
} from "@/features/onboarding/onboarding-shell";
import {
  buildStepSequence,
  normalizeOnboardingStep,
  STEP_META,
  type SharedOnboardingStep,
} from "@/features/onboarding/onboarding-steps";
import { nearestCity } from "@/features/onboarding/pakistan-geo";
import type { OnboardingDraft, Persona } from "@/features/onboarding/types";
import { useLaunchState } from "@/hooks/use-launch-state";
import {
  defaultWeeklySchedule,
  formatScheduleSummary,
  type WeeklySchedule,
} from "@/features/schedule/weekly-schedule.types";
import { ApiError } from "@/services/api/client";

const GENDER_OPTIONS = [
  { id: "male", label: "Male" },
  { id: "female", label: "Female" },
  { id: "other", label: "Other" },
  { id: "prefer_not", label: "Prefer not to say" },
] as const;

const COMPANY_OPTIONS = [
  { id: "all_male", label: "All male" },
  { id: "all_female", label: "All female" },
  { id: "mix", label: "Mix" },
] as const;

type GenderId = (typeof GENDER_OPTIONS)[number]["id"];
type CompanyPrefId = (typeof COMPANY_OPTIONS)[number]["id"];

const STEP_ICONS = {
  identity: UserRound,
  location: MapPinned,
  preferences: HeartHandshake,
  confirm: BadgeCheck,
} as const;

function ChoicePill({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold transition-all active:scale-95",
        selected
          ? "bg-[var(--cc-color-1)] text-white shadow-[0_10px_20px_-12px_rgba(2,88,51,0.9)]"
          : "bg-[var(--color-bg-elevated)] text-[var(--cc-color-1)] ring-1 ring-[var(--color-border-strong)] hover:ring-[var(--cc-color-3)]",
      ].join(" ")}
      aria-pressed={selected}
    >
      {selected ? <Check className="size-3.5" strokeWidth={3} /> : null}
      {label}
    </button>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[color-mix(in_srgb,var(--color-border)_50%,transparent)] py-3 last:border-0">
      <span className="text-[13px] text-[var(--color-fg-muted)]">{label}</span>
      <span className="max-w-[60%] text-right text-[14px] font-medium text-[var(--color-fg)]">
        {value}
      </span>
    </div>
  );
}

function personaLabel(persona: Persona | null) {
  const labels: Record<Persona, string> = {
    employee: "Employee",
    student: "Student",
    freelancer: "Freelancer",
    business_owner: "Business owner",
    other: "Other",
  };
  return persona ? labels[persona] : "—";
}

function OnboardingFlow() {
  const router = useRouter();
  const reduce = useReducedMotion();

  const [draft, setDraft] = useState<OnboardingDraft | null>(null);
  const [step, setStep] = useState<SharedOnboardingStep>("identity");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");

  const [identity, setIdentity] = useState<IdentityFormState>({
    fullName: "",
    phoneE164: "",
    persona: "employee",
    nic: "",
    employerName: "",
    designation: "",
    avatarUrl: null,
  });
  const [vehicle, setVehicle] = useState<CaptainVehicleFormState>({
    brand: "",
    model: "",
    color: "",
    registrationNumber: "",
    seatsAvailable: 3,
  });

  const [homeLocation, setHomeLocation] = useState<SelectedLocation | null>(
    null,
  );
  const [workLocation, setWorkLocation] = useState<SelectedLocation | null>(
    null,
  );
  const [stops, setStops] = useState<OnboardingViaStop[]>([]);
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklySchedule>(
    defaultWeeklySchedule,
  );
  const [monthWeeks, setMonthWeeks] = useState<number[]>([1, 2, 3, 4]);
  const [gender, setGender] = useState<GenderId | null>(null);
  const [companyAsDriver, setCompanyAsDriver] = useState<CompanyPrefId | null>(
    null,
  );
  const [companyAsRider, setCompanyAsRider] = useState<CompanyPrefId | null>(
    null,
  );
  const [consentsAccepted, setConsentsAccepted] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);

  const isCaptain = draft?.hasVehicle === true;

  // Pre-launch keeps the short 3-step join (then the welcome / countdown
  // window); the full review step + richer steps switch on at launch.
  const launch = useLaunchState();
  const preLaunch = launch.preLaunch;
  const sequence = useMemo(() => buildStepSequence(preLaunch), [preLaunch]);
  const hasConfirmStep = sequence.includes("confirm");
  const stepIndex = Math.max(0, sequence.indexOf(step));
  const progress = (stepIndex + 1) / sequence.length;
  const canBack = stepIndex > 0;
  const meta =
    preLaunch && step === "location"
      ? {
          title: "Your route & schedule",
          subtitle:
            "Set your start and end, then mark the days and times you travel.",
        }
      : STEP_META[step];

  useEffect(() => {
    void Promise.all([fetchOnboardingDraft(), getMe()])
      .then(([d, me]) => {
        if (me.setupCompleted && me.nextStep !== "product_onboarding") {
          router.replace(pathAfterAuth(me));
          return;
        }

        setDraft(d);
        setEmail(me.email);
        setConsentsAccepted(Boolean(me.consentsAccepted));
        if (me.consentsAccepted) {
          setAcceptTerms(true);
          setAcceptPrivacy(true);
        }

        const employer = readEmployerFromPrefs(d.commutePrefs);
        setIdentity({
          fullName: d.fullName ?? "",
          phoneE164: d.phoneE164 ?? "",
          persona: d.persona ?? "employee",
          nic: d.nic ?? me.nic ?? "",
          employerName: employer.employerName,
          designation: employer.designation,
          avatarUrl: d.avatarUrl ?? me.avatarUrl ?? null,
        });
        setVehicle(readCaptainVehicleFromDriverData(d.driverData));

        setHomeLocation(
          selectedFromDraft({
            label: d.homeArea,
            lat: d.homeLat,
            lng: d.homeLng,
          }),
        );
        setWorkLocation(
          selectedFromDraft({
            label: d.workArea,
            lat: d.workLat,
            lng: d.workLng,
          }),
        );
        const prefs = d.commutePrefs;
        if (Array.isArray(prefs?.routeStops)) {
          setStops(
            prefs.routeStops
              .filter(
                (s): s is string =>
                  typeof s === "string" && s.trim().length > 0,
              )
              .map((label) => {
                const match = searchLocalPlaces(label.trim(), 1)[0];
                return match
                  ? { label: match.label, lat: match.lat, lng: match.lng }
                  : { label: label.trim() };
              }),
          );
        }
        if (prefs?.weeklySchedule?.days?.length) {
          setWeeklySchedule({
            version: 1,
            days: prefs.weeklySchedule.days as WeeklySchedule["days"],
            completedAt: prefs.weeklySchedule.completedAt ?? null,
          });
        }
        const rawMonth = prefs?.monthWeeks;
        if (Array.isArray(rawMonth) && rawMonth.length) {
          setMonthWeeks(
            rawMonth.filter((n): n is number => typeof n === "number"),
          );
        }
        if (
          prefs?.gender === "male" ||
          prefs?.gender === "female" ||
          prefs?.gender === "other" ||
          prefs?.gender === "prefer_not"
        ) {
          setGender(prefs.gender);
        }
        if (
          prefs?.companyAsDriver === "all_male" ||
          prefs?.companyAsDriver === "all_female" ||
          prefs?.companyAsDriver === "mix"
        ) {
          setCompanyAsDriver(prefs.companyAsDriver);
        }
        if (
          prefs?.companyAsRider === "all_male" ||
          prefs?.companyAsRider === "all_female" ||
          prefs?.companyAsRider === "mix"
        ) {
          setCompanyAsRider(prefs.companyAsRider);
        }

        if (d.completed) {
          router.replace(pathAfterAuth(me));
          return;
        }

        const seq = buildStepSequence(preLaunch);
        const norm = normalizeOnboardingStep(d.step);
        setStep(seq.includes(norm) ? norm : seq[seq.length - 1]);
      })
      .catch(() => router.replace(routes.signIn));
  }, [router, preLaunch]);

  const persist = useCallback(async (patch: Record<string, unknown>) => {
    setSaving(true);
    setError(null);
    try {
      const next = await saveOnboardingDraft(patch);
      setDraft(next);
      if (typeof next.nic === "string") {
        setIdentity((prev) => ({ ...prev, nic: next.nic ?? prev.nic }));
      }
      return next;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t save.");
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  function buildCommutePrefs() {
    const fromPin =
      homeLocation &&
      typeof homeLocation.lat === "number" &&
      typeof homeLocation.lng === "number"
        ? nearestCity(homeLocation.lat, homeLocation.lng)
        : null;
    const cityId = fromPin?.id ?? draft?.commutePrefs?.cityId ?? "karachi";
    const cityName =
      fromPin?.name ?? draft?.commutePrefs?.cityName ?? "Karachi";
    return buildCommutePrefsPatch(draft?.commutePrefs, {
      routeStops: stops.map((s) => s.label),
      weeklySchedule: {
        ...weeklySchedule,
        completedAt: weeklySchedule.days.some((d) => d.enabled)
          ? (weeklySchedule.completedAt ?? new Date().toISOString())
          : null,
      },
      monthWeeks,
      gender: gender ?? undefined,
      companyAsDriver: companyAsDriver ?? undefined,
      companyAsRider: companyAsRider ?? undefined,
      employerName: identity.employerName,
      designation: identity.designation,
      cityId,
      cityName,
    });
  }

  function goTo(next: SharedOnboardingStep) {
    setStep(next);
    void persist({ step: next });
  }

  function goBack() {
    const prev = sequence[stepIndex - 1];
    if (prev) goTo(prev);
  }

  const homeArea = homeLocation?.label ?? "";
  const workArea = workLocation?.label ?? "";

  async function finish() {
    if (!draft) return;
    setSaving(true);
    setError(null);
    try {
      await persist(
        buildFinishPatch(draft, {
          homeArea,
          workArea,
          homeLat: homeLocation?.lat,
          homeLng: homeLocation?.lng,
          workLat: workLocation?.lat,
          workLng: workLocation?.lng,
          commutePrefs: buildCommutePrefs(),
          companyAsRider: companyAsRider ?? "mix",
          companyAsDriver: companyAsDriver ?? undefined,
          persona: identity.persona,
          nic: identity.nic,
          vehicle: isCaptain ? vehicle : null,
        }),
      );
      const me = await completeOnboarding();
      router.replace(pathAfterAuth(me));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t finish yet.");
      setSaving(false);
    }
  }

  const identityBlock = identityStepBlockReason(
    identity,
    consentsAccepted,
    acceptTerms,
    acceptPrivacy,
    isCaptain && !preLaunch,
    vehicle,
  );
  const identityValid = isIdentityStepValid(
    identity,
    consentsAccepted,
    acceptTerms,
    acceptPrivacy,
    isCaptain && !preLaunch,
    vehicle,
  );
  const preferencesValid =
    gender !== null &&
    companyAsRider !== null &&
    (preLaunch || !isCaptain || companyAsDriver !== null);
  const locationValid = isRouteLocationScheduleValid(
    homeArea,
    workArea,
    weeklySchedule,
    preLaunch,
    monthWeeks,
  );
  const locationHint = getRouteLocationScheduleValidationMessage(
    homeArea,
    workArea,
    weeklySchedule,
    preLaunch,
    monthWeeks,
  );

  if (!draft) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-[15px] text-[var(--color-fg-muted)]">Preparing…</p>
      </div>
    );
  }

  return (
    <OnboardingShell
      progress={progress}
      title={meta.title}
      subtitle={meta.subtitle}
      icon={STEP_ICONS[step]}
      stepLabel={`Step ${stepIndex + 1} of ${sequence.length}`}
      canBack={canBack}
      onBack={goBack}
      saving={saving}
      footer={
        step === "identity" ? (
          <>
            {!identityValid && identityBlock ? (
              <p
                className="mb-2 text-[13px] font-medium text-[var(--color-danger)]"
                role="status"
              >
                {identityBlock}
              </p>
            ) : null}
            <PrimaryContinue
              label="Continue"
              loading={saving}
              disabled={!identityValid}
              onClick={() => {
                void (async () => {
                  try {
                    if (!consentsAccepted) {
                      const me = await acceptConsents([
                        { code: "terms", version: "v1" },
                        { code: "privacy", version: "v1" },
                      ]);
                      setConsentsAccepted(Boolean(me.consentsAccepted));
                    }
                    const nextDraft = await persist(
                      buildIdentityPatch(
                        draft,
                        identity,
                        isCaptain ? vehicle : null,
                      ),
                    );
                    setDraft(nextDraft);
                    // Advance locally first so a secondary step-save failure
                    // cannot leave the user stuck on identity.
                    setStep("location");
                    void persist({ step: "location" }).catch(() => {
                      /* draft already has identity; step sync can retry */
                    });
                  } catch {
                    /* error set */
                  }
                })();
              }}
            />
          </>
        ) : step === "location" ? (
          <>
            {!locationValid && locationHint ? (
              <p
                className="mb-2 text-[13px] font-medium text-[var(--color-danger)]"
                role="status"
              >
                {locationHint}
              </p>
            ) : null}
            <PrimaryContinue
              label="Continue"
              loading={saving}
              disabled={!locationValid}
              onClick={() => {
                void (async () => {
                  try {
                    await persist(
                      buildLocationStepPatch({
                        homeArea,
                        workArea,
                        homeLat: homeLocation?.lat,
                        homeLng: homeLocation?.lng,
                        workLat: workLocation?.lat,
                        workLng: workLocation?.lng,
                        commutePrefs: buildCommutePrefs(),
                      }),
                    );
                    goTo("preferences");
                  } catch {
                    /* error set */
                  }
                })();
              }}
            />
          </>
        ) : step === "preferences" ? (
          <PrimaryContinue
            label={hasConfirmStep ? "Review" : "Finish setup"}
            loading={saving}
            disabled={!preferencesValid}
            onClick={() => {
              void (async () => {
                try {
                  await persist(
                    buildPreferencesPatch(draft, {
                      commutePrefs: buildCommutePrefs(),
                      companyAsRider: companyAsRider ?? "mix",
                      companyAsDriver: companyAsDriver ?? undefined,
                    }),
                  );
                  if (hasConfirmStep) goTo("confirm");
                  else await finish();
                } catch {
                  /* error set */
                }
              })();
            }}
          />
        ) : (
          <PrimaryContinue
            label="Finish setup"
            loading={saving}
            onClick={() => void finish()}
          />
        )
      }
    >
      {error ? (
        <p
          className="mb-3 rounded-[12px] bg-[color-mix(in_srgb,var(--color-danger)_8%,transparent)] px-3 py-2.5 text-[13px] font-medium text-[var(--color-danger)]"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={reduce ? false : { opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? undefined : { opacity: 0, x: -14 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-4"
        >
          {step === "identity" ? (
            <IdentityStep
              minimal={preLaunch}
              email={email}
              form={identity}
              onChange={(patch) =>
                setIdentity((prev) => ({ ...prev, ...patch }))
              }
              consentsAccepted={consentsAccepted}
              acceptTerms={acceptTerms}
              acceptPrivacy={acceptPrivacy}
              onAcceptTerms={setAcceptTerms}
              onAcceptPrivacy={setAcceptPrivacy}
              saving={saving}
              isCaptain={isCaptain}
              vehicle={vehicle}
              onVehicleChange={(patch) =>
                setVehicle((prev) => ({ ...prev, ...patch }))
              }
              onAvatarUploaded={(url) => {
                setIdentity((prev) => ({ ...prev, avatarUrl: url }));
                void persist({ avatarUrl: url });
              }}
              onUploadError={setError}
            />
          ) : null}

          {step === "location" ? (
            <RouteLocationScheduleStep
              preLaunch={preLaunch}
              homeLocation={homeLocation}
              workLocation={workLocation}
              stops={stops}
              weeklySchedule={weeklySchedule}
              monthWeeks={monthWeeks}
              onHomeChange={setHomeLocation}
              onWorkChange={setWorkLocation}
              onStopsChange={setStops}
              onWeeklyScheduleChange={setWeeklySchedule}
              onMonthWeeksChange={setMonthWeeks}
              showMonthWeeks={!preLaunch}
            />
          ) : null}

          {step === "preferences" ? (
            <>
              <aside className="rounded-[18px] border border-[color-mix(in_srgb,var(--color-brand)_22%,transparent)] bg-[color-mix(in_srgb,var(--color-brand)_8%,var(--color-bg))] px-4 py-3.5">
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--color-brand)] uppercase">
                  Comfort first. Always.
                </p>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--color-fg-secondary)]">
                  Tell us your gender and who you prefer to ride with as a
                  Circler{isCaptain ? " and Captain" : ""}.
                </p>
              </aside>

              <div>
                <p className="mb-2 text-[12px] font-semibold tracking-wider text-[var(--color-fg-muted)] uppercase">
                  Your gender
                </p>
                <div className="flex flex-wrap gap-2">
                  {GENDER_OPTIONS.map((opt) => (
                    <ChoicePill
                      key={opt.id}
                      label={opt.label}
                      selected={gender === opt.id}
                      onClick={() => setGender(opt.id)}
                    />
                  ))}
                </div>
              </div>

              {!preLaunch && isCaptain ? (
                <div>
                  <p className="mb-1 text-[12px] font-semibold tracking-wider text-[var(--color-fg-muted)] uppercase">
                    As a Captain you&apos;ll prefer
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {COMPANY_OPTIONS.map((opt) => (
                      <ChoicePill
                        key={`driver-${opt.id}`}
                        label={opt.label}
                        selected={companyAsDriver === opt.id}
                        onClick={() => setCompanyAsDriver(opt.id)}
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              <div>
                <p className="mb-1 text-[12px] font-semibold tracking-wider text-[var(--color-fg-muted)] uppercase">
                  As a Circler you&apos;ll prefer
                </p>
                <div className="flex flex-wrap gap-2">
                  {COMPANY_OPTIONS.map((opt) => (
                    <ChoicePill
                      key={`rider-${opt.id}`}
                      label={opt.label}
                      selected={companyAsRider === opt.id}
                      onClick={() => setCompanyAsRider(opt.id)}
                    />
                  ))}
                </div>
              </div>
            </>
          ) : null}

          {step === "confirm" ? (
            <div className="rounded-[20px] bg-[var(--color-bg-elevated)] px-5 py-2 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
              <SummaryRow
                label="Name"
                value={identity.fullName.trim() || "—"}
              />
              <SummaryRow label="Email" value={email.trim() || "—"} />
              <SummaryRow
                label="Number"
                value={identity.phoneE164.trim() || "—"}
              />
              <SummaryRow label="CNIC" value={identity.nic.trim() || "—"} />
              <SummaryRow
                label="Profile type"
                value={personaLabel(identity.persona)}
              />
              <SummaryRow
                label="Office / company"
                value={identity.employerName.trim() || "—"}
              />
              <SummaryRow
                label="Designation"
                value={identity.designation.trim() || "—"}
              />
              {isCaptain ? (
                <>
                  <SummaryRow
                    label="Vehicle"
                    value={
                      vehicle.brand && vehicle.model
                        ? `${vehicle.brand} ${vehicle.model}`
                        : "—"
                    }
                  />
                  <SummaryRow
                    label="Registration"
                    value={vehicle.registrationNumber.trim() || "—"}
                  />
                </>
              ) : null}
              <SummaryRow
                label="Route"
                value={homeArea && workArea ? `${homeArea} → ${workArea}` : "—"}
              />
              <SummaryRow
                label="Stops"
                value={
                  stops.length ? stops.map((s) => s.label).join(" · ") : "None"
                }
              />
              <SummaryRow
                label="Week"
                value={formatScheduleSummary(weeklySchedule)}
              />
              <SummaryRow
                label="Gender"
                value={
                  GENDER_OPTIONS.find((o) => o.id === gender)?.label ?? "—"
                }
              />
              <SummaryRow
                label="As Circler"
                value={
                  COMPANY_OPTIONS.find((o) => o.id === companyAsRider)?.label ??
                  "—"
                }
              />
              {isCaptain ? (
                <SummaryRow
                  label="As Captain"
                  value={
                    COMPANY_OPTIONS.find((o) => o.id === companyAsDriver)
                      ?.label ?? "—"
                  }
                />
              ) : null}
            </div>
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
