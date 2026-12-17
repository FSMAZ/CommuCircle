"use client";

import { Loader2, MapPin, Navigation, Plus, Search, X } from "lucide-react";
import {
  useCallback,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";

import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
import {
  OnboardingRouteMap,
  type OnboardingViaStop,
} from "@/features/onboarding/onboarding-route-map";
import {
  deviceLocationErrorMessage,
  requestDeviceLocation,
  reverseGeocodePlace,
  searchLocalPlaces,
  searchRemotePlaces,
  type DeviceLocationFailure,
} from "@/features/location/location-utils";
import { LocationSelector } from "@/features/location/location-selector";
import type { SelectedLocation } from "@/features/location/types";
import { nearestCity } from "@/features/onboarding/pakistan-geo";
import {
  WEEK_DAY_IDS,
  WEEK_DAY_META,
  type WeekDayId,
  type WeeklySchedule,
} from "@/features/schedule/weekly-schedule.types";

const MONTH_WEEK_OPTIONS = [
  { id: 1, label: "Week 1" },
  { id: 2, label: "Week 2" },
  { id: 3, label: "Week 3" },
  { id: 4, label: "Week 4" },
] as const;

export type MapPickTarget =
  { kind: "start" } | { kind: "end" } | { kind: "stop" };

type RouteLocationScheduleStepProps = {
  preLaunch?: boolean;
  homeLocation: SelectedLocation | null;
  workLocation: SelectedLocation | null;
  stops: OnboardingViaStop[];
  weeklySchedule: WeeklySchedule;
  monthWeeks?: number[];
  onHomeChange: (value: SelectedLocation | null) => void;
  onWorkChange: (value: SelectedLocation | null) => void;
  onStopsChange: Dispatch<SetStateAction<OnboardingViaStop[]>>;
  onWeeklyScheduleChange: (schedule: WeeklySchedule) => void;
  onMonthWeeksChange?: (weeks: number[]) => void;
  showMonthWeeks?: boolean;
};

function RoutePickActions({
  target,
  pickTarget,
  locating,
  onToggleMapPick,
  onUseLiveLocation,
}: {
  target: MapPickTarget;
  pickTarget: MapPickTarget | null;
  locating: boolean;
  onToggleMapPick: () => void;
  onUseLiveLocation: () => void;
}) {
  const picking =
    pickTarget?.kind === target.kind &&
    (target.kind !== "stop" || pickTarget.kind === "stop");
  const noun =
    target.kind === "start" ? "start" : target.kind === "end" ? "end" : "stop";

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={onToggleMapPick}
        className={[
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition",
          picking
            ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
            : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]",
        ].join(" ")}
      >
        <MapPin className="size-3.5" />
        {picking ? "Close map" : `Open map for ${noun}`}
      </button>
      <button
        type="button"
        disabled={locating}
        onClick={onUseLiveLocation}
        className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--color-brand)_10%,var(--color-bg))] px-3 py-1.5 text-[12px] font-semibold text-[var(--color-brand)] transition hover:bg-[color-mix(in_srgb,var(--color-brand)_16%,var(--color-bg))] disabled:opacity-50"
      >
        {locating ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Navigation className="size-3.5" />
        )}
        {locating ? "Getting location…" : "Use my live location"}
      </button>
    </div>
  );
}

export function RouteLocationScheduleStep({
  preLaunch = false,
  homeLocation,
  workLocation,
  stops,
  weeklySchedule,
  monthWeeks = [1, 2, 3, 4],
  onHomeChange,
  onWorkChange,
  onStopsChange,
  onWeeklyScheduleChange,
  onMonthWeeksChange,
  showMonthWeeks = !preLaunch,
}: RouteLocationScheduleStepProps) {
  const [stopDraft, setStopDraft] = useState("");
  const [pickTarget, setPickTarget] = useState<MapPickTarget | null>(null);
  const [locatingTarget, setLocatingTarget] = useState<MapPickTarget | null>(
    null,
  );
  const [locationError, setLocationError] = useState<string | null>(null);

  const enabledDays = weeklySchedule.days.filter((d) => d.enabled);
  const sharedDeparture =
    enabledDays[0]?.departureTime ??
    weeklySchedule.days.find((d) => d.day === "Mon")?.departureTime ??
    "08:00";
  const sharedReturn =
    enabledDays[0]?.returnTime ??
    weeklySchedule.days.find((d) => d.day === "Mon")?.returnTime ??
    "18:00";

  const cityId =
    homeLocation &&
    typeof homeLocation.lat === "number" &&
    typeof homeLocation.lng === "number"
      ? (nearestCity(homeLocation.lat, homeLocation.lng)?.id ?? "karachi")
      : "karachi";

  function addStop() {
    const value = stopDraft.trim();
    if (value.length < 2) return;
    if (stops.some((s) => s.label.toLowerCase() === value.toLowerCase())) {
      setStopDraft("");
      return;
    }
    const match = searchLocalPlaces(value, 1, { cityId })[0];
    const entry: OnboardingViaStop = match
      ? { label: match.label, lat: match.lat, lng: match.lng }
      : { label: value };
    onStopsChange((prev) => [...prev, entry]);
    setStopDraft("");

    if (!match) {
      void searchRemotePlaces(value, 1, { cityId }).then((remote) => {
        const hit = remote?.[0];
        if (!hit) return;
        onStopsChange((prev) =>
          prev.map((s) =>
            s.label === value && s.lat == null
              ? { label: hit.label, lat: hit.lat, lng: hit.lng }
              : s,
          ),
        );
      });
    }
  }

  function toggleWeekDay(dayId: WeekDayId) {
    onWeeklyScheduleChange({
      ...weeklySchedule,
      days: weeklySchedule.days.map((d) =>
        d.day === dayId ? { ...d, enabled: !d.enabled } : d,
      ),
    });
  }

  function setSharedDeparture(time: string) {
    onWeeklyScheduleChange({
      ...weeklySchedule,
      days: weeklySchedule.days.map((d) =>
        d.enabled ? { ...d, departureTime: time } : d,
      ),
    });
  }

  function setSharedReturn(time: string) {
    onWeeklyScheduleChange({
      ...weeklySchedule,
      days: weeklySchedule.days.map((d) =>
        d.enabled ? { ...d, returnTime: time || null } : d,
      ),
    });
  }

  function toggleMonthWeek(id: number) {
    if (!onMonthWeeksChange) return;
    onMonthWeeksChange(
      monthWeeks.includes(id)
        ? monthWeeks.filter((w) => w !== id)
        : [...monthWeeks, id].sort(),
    );
  }

  const applyCoords = useCallback(
    (
      target: MapPickTarget,
      lat: number,
      lng: number,
      source: SelectedLocation["source"],
      fallbackLabel: string,
    ) => {
      const selected: SelectedLocation = {
        label: fallbackLabel,
        lat,
        lng,
        source,
      };
      if (target.kind === "start") onHomeChange(selected);
      else if (target.kind === "end") onWorkChange(selected);
      else onStopsChange((prev) => [...prev, selected]);
      setPickTarget(null);

      void reverseGeocodePlace(lat, lng).then((place) => {
        if (!place?.label) return;
        const named: SelectedLocation = { ...selected, label: place.label };
        if (target.kind === "start") onHomeChange(named);
        else if (target.kind === "end") onWorkChange(named);
        else {
          onStopsChange((prev) =>
            prev.map((stop) =>
              stop.lat === lat &&
              stop.lng === lng &&
              stop.label === fallbackLabel
                ? { ...stop, label: place.label }
                : stop,
            ),
          );
        }
      });
    },
    [onHomeChange, onStopsChange, onWorkChange],
  );

  const applyMapPick = useCallback(
    (lat: number, lng: number) => {
      if (!pickTarget) return;
      applyCoords(pickTarget, lat, lng, "map", "Selected on map");
    },
    [applyCoords, pickTarget],
  );

  const applyLiveLocation = useCallback(
    async (target: MapPickTarget) => {
      setLocatingTarget(target);
      setLocationError(null);
      setPickTarget(null);
      try {
        const { lat, lng } = await requestDeviceLocation();
        applyCoords(target, lat, lng, "gps", "My current location");
      } catch (err) {
        const code = (err instanceof Error ? err.message : "unavailable") as
          DeviceLocationFailure | string;
        const known: DeviceLocationFailure[] = [
          "unsupported",
          "denied",
          "unavailable",
          "timeout",
        ];
        setLocationError(
          deviceLocationErrorMessage(
            known.includes(code as DeviceLocationFailure)
              ? (code as DeviceLocationFailure)
              : "unavailable",
          ),
        );
      } finally {
        setLocatingTarget(null);
      }
    },
    [applyCoords],
  );

  function pickLabel(target: MapPickTarget) {
    if (target.kind === "start") return "start";
    if (target.kind === "end") return "end";
    return "stop";
  }

  return (
    <>
      <aside className="rounded-[18px] border border-[color-mix(in_srgb,var(--color-brand)_22%,transparent)] bg-[color-mix(in_srgb,var(--color-brand)_8%,var(--color-bg))] px-4 py-3.5">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--color-brand)] uppercase">
          Your corridor. Your rhythm.
        </p>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--color-fg-secondary)]">
          Set your start, end, and optional stops, then choose the days and
          times you travel.
        </p>
        <ul className="mt-3 flex flex-col gap-1.5 text-[12px] text-[var(--color-fg-muted)]">
          <li className="flex items-center gap-2">
            <Search className="size-3.5 shrink-0 text-[var(--color-brand)]" />
            Search by area or landmark
          </li>
          <li className="flex items-center gap-2">
            <MapPin className="size-3.5 shrink-0 text-[var(--color-brand)]" />
            Tap the map to drop a pin
          </li>
          <li className="flex items-center gap-2">
            <Navigation className="size-3.5 shrink-0 text-[var(--color-brand)]" />
            Use your live location (GPS)
          </li>
        </ul>
      </aside>

      {locationError ? (
        <p className="text-[13px] text-[var(--color-danger)]" role="alert">
          {locationError}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <LocationSelector
          id="start"
          label="Start location"
          autoFocus
          hideMap
          cityId={cityId}
          value={homeLocation}
          onChange={onHomeChange}
          placeholder="Search or pick on map, e.g. Malir Cantt Check Post 6"
        />
        <RoutePickActions
          target={{ kind: "start" }}
          pickTarget={pickTarget}
          locating={locatingTarget?.kind === "start"}
          onToggleMapPick={() =>
            setPickTarget((prev) =>
              prev?.kind === "start" ? null : { kind: "start" },
            )
          }
          onUseLiveLocation={() => void applyLiveLocation({ kind: "start" })}
        />
      </div>

      <div className="flex flex-col gap-2">
        <LocationSelector
          id="end"
          label="End location"
          hideMap
          cityId={cityId}
          value={workLocation}
          onChange={onWorkChange}
          placeholder="Search or pick on map, e.g. Jail Chowrangi"
        />
        <RoutePickActions
          target={{ kind: "end" }}
          pickTarget={pickTarget}
          locating={locatingTarget?.kind === "end"}
          onToggleMapPick={() =>
            setPickTarget((prev) =>
              prev?.kind === "end" ? null : { kind: "end" },
            )
          }
          onUseLiveLocation={() => void applyLiveLocation({ kind: "end" })}
        />
      </div>

      <div className="flex flex-col gap-2">
        <AuthLabel htmlFor="stop">Stops along the way</AuthLabel>
        {stops.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {stops.map((stop, index) => (
              <li
                key={`${stop.label}-${index}`}
                className="flex items-center justify-between gap-3 rounded-[14px] bg-[var(--color-bg-elevated)] px-3.5 py-2.5 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
              >
                <span className="text-[14px] text-[var(--color-fg)]">
                  {stop.label}
                  {stop.lat == null ? (
                    <span className="ml-1.5 text-[11px] text-[var(--color-fg-muted)]">
                      (text only)
                    </span>
                  ) : null}
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${stop.label}`}
                  onClick={() =>
                    onStopsChange(stops.filter((_, i) => i !== index))
                  }
                  className="flex size-8 items-center justify-center rounded-full text-[var(--color-fg-muted)] transition hover:bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] hover:text-[var(--color-fg)]"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex gap-2">
          <AuthInput
            id="stop"
            value={stopDraft}
            onChange={(e) => setStopDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addStop();
              }
            }}
            placeholder="Search a stop, e.g. FTC"
            className="flex-1"
          />
          <button
            type="button"
            onClick={addStop}
            disabled={stopDraft.trim().length < 2}
            className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-full bg-[var(--color-brand)] px-4 text-[13px] font-semibold text-[var(--color-on-brand)] transition disabled:opacity-40"
          >
            <Plus className="size-4" />
            Add
          </button>
        </div>
        <RoutePickActions
          target={{ kind: "stop" }}
          pickTarget={pickTarget}
          locating={locatingTarget?.kind === "stop"}
          onToggleMapPick={() =>
            setPickTarget((prev) =>
              prev?.kind === "stop" ? null : { kind: "stop" },
            )
          }
          onUseLiveLocation={() => void applyLiveLocation({ kind: "stop" })}
        />
      </div>

      <OnboardingRouteMap
        home={homeLocation}
        work={workLocation}
        vias={stops}
        mapPickEnabled={Boolean(pickTarget)}
        onMapPick={applyMapPick}
        onCancelPick={() => setPickTarget(null)}
        pickHint={
          pickTarget
            ? `Tap the map to set your ${pickLabel(pickTarget)} point`
            : undefined
        }
      />

      <div className="border-t border-[color-mix(in_srgb,var(--color-border)_70%,transparent)] pt-4">
        <p className="text-[12px] font-semibold tracking-wider text-[var(--color-fg-muted)] uppercase">
          Weekly schedule
        </p>
        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {WEEK_DAY_IDS.map((dayId) => {
            const entry = weeklySchedule.days.find((d) => d.day === dayId);
            const on = entry?.enabled ?? false;
            return (
              <button
                key={dayId}
                type="button"
                onClick={() => toggleWeekDay(dayId)}
                className={[
                  "flex min-h-[48px] flex-col items-center justify-center rounded-xl text-center transition",
                  on
                    ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                    : "bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] text-[var(--color-fg-muted)]",
                ].join(" ")}
                aria-pressed={on}
              >
                <span className="text-[11px] font-semibold uppercase">
                  {WEEK_DAY_META[dayId].short}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <AuthLabel htmlFor="leave">Leave around</AuthLabel>
            <AuthInput
              id="leave"
              type="time"
              value={sharedDeparture}
              onChange={(e) => setSharedDeparture(e.target.value)}
            />
          </div>
          <div>
            <AuthLabel htmlFor="return">Return around</AuthLabel>
            <AuthInput
              id="return"
              type="time"
              value={sharedReturn ?? ""}
              onChange={(e) => setSharedReturn(e.target.value)}
            />
          </div>
        </div>
      </div>

      {showMonthWeeks && onMonthWeeksChange ? (
        <div className="border-t border-[color-mix(in_srgb,var(--color-border)_70%,transparent)] pt-4">
          <p className="text-[12px] font-semibold tracking-wider text-[var(--color-fg-muted)] uppercase">
            Month schedule
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {MONTH_WEEK_OPTIONS.map((opt) => {
              const on = monthWeeks.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleMonthWeek(opt.id)}
                  className={[
                    "rounded-[14px] px-3 py-3 text-left text-[14px] font-medium transition",
                    on
                      ? "bg-[color-mix(in_srgb,var(--color-brand)_12%,var(--color-bg))] text-[var(--color-fg)] shadow-[0_0_0_1.5px_var(--color-brand)]"
                      : "bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] text-[var(--color-fg-muted)]",
                  ].join(" ")}
                  aria-pressed={on}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </>
  );
}

/** Client validation for route + schedule step. */
export function isRouteLocationScheduleValid(
  homeLabel: string,
  workLabel: string,
  weeklySchedule: WeeklySchedule,
  preLaunch: boolean,
  monthWeeks: number[],
): boolean {
  return (
    getRouteLocationScheduleValidationMessage(
      homeLabel,
      workLabel,
      weeklySchedule,
      preLaunch,
      monthWeeks,
    ) === null
  );
}

/** Human-readable hint when Continue / Next is disabled. */
export function getRouteLocationScheduleValidationMessage(
  homeLabel: string,
  workLabel: string,
  weeklySchedule: WeeklySchedule,
  preLaunch: boolean,
  monthWeeks: number[],
): string | null {
  if (homeLabel.trim().length < 2) {
    return "Add your start location (search, map pin, or live location).";
  }
  if (workLabel.trim().length < 2) {
    return "Add your end location (search, map pin, or live location).";
  }
  const enabledDays = weeklySchedule.days.filter((d) => d.enabled);
  if (enabledDays.length === 0) {
    return "Select at least one day in your weekly schedule.";
  }
  if (!preLaunch && monthWeeks.length === 0) {
    return "Pick at least one week of the month you travel.";
  }
  return null;
}
