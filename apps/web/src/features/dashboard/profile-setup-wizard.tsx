"use client";

import {
  BadgeCheck,
  Briefcase,
  Camera,
  CheckCircle2,
  IdCard,
} from "lucide-react";
import { useRef, useState } from "react";

import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
import { uploadSetupImage } from "@/features/details-setup/details-setup-api";
import { filterKarachiCompanies } from "@/features/dashboard/karachi-companies";
import {
  OnboardingShell,
  PrimaryContinue,
} from "@/features/onboarding/onboarding-shell";
import {
  fetchUnifiedProfile,
  patchUnifiedProfile,
  type UnifiedProfile,
} from "@/features/profile/profile-api";
import { mediaUrl } from "@/lib/media-url";
import { ApiError } from "@/services/api/client";

const inputClass =
  "h-12 w-full rounded-[16px] bg-[var(--color-bg-elevated)] px-4 text-[15px] text-[var(--color-fg)] ring-1 ring-[var(--color-border)] outline-none transition placeholder:text-[var(--color-fg-muted)] focus:ring-2 focus:ring-[var(--cc-color-3)]";

type ProfileSetupWizardProps = {
  onComplete: (profile: UnifiedProfile) => void;
  /** Back from step 1 — return to dashboard. */
  onDismiss?: () => void;
  initialProfile?: UnifiedProfile | null;
};

export function isExtendedProfileComplete(p: UnifiedProfile): boolean {
  return (
    p.completion.employerOnFile &&
    p.completion.designationOnFile &&
    p.completion.avatarOnFile &&
    p.completion.nicOnFile
  );
}

/** Step 1: company + designation + photo. Step 2: CNIC → Profile complete. */
export function ProfileSetupWizard({
  onComplete,
  onDismiss,
  initialProfile,
}: ProfileSetupWizardProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<1 | 2 | "done">(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [companyQuery, setCompanyQuery] = useState(
    initialProfile?.employerName ?? "",
  );
  const [companyOpen, setCompanyOpen] = useState(false);
  const [employerName, setEmployerName] = useState(
    initialProfile?.employerName ?? "",
  );
  const [designation, setDesignation] = useState(
    initialProfile?.designation ?? "",
  );
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    initialProfile?.avatarUrl ?? null,
  );
  const [nic, setNic] = useState(initialProfile?.nic ?? "");
  const [completedProfile, setCompletedProfile] =
    useState<UnifiedProfile | null>(null);

  const suggestions = filterKarachiCompanies(companyQuery || employerName, 10);
  const progress = step === 1 ? 0.5 : step === 2 ? 1 : 1;

  async function saveStep1() {
    if (employerName.trim().length < 2) {
      setError("Pick your company or office.");
      return;
    }
    if (designation.trim().length < 2) {
      setError("Add your designation or role.");
      return;
    }
    if (!avatarUrl) {
      setError("Add a profile photo to continue.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await patchUnifiedProfile({
        employerName: employerName.trim(),
        designation: designation.trim(),
        avatarUrl,
      });
      setStep(2);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t save.");
    } finally {
      setSaving(false);
    }
  }

  async function saveStep2() {
    if (nic.trim().length < 5) {
      setError("Enter your full CNIC number.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await patchUnifiedProfile({ nic: nic.trim() });
      const nextProfile = await fetchUnifiedProfile();
      setCompletedProfile(nextProfile);
      setStep("done");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t save.");
    } finally {
      setSaving(false);
    }
  }

  if (step === "done") {
    return (
      <OnboardingShell
        progress={1}
        title="Profile complete"
        icon={BadgeCheck}
        subtitle="You're ready to find seats and connect with your circle."
        stepLabel="Done"
      >
        <div className="flex flex-col items-center gap-4 py-6 text-center">
          <CheckCircle2 className="size-16 text-[var(--color-brand)]" />
        </div>
        <PrimaryContinue
          label="Back to dashboard"
          onClick={() => {
            if (completedProfile) onComplete(completedProfile);
            else onDismiss?.();
          }}
        />
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell
      progress={progress}
      title={step === 1 ? "Where you work" : "Verify identity"}
      icon={step === 1 ? Briefcase : IdCard}
      subtitle={
        step === 1
          ? "Company, role, and a photo so Captains recognize you."
          : "CNIC helps keep the circle trusted and safe."
      }
      stepLabel={`Step ${step} of 2`}
      canBack
      onBack={() => {
        if (step === 2) {
          setStep(1);
          setError(null);
        } else {
          onDismiss?.();
        }
      }}
      saving={saving}
      footer={
        <PrimaryContinue
          label={step === 1 ? "Continue" : "Complete profile"}
          loading={saving}
          onClick={() => void (step === 1 ? saveStep1() : saveStep2())}
        />
      }
    >
      {error ? (
        <p className="mb-4 text-[13px] text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : null}

      {step === 1 ? (
        <div className="flex flex-col gap-5">
          <div className="relative z-[100]">
            <AuthLabel htmlFor="company">Company / office (Karachi)</AuthLabel>
            <AuthInput
              id="company"
              className={inputClass}
              value={companyQuery || employerName}
              placeholder="Search e.g. Systems Ltd, IBA, Chase Up"
              autoComplete="organization"
              onFocus={() => setCompanyOpen(true)}
              onChange={(e) => {
                setCompanyQuery(e.target.value);
                setEmployerName(e.target.value);
                setCompanyOpen(true);
              }}
              onBlur={() => window.setTimeout(() => setCompanyOpen(false), 150)}
            />
            {companyOpen && suggestions.length ? (
              <ul className="absolute z-[110] mt-1 max-h-48 w-full overflow-auto rounded-[14px] bg-[var(--color-bg)] p-1 shadow-[var(--elev-2)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_10%,transparent)]">
                {suggestions.map((name) => (
                  <li key={name}>
                    <button
                      type="button"
                      className="w-full rounded-[10px] px-3 py-2.5 text-left text-[14px] hover:bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)]"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setEmployerName(name);
                        setCompanyQuery(name);
                        setCompanyOpen(false);
                      }}
                    >
                      {name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div>
            <AuthLabel htmlFor="designation">Designation / role</AuthLabel>
            <AuthInput
              id="designation"
              className={inputClass}
              value={designation}
              placeholder="e.g. Software engineer, BBA student"
              onChange={(e) => setDesignation(e.target.value)}
            />
          </div>

          <div>
            <AuthLabel>Profile photo</AuthLabel>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-1 flex w-full items-center gap-4 rounded-[20px] border-2 border-dashed border-[color-mix(in_srgb,var(--cc-color-3)_35%,transparent)] bg-[color-mix(in_srgb,var(--cc-color-3)_5%,var(--color-bg-elevated))] px-4 py-4 transition hover:border-[var(--cc-color-3)]"
            >
              <span className="flex size-16 items-center justify-center overflow-hidden rounded-full bg-[var(--cc-color-3)] text-white">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={mediaUrl(avatarUrl) ?? avatarUrl}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  <Camera className="size-6" />
                )}
              </span>
              <span className="text-[15px] text-[var(--color-fg)]">
                {avatarUrl ? "Change photo" : "Upload photo"}
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void uploadSetupImage(file)
                  .then((r) => setAvatarUrl(r.url))
                  .catch(() => setError("Photo upload failed."));
              }}
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <div>
            <AuthLabel htmlFor="nic">CNIC / NIC number</AuthLabel>
            <AuthInput
              id="nic"
              className={inputClass}
              value={nic}
              inputMode="numeric"
              placeholder="3520212345671"
              onChange={(e) => setNic(e.target.value)}
            />
          </div>
        </div>
      )}
    </OnboardingShell>
  );
}

/** Full-screen overlay — same centred onboarding UI, stays on dashboard route. */
export function ProfileSetupOverlay({
  open,
  initialProfile,
  onComplete,
  onDismiss,
}: {
  open: boolean;
  initialProfile?: UnifiedProfile | null;
  onComplete: (profile: UnifiedProfile) => void;
  onDismiss: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-[var(--color-bg)]">
      <ProfileSetupWizard
        initialProfile={initialProfile}
        onComplete={onComplete}
        onDismiss={onDismiss}
      />
    </div>
  );
}
