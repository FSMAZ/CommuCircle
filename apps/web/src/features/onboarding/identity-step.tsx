"use client";

import { Camera, Check } from "lucide-react";
import { useRef } from "react";

import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
import { ConsentCheckboxes } from "@/components/auth/consent-checkboxes";
import { uploadSetupImage } from "@/features/details-setup/details-setup-api";
import type {
  CaptainVehicleFormState,
  IdentityFormState,
} from "@/features/onboarding/onboarding-payload";
import type { Persona } from "@/features/onboarding/types";
import { mediaUrl } from "@/lib/media-url";

const PERSONA_OPTIONS: Array<{ id: Persona; label: string }> = [
  { id: "employee", label: "Employee" },
  { id: "student", label: "Student" },
  { id: "freelancer", label: "Freelancer" },
  { id: "business_owner", label: "Business owner" },
  { id: "other", label: "Other" },
];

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

type IdentityStepProps = {
  email: string;
  form: IdentityFormState;
  onChange: (patch: Partial<IdentityFormState>) => void;
  consentsAccepted: boolean;
  acceptTerms: boolean;
  acceptPrivacy: boolean;
  onAcceptTerms: (value: boolean) => void;
  onAcceptPrivacy: (value: boolean) => void;
  saving: boolean;
  isCaptain: boolean;
  vehicle: CaptainVehicleFormState;
  onVehicleChange: (patch: Partial<CaptainVehicleFormState>) => void;
  onAvatarUploaded: (url: string) => void;
  onUploadError: (message: string) => void;
  /**
   * Minimal pre-launch join: only name, email, and number (plus consents).
   * CNIC, persona, employer, photo, and vehicle are asked after launch.
   */
  minimal?: boolean;
};

export function IdentityStep({
  email,
  form,
  onChange,
  consentsAccepted,
  acceptTerms,
  acceptPrivacy,
  onAcceptTerms,
  onAcceptPrivacy,
  saving,
  isCaptain,
  vehicle,
  onVehicleChange,
  onAvatarUploaded,
  onUploadError,
  minimal = false,
}: IdentityStepProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  async function onPickAvatar(file: File | undefined) {
    if (!file) return;
    try {
      const { url } = await uploadSetupImage(file);
      onAvatarUploaded(url);
    } catch (err) {
      onUploadError(
        err instanceof Error ? err.message : "Photo upload failed.",
      );
    }
  }

  const phoneDigits = form.phoneE164.replace(/\D/g, "");
  const phoneInvalid =
    form.phoneE164.length > 0 &&
    (phoneDigits.length < 10 || phoneDigits.length > 15);

  return (
    <>
      <aside className="rounded-[18px] border border-[color-mix(in_srgb,var(--color-brand)_22%,transparent)] bg-[color-mix(in_srgb,var(--color-brand)_8%,var(--color-bg))] px-4 py-3.5">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--color-brand)] uppercase">
          One profile. One circle.
        </p>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--color-fg-secondary)]">
          {minimal
            ? "Just your name and number to reserve your spot. Everything else — CNIC, vehicle, and more — is asked when we go live."
            : "Tell us who you are, how to reach you, and where you work or study. Everyone starts as a Circler — Captains add car details only when they already share a vehicle."}
        </p>
      </aside>

      {!minimal ? (
        <div className="flex items-center gap-4">
          <button
            type="button"
            disabled={saving}
            onClick={() => fileRef.current?.click()}
            className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
          >
            {form.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={mediaUrl(form.avatarUrl) ?? form.avatarUrl}
                alt=""
                className="size-full object-cover"
              />
            ) : (
              <Camera className="size-5 text-[var(--color-fg-muted)]" />
            )}
          </button>
          <div>
            <p className="text-[14px] font-medium text-[var(--color-fg)]">
              Profile photo
            </p>
            <p className="text-[12px] text-[var(--color-fg-muted)]">
              Optional now. Helps your circle recognize you.
            </p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void onPickAvatar(e.target.files?.[0])}
          />
        </div>
      ) : null}

      <div>
        <AuthLabel htmlFor="fullName">Full name</AuthLabel>
        <AuthInput
          id="fullName"
          value={form.fullName}
          autoFocus
          autoComplete="name"
          placeholder="Your name"
          onChange={(e) => onChange({ fullName: e.target.value })}
        />
      </div>

      <div>
        <AuthLabel htmlFor="email">Email</AuthLabel>
        <AuthInput id="email" value={email} readOnly className="opacity-80" />
      </div>

      <div>
        <AuthLabel htmlFor="phone">Mobile number (required)</AuthLabel>
        <AuthInput
          id="phone"
          value={form.phoneE164}
          placeholder="03001234567"
          inputMode="tel"
          autoComplete="tel"
          required
          aria-required="true"
          onChange={(e) => onChange({ phoneE164: e.target.value })}
        />
        {phoneInvalid ? (
          <p className="mt-2 text-[12px] text-[var(--color-danger)]">
            Enter a valid number (at least 10 digits).
          </p>
        ) : form.phoneE164.trim().length === 0 ? (
          <p className="mt-2 text-[12px] text-[var(--color-danger)]">
            Add your mobile number to continue (e.g. 03001234567).
          </p>
        ) : (
          <p className="mt-2 text-[12px] text-[var(--color-fg-muted)]">
            For ride updates. Verify anytime later.
          </p>
        )}
      </div>

      {!minimal ? (
        <>
          <div>
            <AuthLabel htmlFor="nic">CNIC / NIC number</AuthLabel>
            <AuthInput
              id="nic"
              value={form.nic}
              placeholder="3520212345671"
              inputMode="numeric"
              onChange={(e) => onChange({ nic: e.target.value })}
            />
            {form.nic.length > 0 && form.nic.trim().length < 5 ? (
              <p className="mt-2 text-[12px] text-[var(--color-danger)]">
                Enter your full CNIC number (at least 5 characters) if adding it
                now.
              </p>
            ) : (
              <p className="mt-2 text-[12px] text-[var(--color-fg-muted)]">
                Optional during onboarding — add now or complete later from your
                profile.
              </p>
            )}
          </div>

          <div>
            <p className="mb-2 text-[12px] font-semibold tracking-wider text-[var(--color-fg-muted)] uppercase">
              I am a…
            </p>
            <div className="flex flex-wrap gap-2">
              {PERSONA_OPTIONS.map((opt) => (
                <ChoicePill
                  key={opt.id}
                  label={opt.label}
                  selected={form.persona === opt.id}
                  onClick={() => onChange({ persona: opt.id })}
                />
              ))}
            </div>
          </div>

          <div>
            <AuthLabel htmlFor="employer">
              Office / company / university
            </AuthLabel>
            <AuthInput
              id="employer"
              value={form.employerName}
              placeholder="e.g. Chase Up, IBA Karachi, Systems Ltd"
              onChange={(e) => onChange({ employerName: e.target.value })}
            />
          </div>

          <div>
            <AuthLabel htmlFor="designation">Designation / role</AuthLabel>
            <AuthInput
              id="designation"
              value={form.designation}
              placeholder="e.g. Software engineer, BBA student"
              onChange={(e) => onChange({ designation: e.target.value })}
            />
            <p className="mt-2 text-[12px] text-[var(--color-fg-muted)]">
              Optional but helps your circle know you.
            </p>
          </div>
        </>
      ) : null}

      {!minimal && isCaptain ? (
        <div className="border-t border-[color-mix(in_srgb,var(--color-border)_70%,transparent)] pt-4">
          <p className="text-[12px] font-semibold tracking-wider text-[var(--color-brand)] uppercase">
            Captain · your car
          </p>
          <p className="mt-1 mb-3 text-[13px] text-[var(--color-fg-muted)]">
            You&apos;re registered as a Captain. Confirm vehicle details below.
            Photos and full verification come later.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <AuthLabel htmlFor="veh-brand">Brand</AuthLabel>
              <AuthInput
                id="veh-brand"
                value={vehicle.brand}
                onChange={(e) => onVehicleChange({ brand: e.target.value })}
                placeholder="Toyota"
              />
            </div>
            <div>
              <AuthLabel htmlFor="veh-model">Model</AuthLabel>
              <AuthInput
                id="veh-model"
                value={vehicle.model}
                onChange={(e) => onVehicleChange({ model: e.target.value })}
                placeholder="Corolla"
              />
            </div>
            <div>
              <AuthLabel htmlFor="veh-color">Colour</AuthLabel>
              <AuthInput
                id="veh-color"
                value={vehicle.color}
                onChange={(e) => onVehicleChange({ color: e.target.value })}
                placeholder="White"
              />
            </div>
            <div>
              <AuthLabel htmlFor="veh-plate">
                License / registration no.
              </AuthLabel>
              <AuthInput
                id="veh-plate"
                value={vehicle.registrationNumber}
                onChange={(e) =>
                  onVehicleChange({ registrationNumber: e.target.value })
                }
                placeholder="LEA-1234"
              />
            </div>
            <div>
              <AuthLabel htmlFor="veh-seats">Seats you can share</AuthLabel>
              <AuthInput
                id="veh-seats"
                type="number"
                min={1}
                max={6}
                value={vehicle.seatsAvailable}
                onChange={(e) =>
                  onVehicleChange({
                    seatsAvailable: Math.min(
                      6,
                      Math.max(1, Number(e.target.value) || 1),
                    ),
                  })
                }
              />
            </div>
          </div>
        </div>
      ) : null}

      {!consentsAccepted ? (
        <div className="border-t border-[color-mix(in_srgb,var(--color-border)_70%,transparent)] pt-5">
          <ConsentCheckboxes
            terms={acceptTerms}
            privacy={acceptPrivacy}
            onTerms={onAcceptTerms}
            onPrivacy={onAcceptPrivacy}
            disabled={saving}
          />
        </div>
      ) : null}
    </>
  );
}

export { PERSONA_OPTIONS };
