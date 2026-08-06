"use client";

import { Button } from "@commucircle/ui";
import { Camera, LogOut, ShieldCheck } from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { routes } from "@/constants/routes";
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
import {
  fetchRiderSetup,
  saveRiderSetup,
} from "@/features/onboarding/rider-setup-api";
import type { OnboardingDraft, Persona } from "@/features/onboarding/types";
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
  "h-12 w-full rounded-[14px] bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3.5 text-[15px] text-[var(--color-fg)] outline-none focus:shadow-[0_0_0_1.5px_var(--color-brand)]";

const labelClass = "mb-1.5 block text-[12px] font-semibold text-[var(--color-fg-muted)]";

type MemberProfilePanelProps = {
  role: "rider" | "driver";
  /** Extra blocks below the editor (reviews, schedule suggestions, etc.). */
  extras?: ReactNode;
  onSaved?: () => void;
};

export function MemberProfilePanel({
  role,
  extras,
  onSaved,
}: MemberProfilePanelProps) {
  const [me, setMe] = useState<MeResponse | null>(null);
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
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [pickupArea, setPickupArea] = useState("");
  const [dropoffArea, setDropoffArea] = useState("");
  const [departAfter, setDepartAfter] = useState("08:00");
  const [departBefore, setDepartBefore] = useState("09:30");
  const [preferQuiet, setPreferQuiet] = useState(false);
  const [womenPreferred, setWomenPreferred] = useState(false);
  const [flexiblePickup, setFlexiblePickup] = useState(true);
  const [maxWalkMinutes, setMaxWalkMinutes] = useState(8);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [meRes, onboarding] = await Promise.all([
        getMe(),
        fetchOnboardingDraft(),
      ]);
      setMe(meRes);
      setDraft(onboarding);
      setDisplayName(onboarding.fullName || meRes.displayName || "");
      setHomeArea(onboarding.homeArea ?? "");
      setWorkArea(onboarding.workArea ?? "");
      setPersona(onboarding.persona);
      setAvatarUrl(onboarding.avatarUrl ?? meRes.avatarUrl ?? null);
      setNic(meRes.nic ?? "");

      if (role === "rider") {
        const [riderDraft, detailsDraft] = await Promise.all([
          fetchRiderSetup().catch(() => null),
          fetchDetailsSetup().catch(() => null),
        ]);
        setDetails(detailsDraft);
        if (riderDraft) {
          setPickupArea(riderDraft.pickupArea || "");
          setDropoffArea(riderDraft.dropoffArea || "");
          setDepartAfter(riderDraft.travelTime?.departAfter ?? "08:00");
          setDepartBefore(riderDraft.travelTime?.departBefore ?? "09:30");
          setPreferQuiet(Boolean(riderDraft.preferences?.preferQuiet));
          setWomenPreferred(Boolean(riderDraft.preferences?.womenPreferred));
          setFlexiblePickup(
            riderDraft.preferences?.flexiblePickup !== false,
          );
          setMaxWalkMinutes(riderDraft.preferences?.maxWalkMinutes ?? 8);
        }
        if (detailsDraft?.nic) setNic(detailsDraft.nic);
        if (detailsDraft?.avatarUrl) setAvatarUrl(detailsDraft.avatarUrl);
      } else {
        const detailsDraft = await fetchDetailsSetup().catch(() => null);
        setDetails(detailsDraft);
        if (detailsDraft?.nic) setNic(detailsDraft.nic);
        if (detailsDraft?.avatarUrl) setAvatarUrl(detailsDraft.avatarUrl);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t load profile.");
    } finally {
      setLoading(false);
    }
  }, [role]);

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
      await saveOnboardingDraft({
        fullName: name,
        ...(homeArea.trim() ? { homeArea: homeArea.trim() } : {}),
        ...(workArea.trim() ? { workArea: workArea.trim() } : {}),
        ...(persona ? { persona } : {}),
        ...(avatarUrl ? { avatarUrl } : {}),
      });
      if (nic.trim().length >= 5) {
        await saveDetailsSetup({
          nic: nic.trim(),
          ...(avatarUrl ? { avatarUrl } : {}),
        });
      } else if (avatarUrl) {
        await saveDetailsSetup({ avatarUrl }).catch(() => undefined);
      }

      if (role === "rider") {
        await saveRiderSetup({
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
        });
      }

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
        <h1 className="font-[family-name:var(--font-display)] text-[1.75rem] font-semibold tracking-[-0.03em] text-[var(--color-fg)]">
          Your profile
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
          {role === "rider"
            ? "All your seat-seeker details in one place — so matches and drivers understand you."
            : "Your public driver identity, corridor, and verification — keep this accurate."}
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
            <span className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full bg-[var(--color-brand)] text-[var(--color-on-brand)] shadow">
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
              {role === "driver" ? "Sharing seats" : "Looking for a seat"}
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
              {role === "driver" && me?.reviewStatus ? (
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
        <Row label="Email" value={me?.email ?? "—"} hint={me?.emailVerified ? "Verified" : "Verify from setup"} />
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

      {role === "rider" ? (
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
      ) : null}

      {role === "driver" ? (
        <section className="flex flex-col gap-3">
          <SectionTitle>Vehicle on file</SectionTitle>
          {!vehicles.length ? (
            <p className="rounded-[18px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-4 py-4 text-[13px] text-[var(--color-fg-muted)]">
              No vehicle details yet. Add car photos, plate and seats from setup.
            </p>
          ) : (
            vehicles.map((v) => (
              <article
                key={v.id}
                className="rounded-[18px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-4 py-3.5"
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
                {(v.photos ?? []).length ? (
                  <div className="mt-2 flex gap-2 overflow-x-auto">
                    {v.photos!.slice(0, 4).map((p) => {
                      const src = mediaUrl(p);
                      if (!src) return null;
                      return (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={p}
                          src={src}
                          alt=""
                          className="size-14 shrink-0 rounded-[10px] object-cover"
                        />
                      );
                    })}
                  </div>
                ) : null}
              </article>
            ))
          )}
          <Button asChild size="sm" variant="secondary" className="w-full">
            <Link href={routes.detailsSetup}>Edit vehicles & verification</Link>
          </Button>
          <Button asChild size="sm" variant="ghost" className="w-full">
            <Link href={routes.dailyRoutes}>Manage fixed & custom routes</Link>
          </Button>
        </section>
      ) : (
        <section className="flex flex-col gap-2">
          <SectionTitle>Shortcuts</SectionTitle>
          <Button asChild size="sm" variant="secondary" className="w-full">
            <Link href={routes.detailsSetup}>Contact & verification setup</Link>
          </Button>
          <Button asChild size="sm" variant="ghost" className="w-full">
            <Link href={routes.suggestedRides}>Find a seat</Link>
          </Button>
        </section>
      )}

      {draft?.commutePrefs?.fixedSchedules?.length ? (
        <section className="flex flex-col gap-2">
          <SectionTitle>Fixed schedules on file</SectionTitle>
          {draft.commutePrefs.fixedSchedules.map((s) => (
            <div
              key={s.id}
              className="rounded-[18px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-4 py-3"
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
        <p className="text-[13px] font-medium text-[var(--color-brand)]" role="status">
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
    <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--color-fg-muted)]">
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
    <div className="rounded-[16px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-4 py-3">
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

function Badge({
  children,
  ok,
}: {
  children: ReactNode;
  ok?: boolean;
}) {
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
      className="flex items-center justify-between gap-3 rounded-[14px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-4 py-3 text-left"
    >
      <span className="text-[14px] text-[var(--color-fg)]">{label}</span>
      <span
        className={[
          "relative h-6 w-11 shrink-0 rounded-full transition",
          checked ? "bg-[var(--color-brand)]" : "bg-[color-mix(in_srgb,var(--color-fg)_18%,transparent)]",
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
