"use client";

import { Button } from "@commucircle/ui";
import { Camera, LogOut, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { routes } from "@/constants/routes";
import { PAYMENT_METHODS, ROLE, type PaymentMethodId } from "@/constants/roles";
import { getMe, logoutAccount, patchMe } from "@/features/auth/api";
import {
  fetchDetailsSetup,
  saveDetailsSetup,
  uploadSetupImage,
  type DetailsSetupDraft,
} from "@/features/details-setup/details-setup-api";
import {
  fetchOnboardingDraft,
  saveOnboardingDraft,
} from "@/features/onboarding/api";
import type { OnboardingDraft, Persona } from "@/features/onboarding/types";
import { formatScheduleSummary } from "@/features/schedule/weekly-schedule.types";
import type { WeeklySchedule } from "@/features/schedule/weekly-schedule.types";
import {
  fetchUnifiedProfile,
  patchUnifiedProfile,
  type UnifiedProfile,
} from "@/features/profile/profile-api";
import { ProfileCompletionBanner } from "@/features/profile/profile-completion-banner";
import { mediaUrl } from "@/lib/media-url";
import { ApiError } from "@/services/api/client";
import type { MeResponse } from "@/types/api";

const PERSONAS: Array<{ id: Persona; label: string }> = [
  { id: "employee", label: "Employee" },
  { id: "student", label: "Student" },
  { id: "freelancer", label: "Freelancer" },
  { id: "business_owner", label: "Business owner" },
  { id: "other", label: "Other" },
];

const fieldClass =
  "h-12 w-full rounded-[14px] bg-[var(--color-bg-elevated)] ring-1 ring-[var(--color-border)] px-3.5 text-[15px] text-[var(--color-fg)] outline-none focus:ring-2 focus:ring-[var(--cc-color-3)]";

const labelClass =
  "mb-1.5 block text-[12px] font-semibold text-[var(--color-fg-muted)]";

type MemberProfilePanelProps = {
  /** Prefer auto from hasVehicle; role kept for legacy callers. */
  role?: "rider" | "driver" | "circler" | "captain";
  extras?: ReactNode;
  onSaved?: () => void;
};

export function MemberProfilePanel({
  role,
  extras,
  onSaved,
}: MemberProfilePanelProps) {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [profile, setProfile] = useState<UnifiedProfile | null>(null);
  const [draft, setDraft] = useState<OnboardingDraft | null>(null);
  const [details, setDetails] = useState<DetailsSetupDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState("");
  const [homeArea, setHomeArea] = useState("");
  const [workArea, setWorkArea] = useState("");
  const [persona, setPersona] = useState<Persona | null>(null);
  const [nic, setNic] = useState("");
  const [employerName, setEmployerName] = useState("");
  const [designation, setDesignation] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [pickupArea, setPickupArea] = useState("");
  const [dropoffArea, setDropoffArea] = useState("");
  const [departAfter, setDepartAfter] = useState("08:00");
  const [departBefore, setDepartBefore] = useState("09:30");
  const [preferQuiet, setPreferQuiet] = useState(false);
  const [womenPreferred, setWomenPreferred] = useState(false);
  const [flexiblePickup, setFlexiblePickup] = useState(true);
  const [maxWalkMinutes, setMaxWalkMinutes] = useState(8);
  const [payMethod, setPayMethod] = useState<PaymentMethodId>("cash");
  const [easypaisa, setEasypaisa] = useState("");
  const [jazzcash, setJazzcash] = useState("");

  const isCaptain =
    role === "driver" || role === "captain" || me?.hasVehicle === true;

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [meRes, onboarding, unified] = await Promise.all([
        getMe(),
        fetchOnboardingDraft(),
        fetchUnifiedProfile(),
      ]);
      setMe(meRes);
      setProfile(unified);
      setDraft(onboarding);
      setDisplayName(
        unified.displayName || onboarding.fullName || meRes.displayName || "",
      );
      setHomeArea(unified.homeArea ?? onboarding.homeArea ?? "");
      setWorkArea(unified.workArea ?? onboarding.workArea ?? "");
      setPersona(unified.persona ?? onboarding.persona);
      setAvatarUrl(
        unified.avatarUrl ?? onboarding.avatarUrl ?? meRes.avatarUrl ?? null,
      );
      setNic(unified.nic ?? meRes.nic ?? "");
      setEmployerName(unified.employerName ?? "");
      setDesignation(unified.designation ?? "");

      const prefs = onboarding.paymentPrefs;
      if (prefs?.method) setPayMethod(prefs.method);
      setEasypaisa(prefs?.easypaisa ?? "");
      setJazzcash(prefs?.jazzcash ?? "");

      const detailsDraft = await fetchDetailsSetup().catch(() => null);
      setDetails(detailsDraft);
      const riderData = (unified.riderData ?? {}) as {
        pickupArea?: string;
        dropoffArea?: string;
        travelTime?: { departAfter?: string; departBefore?: string };
        preferences?: {
          preferQuiet?: boolean;
          womenPreferred?: boolean;
          flexiblePickup?: boolean;
          maxWalkMinutes?: number;
        };
      };
      setPickupArea(riderData.pickupArea || unified.homeArea || "");
      setDropoffArea(riderData.dropoffArea || unified.workArea || "");
      setDepartAfter(riderData.travelTime?.departAfter ?? "08:00");
      setDepartBefore(riderData.travelTime?.departBefore ?? "09:30");
      setPreferQuiet(Boolean(riderData.preferences?.preferQuiet));
      setWomenPreferred(Boolean(riderData.preferences?.womenPreferred));
      setFlexiblePickup(riderData.preferences?.flexiblePickup !== false);
      setMaxWalkMinutes(riderData.preferences?.maxWalkMinutes ?? 8);
      if (detailsDraft?.nic) setNic(detailsDraft.nic);
      if (detailsDraft?.avatarUrl) setAvatarUrl(detailsDraft.avatarUrl);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Couldn’t load profile.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function onAvatar(file: File | null) {
    if (!file) return;
    setError(null);
    try {
      const { url } = await uploadSetupImage(file);
      setAvatarUrl(url);
      await saveOnboardingDraft({ avatarUrl: url });
      await saveDetailsSetup({ avatarUrl: url }).catch(() => undefined);
      setFlash("Photo updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Photo upload failed.");
    }
  }

  async function onSave() {
    setSaving(true);
    setError(null);
    setFlash(null);
    try {
      const name = displayName.trim();
      if (name.length < 2) {
        throw new Error("Enter your full name (at least 2 characters).");
      }
      await patchMe(name);
      const updated = await patchUnifiedProfile({
        displayName: name,
        ...(homeArea.trim() ? { homeArea: homeArea.trim() } : {}),
        ...(workArea.trim() ? { workArea: workArea.trim() } : {}),
        ...(persona ? { persona } : {}),
        ...(avatarUrl ? { avatarUrl } : {}),
        ...(nic.trim().length >= 5 ? { nic: nic.trim() } : {}),
        ...(employerName.trim() ? { employerName: employerName.trim() } : {}),
        ...(designation.trim() ? { designation: designation.trim() } : {}),
        paymentPrefs: {
          method: payMethod,
          easypaisa: easypaisa.trim() || undefined,
          jazzcash: jazzcash.trim() || undefined,
        },
        riderData: {
          commuteRoute: {
            from: homeArea.trim() || pickupArea.trim(),
            to: workArea.trim() || dropoffArea.trim(),
          },
          pickupArea: pickupArea.trim() || homeArea.trim(),
          dropoffArea: dropoffArea.trim() || workArea.trim(),
          travelTime: {
            departAfter,
            departBefore,
          },
          preferences: {
            preferQuiet,
            womenPreferred,
            flexiblePickup,
            maxWalkMinutes,
          },
        },
      });
      setProfile(updated);

      await saveOnboardingDraft({
        fullName: name,
        ...(homeArea.trim() ? { homeArea: homeArea.trim() } : {}),
        ...(workArea.trim() ? { workArea: workArea.trim() } : {}),
        ...(persona ? { persona } : {}),
        ...(avatarUrl ? { avatarUrl } : {}),
        ...(nic.trim().length >= 5 ? { nic: nic.trim() } : {}),
        commutePrefs: {
          ...(draft?.commutePrefs ?? {}),
          ...(employerName.trim() ? { employerName: employerName.trim() } : {}),
          ...(designation.trim() ? { designation: designation.trim() } : {}),
        },
        paymentPrefs: {
          method: payMethod,
          easypaisa: easypaisa.trim() || undefined,
          jazzcash: jazzcash.trim() || undefined,
        },
      }).catch(() => undefined);

      setFlash("Profile saved.");
      await reload();
      onSaved?.();
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Couldn’t save profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function onLogout() {
    setLoggingOut(true);
    try {
      await logoutAccount();
      window.location.href = routes.signIn;
    } catch {
      window.location.href = routes.signIn;
    }
  }

  if (loading) {
    return (
      <p className="text-[15px] text-[var(--color-fg-muted)]">
        Loading your profile…
      </p>
    );
  }

  const avatar = mediaUrl(avatarUrl);
  const vehicles = details?.vehicles ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-[1.75rem] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
          Your profile
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
          One profile for everyone. {ROLE.captain.label}s share seats;{" "}
          {ROLE.circler.label}s join them. Register a car anytime to switch.
        </p>
      </div>

      <section className="rounded-[24px] bg-[color-mix(in_srgb,var(--color-bg)_78%,transparent)] p-5 shadow-[var(--elev-1)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_7%,transparent)]">
        <div className="flex items-center gap-4">
          <label className="relative cursor-pointer">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatar}
                alt=""
                className="size-20 rounded-full object-cover ring-2 ring-[color-mix(in_srgb,var(--color-brand)_35%,transparent)]"
              />
            ) : (
              <span className="flex size-20 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] text-[1.4rem] font-semibold text-[var(--color-brand)]">
                {(displayName || "?").slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="absolute -right-1 -bottom-1 flex size-8 items-center justify-center rounded-full bg-[var(--color-brand)] text-[var(--color-on-brand)] shadow">
              <Camera className="size-3.5" />
            </span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => void onAvatar(e.target.files?.[0] ?? null)}
            />
          </label>
          <div className="min-w-0">
            <p className="truncate text-[17px] font-semibold text-[var(--color-fg)]">
              {displayName || "Your name"}
            </p>
            <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
              {isCaptain ? ROLE.captain.status : ROLE.circler.status}
              {persona
                ? ` · ${PERSONAS.find((p) => p.id === persona)?.label ?? persona}`
                : ""}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {me?.phoneVerified ? (
                <Badge ok>Phone verified</Badge>
              ) : (
                <Badge>Phone pending</Badge>
              )}
              {me?.emailVerified ? (
                <Badge ok>Email verified</Badge>
              ) : (
                <Badge>Email pending</Badge>
              )}
              {isCaptain && me?.reviewStatus ? (
                <Badge ok={me.reviewStatus === "approved"}>
                  {me.reviewStatus === "approved"
                    ? "Admin approved"
                    : me.reviewStatus === "pending"
                      ? "Under review"
                      : me.reviewStatus === "rejected"
                        ? "Needs updates"
                        : "Review N/A"}
                </Badge>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle>Account</SectionTitle>
        <div>
          <label className={labelClass} htmlFor="prof-name">
            Full name
          </label>
          <input
            id="prof-name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className={fieldClass}
            placeholder="As on your NIC"
          />
        </div>
        <Row
          label="Email"
          value={me?.email ?? "—"}
          hint={me?.emailVerified ? "Verified" : "Verify from setup"}
        />
        <Row
          label="Phone"
          value={me?.phoneE164 ?? "Not set"}
          hint={
            me?.phoneVerified
              ? "Verified · shared after a seat is accepted"
              : "Add & verify so the other person can call you"
          }
        />
        <div>
          <label className={labelClass} htmlFor="prof-nic">
            NIC / CNIC
          </label>
          <input
            id="prof-nic"
            value={nic}
            onChange={(e) => setNic(e.target.value)}
            className={fieldClass}
            placeholder="XXXXX-XXXXXXX-X"
            inputMode="numeric"
          />
        </div>
        <div>
          <p className={labelClass}>Who you are</p>
          <div className="flex flex-wrap gap-2">
            {PERSONAS.map((p) => {
              const selected = persona === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPersona(p.id)}
                  className={[
                    "min-h-10 rounded-full px-3.5 text-[13px] font-medium transition",
                    selected
                      ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                      : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]",
                  ].join(" ")}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {profile ? (
        <ProfileCompletionBanner completion={profile.completion} />
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionTitle>Work & identity</SectionTitle>
        <div>
          <label className={labelClass} htmlFor="prof-employer">
            Office / company / university
          </label>
          <input
            id="prof-employer"
            value={employerName}
            onChange={(e) => setEmployerName(e.target.value)}
            className={fieldClass}
            placeholder="Where you work or study"
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="prof-designation">
            Designation / role
          </label>
          <input
            id="prof-designation"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            className={fieldClass}
            placeholder="Optional"
          />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle>Commute areas</SectionTitle>
        <p className="text-[13px] text-[var(--color-fg-muted)]">
          Used for matching. Be specific (e.g. Malir Cantt, Caltex Chowk).
        </p>
        <div>
          <label className={labelClass} htmlFor="prof-home">
            Home / start area
          </label>
          <input
            id="prof-home"
            value={homeArea}
            onChange={(e) => setHomeArea(e.target.value)}
            className={fieldClass}
            placeholder="e.g. Malir Cantt"
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="prof-work">
            Destination / work / school
          </label>
          <input
            id="prof-work"
            value={workArea}
            onChange={(e) => setWorkArea(e.target.value)}
            className={fieldClass}
            placeholder="e.g. Phase 2, Cantt Bazaar School"
          />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle>Seat preferences</SectionTitle>
        <div>
          <label className={labelClass} htmlFor="prof-pickup">
            Usual pickup area
          </label>
          <input
            id="prof-pickup"
            value={pickupArea}
            onChange={(e) => setPickupArea(e.target.value)}
            className={fieldClass}
            placeholder="Where you usually board"
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="prof-drop">
            Usual drop-off area
          </label>
          <input
            id="prof-drop"
            value={dropoffArea}
            onChange={(e) => setDropoffArea(e.target.value)}
            className={fieldClass}
            placeholder="Where you usually get down"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass} htmlFor="prof-after">
              Leave after
            </label>
            <input
              id="prof-after"
              type="time"
              value={departAfter}
              onChange={(e) => setDepartAfter(e.target.value)}
              className={fieldClass}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="prof-before">
              Leave before
            </label>
            <input
              id="prof-before"
              type="time"
              value={departBefore}
              onChange={(e) => setDepartBefore(e.target.value)}
              className={fieldClass}
            />
          </div>
        </div>
        <div>
          <label className={labelClass} htmlFor="prof-walk">
            Max walk to pickup (minutes)
          </label>
          <input
            id="prof-walk"
            type="number"
            min={3}
            max={25}
            value={maxWalkMinutes}
            onChange={(e) => setMaxWalkMinutes(Number(e.target.value) || 8)}
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Toggle
            label="Prefer quieter rides"
            checked={preferQuiet}
            onChange={setPreferQuiet}
          />
          <Toggle
            label="Women-preferred cars"
            checked={womenPreferred}
            onChange={setWomenPreferred}
          />
          <Toggle
            label="Flexible on exact pickup point"
            checked={flexiblePickup}
            onChange={setFlexiblePickup}
          />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle>Payment</SectionTitle>
        <p className="text-[13px] text-[var(--color-fg-muted)]">
          Cash, EasyPaisa, or JazzCash — settle with your match after the ride.
        </p>
        <div className="grid grid-cols-3 gap-2">
          {PAYMENT_METHODS.map((m) => {
            const on = payMethod === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setPayMethod(m.id)}
                className={[
                  "rounded-[14px] px-2 py-2.5 text-center text-[12px] font-semibold transition",
                  on
                    ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                    : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]",
                ].join(" ")}
              >
                {m.label}
              </button>
            );
          })}
        </div>
        {payMethod === "easypaisa" || isCaptain ? (
          <div>
            <label className={labelClass} htmlFor="prof-ep">
              EasyPaisa number {isCaptain ? "(to receive)" : "(optional)"}
            </label>
            <input
              id="prof-ep"
              className={fieldClass}
              value={easypaisa}
              onChange={(e) => setEasypaisa(e.target.value)}
              placeholder="03XXXXXXXXX"
              inputMode="tel"
            />
          </div>
        ) : null}
        {payMethod === "jazzcash" || isCaptain ? (
          <div>
            <label className={labelClass} htmlFor="prof-jc">
              JazzCash number {isCaptain ? "(to receive)" : "(optional)"}
            </label>
            <input
              id="prof-jc"
              className={fieldClass}
              value={jazzcash}
              onChange={(e) => setJazzcash(e.target.value)}
              placeholder="03XXXXXXXXX"
              inputMode="tel"
            />
          </div>
        ) : null}
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Car · {ROLE.captain.label}</SectionTitle>
        {isCaptain ? (
          <>
            {!vehicles.length ? (
              <p className="rounded-[18px] bg-[var(--color-bg-elevated)] px-4 py-4 text-[13px] text-[var(--color-fg-muted)] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
                No vehicle details yet. Add car photos, plate and seats from
                setup.
              </p>
            ) : (
              vehicles.map((v) => (
                <article
                  key={v.id}
                  className="rounded-[18px] bg-[var(--color-bg-elevated)] px-4 py-3.5 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
                >
                  <p className="text-[14px] font-semibold text-[var(--color-fg)]">
                    {[v.color, v.brand, v.model].filter(Boolean).join(" ") ||
                      "Vehicle"}
                  </p>
                  <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
                    {[
                      v.vehicleType,
                      v.registrationNumber,
                      v.seatsAvailable != null
                        ? `${v.seatsAvailable} seats`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </article>
              ))
            )}
            <Button asChild size="sm" variant="secondary" className="w-full">
              <Link href={routes.detailsSetup}>
                Edit vehicles & verification
              </Link>
            </Button>
            <Button asChild size="sm" variant="ghost" className="w-full">
              <Link href={routes.dailyRoutes}>Manage routes & schedule</Link>
            </Button>
          </>
        ) : (
          <>
            <p className="text-[13px] text-[var(--color-fg-muted)]">
              Have a car? Register it to become a {ROLE.captain.label}. You stay
              a {ROLE.circler.label} until verification is complete.
            </p>
            <Button asChild size="sm" className="w-full">
              <Link href={routes.captainSetup}>Register my car</Link>
            </Button>
            <Button asChild size="sm" variant="ghost" className="w-full">
              <Link href={routes.suggestedRides}>Find a seat</Link>
            </Button>
          </>
        )}
      </section>

      {draft?.commutePrefs?.weeklySchedule?.days?.some((d) => d.enabled) ? (
        <section className="flex flex-col gap-2">
          <SectionTitle>Weekly schedule</SectionTitle>
          <div className="rounded-[18px] bg-[var(--color-bg-elevated)] px-4 py-3 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
            <p className="text-[14px] text-[var(--color-fg)]">
              {formatScheduleSummary(
                draft.commutePrefs.weeklySchedule as WeeklySchedule,
              )}
            </p>
          </div>
          <Button asChild size="sm" variant="secondary" className="w-full">
            <Link href={routes.scheduleEdit}>Edit weekly schedule</Link>
          </Button>
        </section>
      ) : (
        <section className="flex flex-col gap-2">
          <SectionTitle>Weekly schedule</SectionTitle>
          <p className="text-[13px] text-[var(--color-fg-muted)]">
            Add the days and times you usually travel.
          </p>
          <Button asChild size="sm" className="w-full">
            <Link href={routes.scheduleEdit}>Set weekly schedule</Link>
          </Button>
        </section>
      )}

      {draft?.commutePrefs?.fixedSchedules?.length ? (
        <section className="flex flex-col gap-2">
          <SectionTitle>Fixed schedules on file</SectionTitle>
          {draft.commutePrefs.fixedSchedules.map((s) => (
            <div
              key={s.id}
              className="rounded-[18px] bg-[var(--color-bg-elevated)] px-4 py-3 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
            >
              <p className="text-[14px] font-semibold text-[var(--color-fg)]">
                {s.label || s.category}
              </p>
              <p className="mt-1 text-[13px] text-[var(--color-fg)]">
                {s.from} → {s.to}
              </p>
              <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
                {s.days.join(" · ")} · {s.leaveAfter}–{s.leaveBefore}
              </p>
            </div>
          ))}
        </section>
      ) : null}

      {extras}

      {flash ? (
        <p
          className="text-[13px] font-medium text-[var(--color-brand)]"
          role="status"
        >
          {flash}
        </p>
      ) : null}
      {error ? (
        <p className="text-[13px] text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-2 pb-4">
        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={saving}
          onClick={() => void onSave()}
        >
          {saving ? "Saving…" : "Save profile"}
        </Button>
        <Button
          type="button"
          size="lg"
          variant="ghost"
          className="w-full text-[var(--color-danger)]"
          disabled={loggingOut}
          onClick={() => void onLogout()}
        >
          <LogOut className="mr-2 size-4" />
          {loggingOut ? "Logging out…" : "Log out"}
        </Button>
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <p className="text-[13px] font-semibold tracking-[0.12em] text-[var(--color-fg-muted)] uppercase">
      {children}
    </p>
  );
}

function Row({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-[16px] bg-[var(--color-bg-elevated)] px-4 py-3 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
      <div className="flex justify-between gap-3 text-[14px]">
        <span className="text-[var(--color-fg-muted)]">{label}</span>
        <span className="text-right font-medium text-[var(--color-fg)]">
          {value}
        </span>
      </div>
      {hint ? (
        <p className="mt-1 text-right text-[11px] text-[var(--color-fg-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function Badge({ children, ok }: { children: ReactNode; ok?: boolean }) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
        ok
          ? "bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] text-[var(--color-brand)]"
          : "bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] text-[var(--color-fg-muted)]",
      ].join(" ")}
    >
      {ok ? <ShieldCheck className="size-3" /> : null}
      {children}
    </span>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex items-center justify-between gap-3 rounded-[14px] bg-[var(--color-bg-elevated)] px-4 py-3 text-left shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
    >
      <span className="text-[14px] text-[var(--color-fg)]">{label}</span>
      <span
        className={[
          "relative h-6 w-11 shrink-0 rounded-full transition",
          checked
            ? "bg-[var(--color-brand)]"
            : "bg-[color-mix(in_srgb,var(--color-fg)_18%,transparent)]",
        ].join(" ")}
      >
        <span
          className={[
            "absolute top-0.5 size-5 rounded-full bg-white transition",
            checked ? "left-5" : "left-0.5",
          ].join(" ")}
        />
      </span>
    </button>
  );
}
