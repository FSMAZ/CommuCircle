"use client";

import { CalendarDays } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { routes } from "@/constants/routes";
import { AuthGate } from "@/features/auth/auth-gate";
import { pathAfterAuth } from "@/features/auth/session";
import { pathAfterOnboardingComplete } from "@/features/launch/launch-routing";
import {
  fetchOnboardingDraft,
  saveOnboardingDraft,
} from "@/features/onboarding/api";
import type { OnboardingViaStop } from "@/features/onboarding/onboarding-route-map";
import {
  buildCommutePrefsPatch,
  buildLocationStepPatch,
} from "@/features/onboarding/onboarding-payload";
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
  completeWeeklySchedule,
  fetchWeeklySchedule,
  saveWeeklySchedule,
} from "@/features/schedule/weekly-schedule-api";
import { WeeklyScheduleEditor } from "@/features/schedule/weekly-schedule-editor";
import {
  defaultWeeklySchedule,
  validateWeeklyScheduleClient,
  type WeeklyDayEntry,
  type WeeklySchedule,
} from "@/features/schedule/weekly-schedule.types";
import { useLaunchState } from "@/hooks/use-launch-state";
import { ApiError } from "@/services/api/client";

type WeeklySchedulePageProps = {
  /** Required onboarding step vs profile edit */
  mode: "onboarding" | "edit";
};

function WeeklyScheduleFlow({ mode }: WeeklySchedulePageProps) {
  const router = useRouter();
  const launch = useLaunchState();
  const preLaunch = launch.preLaunch;

  const [days, setDays] = useState<WeeklyDayEntry[]>(
    defaultWeeklySchedule().days,
  );
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklySchedule>(
    defaultWeeklySchedule(),
  );
  const [homeLocation, setHomeLocation] = useState<SelectedLocation | null>(
    null,
  );
  const [workLocation, setWorkLocation] = useState<SelectedLocation | null>(
    null,
  );
  const [stops, setStops] = useState<OnboardingViaStop[]>([]);
  const [commutePrefsBase, setCommutePrefsBase] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [monthWeeks, setMonthWeeks] = useState<number[]>([1, 2, 3, 4]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [alreadyCompleted, setAlreadyCompleted] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [scheduleRes, draft] = await Promise.all([
        fetchWeeklySchedule(),
        mode === "onboarding" ? fetchOnboardingDraft() : Promise.resolve(null),
      ]);
      setDays(scheduleRes.schedule.days);
      setWeeklySchedule(scheduleRes.schedule);
      setAlreadyCompleted(scheduleRes.completed);

      if (draft) {
        setCommutePrefsBase(
          (draft.commutePrefs ?? {}) as Record<string, unknown>,
        );
        setHomeLocation(
          selectedFromDraft({
            label: draft.homeArea,
            lat: draft.homeLat,
            lng: draft.homeLng,
          }),
        );
        setWorkLocation(
          selectedFromDraft({
            label: draft.workArea,
            lat: draft.workLat,
            lng: draft.workLng,
          }),
        );
        const prefs = draft.commutePrefs;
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
          setDays(prefs.weeklySchedule.days as WeeklyDayEntry[]);
        }
        const rawMonth = prefs?.monthWeeks;
        if (Array.isArray(rawMonth) && rawMonth.length) {
          setMonthWeeks(
            rawMonth.filter((n): n is number => typeof n === "number"),
          );
        }
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Couldn’t load schedule.",
      );
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setDays(weeklySchedule.days);
  }, [weeklySchedule.days]);

  const homeArea = homeLocation?.label ?? "";
  const workArea = workLocation?.label ?? "";

  const scheduleDays = weeklySchedule.days;

  const routeValid =
    mode !== "onboarding" ||
    isRouteLocationScheduleValid(
      homeArea,
      workArea,
      weeklySchedule,
      preLaunch,
      monthWeeks,
    );

  const routeHint =
    mode === "onboarding"
      ? getRouteLocationScheduleValidationMessage(
          homeArea,
          workArea,
          weeklySchedule,
          preLaunch,
          monthWeeks,
        )
      : null;

  const validationError = validateWeeklyScheduleClient(
    { version: 1, days: scheduleDays },
    mode === "onboarding",
  );

  function buildCommutePrefs() {
    const base = (commutePrefsBase ?? {}) as { monthWeeks?: number[] };
    return buildCommutePrefsPatch(commutePrefsBase, {
      routeStops: stops.map((s) => s.label),
      weeklySchedule: {
        ...weeklySchedule,
        days,
        completedAt: days.some((d) => d.enabled)
          ? (weeklySchedule.completedAt ?? new Date().toISOString())
          : null,
      },
      monthWeeks:
        monthWeeks.length > 0
          ? monthWeeks
          : Array.isArray(base.monthWeeks) && base.monthWeeks.length
            ? base.monthWeeks
            : [1, 2, 3, 4],
    });
  }

  async function persistRoute() {
    if (mode !== "onboarding") return;
    await saveOnboardingDraft(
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
  }

  async function handleSaveDraft() {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      if (mode === "onboarding") await persistRoute();
      await saveWeeklySchedule(days);
      setSuccess("Schedule saved.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Couldn’t save schedule.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleComplete() {
    const clientError = validateWeeklyScheduleClient(
      { version: 1, days: scheduleDays },
      true,
    );
    if (clientError) {
      setError(clientError);
      return;
    }
    if (mode === "onboarding" && !routeValid) {
      setError("Add your start, end, and at least one travel day.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      if (mode === "onboarding") await persistRoute();
      const me = await completeWeeklySchedule(scheduleDays);
      if (mode === "onboarding") {
        router.replace(
          me.nextStep === "none"
            ? pathAfterOnboardingComplete(me)
            : pathAfterAuth(me),
        );
        return;
      }
      setSuccess("Weekly schedule updated.");
      setAlreadyCompleted(true);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Couldn’t save schedule.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-[15px] text-[var(--color-fg-muted)]">
          Loading schedule…
        </p>
      </div>
    );
  }

  return (
    <OnboardingShell
      icon={CalendarDays}
      progress={mode === "onboarding" ? 0.85 : 1}
      stepLabel={mode === "onboarding" ? "Route & schedule" : undefined}
      title={
        mode === "onboarding" ? "Your route & schedule" : "Your weekly rhythm"
      }
      subtitle={
        mode === "onboarding"
          ? "Set your start and end, add stops if needed, then pick the days and times you travel."
          : "Pick the days you travel and when you usually leave and return."
      }
      canBack={mode === "edit"}
      onBack={() => router.back()}
      saving={saving}
      footer={
        <div className="flex flex-col gap-2">
          {mode === "edit" ? (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveDraft()}
              className="min-h-11 text-center text-[13px] font-medium text-[var(--color-brand)] disabled:opacity-50"
            >
              Save draft
            </button>
          ) : null}
          {!routeValid && routeHint ? (
            <p className="mb-1 text-[12px] text-[var(--color-fg-muted)]">
              {routeHint}
            </p>
          ) : null}
          <PrimaryContinue
            label={
              mode === "onboarding"
                ? alreadyCompleted
                  ? "Continue"
                  : "Save & continue"
                : "Update schedule"
            }
            loading={saving}
            disabled={
              (Boolean(validationError) && mode === "onboarding") ||
              (mode === "onboarding" && !routeValid)
            }
            onClick={() => void handleComplete()}
          />
          {mode === "edit" ? (
            <button
              type="button"
              className="min-h-11 text-center text-[13px] text-[var(--color-fg-muted)]"
              onClick={() => router.push(routes.riderProfile)}
            >
              Back to profile
            </button>
          ) : null}
        </div>
      }
    >
      {error ? (
        <p className="mb-3 text-[13px] text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="mb-3 text-[13px] text-[var(--color-brand)]" role="status">
          {success}
        </p>
      ) : null}
      {validationError && mode === "onboarding" ? (
        <p className="mb-3 text-[12px] text-[var(--color-fg-muted)]">
          {validationError}
        </p>
      ) : null}

      {mode === "onboarding" ? (
        <div className="mb-6 flex flex-col gap-4">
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
        </div>
      ) : (
        <WeeklyScheduleEditor
          days={days}
          onChange={setDays}
          disabled={saving}
        />
      )}
    </OnboardingShell>
  );
}

export function WeeklyScheduleOnboardingPage() {
  return (
    <AuthGate expectStep="weekly_schedule">
      <WeeklyScheduleFlow mode="onboarding" />
    </AuthGate>
  );
}

export function WeeklyScheduleEditPage() {
  return (
    <AuthGate>
      <WeeklyScheduleFlow mode="edit" />
    </AuthGate>
  );
}
