"use client";

import { Button } from "@commucircle/ui";
import { Camera, CheckCircle2, Clock, Loader2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
import { routes } from "@/constants/routes";
import {
  completeCaptainSetup,
  fetchCaptainSetup,
  isCaptainRegistrationComplete,
  patchCaptainSetup,
  startCaptainSetup,
  uploadSetupImage,
  type CaptainSetupState,
} from "@/features/captain-setup/captain-setup-api";
import type {
  CaptainPricingMode,
  CaptainProfileExtras,
} from "@/features/onboarding/types";
import {
  DEFAULT_KM_PER_LITER,
  FUEL_PRICES_PKR,
  suggestCaptainPerKmPkr,
  type FuelType,
} from "@/lib/commute-pricing";
import { mediaUrl } from "@/lib/media-url";
import { ApiError } from "@/services/api/client";

const inputClass =
  "h-12 w-full rounded-[14px] bg-[var(--color-bg-elevated)] ring-1 ring-[var(--color-border)] px-3.5 text-[15px] outline-none focus:ring-2 focus:ring-[var(--cc-color-3)]";

const VEHICLE_TYPES = [
  { id: "sedan", label: "Car" },
  { id: "bike", label: "Bike" },
  { id: "van", label: "Van" },
  { id: "hatchback", label: "Hatchback" },
] as const;

const FUEL_TYPES = Object.keys(FUEL_PRICES_PKR) as FuelType[];

type BecomeDriverWizardProps = {
  onComplete?: () => void;
  onDismiss?: () => void;
};

function PhotoPickButton({
  label,
  url,
  onPick,
}: {
  label: string;
  url: string | null;
  onPick: (file: File) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      <AuthLabel>{label}</AuthLabel>
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className="mt-2 flex w-full items-center gap-3 rounded-[14px] bg-[var(--color-bg-elevated)] p-3 text-left shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
      >
        {url ? (
          <Image
            src={mediaUrl(url) ?? url}
            alt=""
            width={56}
            height={56}
            className="size-14 rounded-[12px] object-cover"
          />
        ) : (
          <span className="flex size-14 items-center justify-center rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)]">
            <Camera className="size-5 text-[var(--color-fg-muted)]" />
          </span>
        )}
        <span className="text-[14px] text-[var(--color-fg-muted)]">
          {url ? "Change photo" : "Upload photo"}
        </span>
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

/** 4-step Captain registration — identity, vehicle, rates, review. */
export function BecomeDriverWizard({
  onComplete,
  onDismiss,
}: BecomeDriverWizardProps) {
  const [step, setStep] = useState(1);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [nic, setNic] = useState("");
  const [drivingLicenseNumber, setDrivingLicenseNumber] = useState("");
  const [drivingLicensePhotoUrl, setDrivingLicensePhotoUrl] = useState<
    string | null
  >(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [experienceYears, setExperienceYears] = useState(3);
  const [linkedInUrl, setLinkedInUrl] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [twitterUrl, setTwitterUrl] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");
  const [bankName, setBankName] = useState("");
  const [iban, setIban] = useState("");
  const [easypaisa, setEasypaisa] = useState("");
  const [jazzcash, setJazzcash] = useState("");
  const [vehicleIssues, setVehicleIssues] = useState("");
  const [pricingMode, setPricingMode] = useState<CaptainPricingMode>("fixed");
  const [reviewStatus, setReviewStatus] = useState<string>("pending");

  const [vehicleType, setVehicleType] = useState("sedan");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [color, setColor] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [seatsAvailable, setSeatsAvailable] = useState(3);
  const [ac, setAc] = useState(true);
  const [photos, setPhotos] = useState<string[]>([]);
  const [vehicleId] = useState(() => crypto.randomUUID());

  const [fuelType, setFuelType] = useState<FuelType>("petrol");
  const [kmPerLiter, setKmPerLiter] = useState(DEFAULT_KM_PER_LITER.petrol);
  const [perKmChargePkr, setPerKmChargePkr] = useState(15);

  useEffect(() => {
    void fetchCaptainSetup()
      .then((state) => {
        setReviewStatus(state.reviewStatus ?? "pending");
        if (isCaptainRegistrationComplete(state)) {
          setDone(true);
          return;
        }
        if (state.isCaptain && state.reviewStatus === "pending") {
          setDone(true);
          return;
        }
        hydrateFromServer(state);
      })
      .catch(() => {});
  }, []);

  const suggestedPerKm = useMemo(
    () =>
      suggestCaptainPerKmPkr({
        fuelType,
        kmPerLiter,
      }),
    [fuelType, kmPerLiter],
  );

  function hydrateFromServer(state: CaptainSetupState) {
    setNic(state.nic ?? "");
    setAvatarUrl(state.avatarUrl ?? null);
    const cp = state.captainProfile ?? {};
    setDrivingLicenseNumber(cp.drivingLicenseNumber ?? "");
    setDrivingLicensePhotoUrl(cp.drivingLicensePhotoUrl ?? null);
    setExperienceYears(cp.experienceYears ?? 3);
    setLinkedInUrl(cp.linkedInUrl ?? "");
    setInstagramUrl(cp.instagramUrl ?? "");
    setTwitterUrl(cp.twitterUrl ?? "");
    setBankAccountName(cp.bankAccountName ?? "");
    setBankName(cp.bankName ?? "");
    setIban(cp.iban ?? "");
    const v = state.vehicles[0];
    if (v) {
      setVehicleType(v.vehicleType ?? "sedan");
      setBrand(v.brand ?? "");
      setModel(v.model ?? "");
      setColor(v.color ?? "");
      setRegistrationNumber(v.registrationNumber ?? "");
      setSeatsAvailable(v.seatsAvailable ?? 3);
      setPhotos(v.photos ?? []);
      setAc(v.ac !== false);
      setVehicleIssues(v.vehicleIssues ?? "");
      if (v.pricingMode) setPricingMode(v.pricingMode);
      if (v.fuelType && v.fuelType in FUEL_PRICES_PKR) {
        setFuelType(v.fuelType as FuelType);
      }
      if (v.kmPerLiter) setKmPerLiter(v.kmPerLiter);
      if (v.perKmChargePkr) setPerKmChargePkr(v.perKmChargePkr);
    }
  }

  const priceTiers = useMemo(() => {
    const base = suggestedPerKm + (ac ? 2 : 0);
    return [
      { label: `Rs ${base}/km`, value: base, mode: "fixed" as const },
      { label: `Rs ${base + 2}/km`, value: base + 2, mode: "fixed" as const },
      { label: `Rs ${base + 4}/km`, value: base + 4, mode: "fixed" as const },
      { label: `Rs ${base + 6}/km`, value: base + 6, mode: "fixed" as const },
      { label: "Custom rate", value: perKmChargePkr, mode: "custom" as const },
      { label: "Flexible / discuss", value: 0, mode: "flexible" as const },
    ];
  }, [ac, suggestedPerKm, perKmChargePkr]);

  function buildVehicle() {
    return {
      id: vehicleId,
      vehicleType,
      brand: brand.trim(),
      model: model.trim(),
      color: color.trim() || "White",
      registrationNumber: registrationNumber.trim().toUpperCase() || "PENDING",
      seatsAvailable,
      photos,
      fuelType,
      kmPerLiter,
      perKmChargePkr: pricingMode === "flexible" ? null : perKmChargePkr,
      ac,
      vehicleIssues: vehicleIssues.trim() || null,
      pricingMode,
    };
  }

  function buildProfilePatch(): CaptainProfileExtras & {
    drivingLicenseNumber?: string;
  } {
    return {
      drivingLicenseNumber: drivingLicenseNumber.trim(),
      drivingLicensePhotoUrl,
      experienceYears,
      linkedInUrl: linkedInUrl.trim() || null,
      instagramUrl: instagramUrl.trim() || null,
      twitterUrl: twitterUrl.trim() || null,
      bankAccountName: bankAccountName.trim() || null,
      bankName: bankName.trim() || null,
      iban: iban.trim() || null,
    };
  }

  function buildPaymentPatch() {
    return {
      bankAccountName: bankAccountName.trim() || null,
      bankName: bankName.trim() || null,
      iban: iban.trim() || null,
      easypaisa: easypaisa.trim() || null,
      jazzcash: jazzcash.trim() || null,
    };
  }

  function hasSocialLink() {
    return (
      linkedInUrl.trim().length > 8 ||
      instagramUrl.trim().length > 8 ||
      twitterUrl.trim().length > 8
    );
  }

  async function ensureStarted() {
    await startCaptainSetup();
  }

  async function uploadPhoto(file: File) {
    const { url } = await uploadSetupImage(file);
    return url;
  }

  async function submitStep(next: number) {
    setSaving(true);
    setError(null);
    try {
      await ensureStarted();
      const vehicle = buildVehicle();
      const profilePatch = buildProfilePatch();

      if (step === 1) {
        if (nic.trim().length < 5) {
          setError("Enter your full CNIC number.");
          setSaving(false);
          return;
        }
        if (drivingLicenseNumber.trim().length < 4) {
          setError("Enter your driving license number.");
          setSaving(false);
          return;
        }
        if (!avatarUrl) {
          setError("Add a clear photo of yourself.");
          setSaving(false);
          return;
        }
        if (!hasSocialLink()) {
          setError(
            "Add at least one social profile (LinkedIn, Instagram, or X).",
          );
          setSaving(false);
          return;
        }
        await patchCaptainSetup({
          step: "captain_identity",
          nic: nic.trim(),
          avatarUrl,
          ...profilePatch,
          ...buildPaymentPatch(),
          vehicles: [vehicle],
        });
      } else if (step === 2) {
        if (!brand.trim() || !model.trim()) {
          setError("Enter make and model.");
          setSaving(false);
          return;
        }
        if (!registrationNumber.trim()) {
          setError("Enter vehicle registration / plate number.");
          setSaving(false);
          return;
        }
        if (photos.length < 2) {
          setError("Add at least 2 vehicle photos.");
          setSaving(false);
          return;
        }
        await patchCaptainSetup({
          step: "captain_vehicle",
          nic: nic.trim(),
          avatarUrl,
          ...profilePatch,
          vehicles: [vehicle],
        });
      } else if (step === 3) {
        if (kmPerLiter <= 0) {
          setError("Enter your vehicle's average km per litre.");
          setSaving(false);
          return;
        }
        if (pricingMode !== "flexible" && perKmChargePkr <= 0) {
          setError("Choose a per-km rate or pick Flexible / discuss.");
          setSaving(false);
          return;
        }
        if (!bankAccountName.trim() || !bankName.trim() || !iban.trim()) {
          setError("Enter bank account name, bank name, and IBAN.");
          setSaving(false);
          return;
        }
        await patchCaptainSetup({
          step: "captain_rates",
          nic: nic.trim(),
          avatarUrl,
          ...profilePatch,
          ...buildPaymentPatch(),
          vehicles: [vehicle],
        });
      } else if (step === 4) {
        if (!bankAccountName.trim() || !bankName.trim() || !iban.trim()) {
          setError("Enter bank account name, bank name, and IBAN for payouts.");
          setSaving(false);
          return;
        }
        await patchCaptainSetup({
          step: "captain_submit",
          nic: nic.trim(),
          avatarUrl,
          ...profilePatch,
          ...buildPaymentPatch(),
          vehicles: [vehicle],
        });
        await completeCaptainSetup();
        setReviewStatus("pending");
        setDone(true);
        onComplete?.();
        setSaving(false);
        return;
      }
      setStep(next);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save.");
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        {reviewStatus === "approved" ? (
          <CheckCircle2 className="size-14 text-[var(--color-brand)]" />
        ) : (
          <div className="relative flex size-16 items-center justify-center">
            <Loader2 className="size-14 animate-spin text-[var(--color-brand)]" />
            <Clock className="absolute size-6 text-[var(--color-brand)]" />
          </div>
        )}
        <h2 className="font-[family-name:var(--font-display)] text-[1.4rem] font-extrabold text-[var(--cc-color-1)]">
          {reviewStatus === "approved"
            ? "You are approved"
            : "Your request is submitted"}
        </h2>
        <p className="text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
          {reviewStatus === "approved"
            ? "Your Captain profile is live. Build your route to start receiving seat requests."
            : "Please wait for admin review. We verify CNIC, license, vehicle photos, and payout details. You will see approval or rejection with a reason on this screen."}
        </p>
        <div className="w-full rounded-[16px] bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)] px-4 py-3 text-left text-[13px]">
          <p className="font-semibold text-[var(--color-fg)]">Status</p>
          <p className="mt-1 text-[var(--color-brand)] capitalize">
            {reviewStatus === "rejected"
              ? "Rejected"
              : reviewStatus === "approved"
                ? "Approved"
                : "Pending admin review"}
          </p>
        </div>
        <Button asChild size="lg" className="mt-2 w-full">
          <Link href={routes.driverDashboard}>Open Captain dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.16em] text-[var(--color-brand)] uppercase">
          Become a Captain · Step {step} of 4
        </p>
        <h2 className="mt-2 font-[family-name:var(--font-display)] text-[1.3rem] font-extrabold text-[var(--cc-color-1)]">
          {step === 1 && "Identity & license"}
          {step === 2 && "Your vehicle"}
          {step === 3 && "Fuel average & your rate"}
          {step === 4 && "Review & submit"}
        </h2>
        <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
          {step === 1 &&
            "CNIC, driving license, your photo, and at least one social profile."}
          {step === 2 &&
            "Register your car or bike with plate number and clear photos."}
          {step === 3 &&
            "Tell us fuel average and per-km charge — we use this when your route is built."}
          {step === 4 && "Check everything before admin review."}
        </p>
      </div>

      {error ? (
        <p className="text-[13px] text-[var(--color-danger)]">{error}</p>
      ) : null}

      {step === 1 ? (
        <>
          <div>
            <AuthLabel htmlFor="nic">CNIC</AuthLabel>
            <AuthInput
              id="nic"
              className={inputClass}
              value={nic}
              onChange={(e) => setNic(e.target.value)}
              placeholder="42101-1234567-1"
            />
          </div>
          <div>
            <AuthLabel htmlFor="license">Driving license no.</AuthLabel>
            <AuthInput
              id="license"
              className={inputClass}
              value={drivingLicenseNumber}
              onChange={(e) => setDrivingLicenseNumber(e.target.value)}
              placeholder="KHI-123456"
            />
          </div>
          <PhotoPickButton
            label="Driving license photo"
            url={drivingLicensePhotoUrl}
            onPick={(file) => {
              void uploadPhoto(file)
                .then(setDrivingLicensePhotoUrl)
                .catch(() => setError("License photo upload failed."));
            }}
          />
          <PhotoPickButton
            label="Your photo"
            url={avatarUrl}
            onPick={(file) => {
              void uploadPhoto(file)
                .then(setAvatarUrl)
                .catch(() => setError("Photo upload failed."));
            }}
          />
          <div>
            <AuthLabel htmlFor="exp">Driving experience (years)</AuthLabel>
            <AuthInput
              id="exp"
              type="number"
              min={0}
              max={50}
              className={inputClass}
              value={experienceYears}
              onChange={(e) =>
                setExperienceYears(Math.max(0, Number(e.target.value) || 0))
              }
            />
          </div>
          <div>
            <AuthLabel htmlFor="linkedin">LinkedIn (optional)</AuthLabel>
            <AuthInput
              id="linkedin"
              className={inputClass}
              value={linkedInUrl}
              onChange={(e) => setLinkedInUrl(e.target.value)}
              placeholder="https://linkedin.com/in/..."
            />
          </div>
          <div>
            <AuthLabel htmlFor="instagram">Instagram</AuthLabel>
            <AuthInput
              id="instagram"
              className={inputClass}
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/..."
            />
          </div>
          <div>
            <AuthLabel htmlFor="twitter">X (Twitter)</AuthLabel>
            <AuthInput
              id="twitter"
              className={inputClass}
              value={twitterUrl}
              onChange={(e) => setTwitterUrl(e.target.value)}
              placeholder="https://x.com/..."
            />
          </div>
          <p className="text-[12px] text-[var(--color-fg-muted)]">
            At least one social link is required so riders can verify you.
          </p>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <div>
            <AuthLabel>Vehicle type</AuthLabel>
            <div className="mt-2 flex flex-wrap gap-2">
              {VEHICLE_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setVehicleType(t.id)}
                  className={`rounded-full px-4 py-2 text-[13px] font-medium ${
                    vehicleType === t.id
                      ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                      : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <AuthLabel htmlFor="brand">Make</AuthLabel>
              <AuthInput
                id="brand"
                className={inputClass}
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Toyota"
              />
            </div>
            <div>
              <AuthLabel htmlFor="model">Model</AuthLabel>
              <AuthInput
                id="model"
                className={inputClass}
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Corolla"
              />
            </div>
          </div>
          <div>
            <AuthLabel htmlFor="color">Colour</AuthLabel>
            <AuthInput
              id="color"
              className={inputClass}
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="White"
            />
          </div>
          <div>
            <AuthLabel htmlFor="plate">Registration / plate no.</AuthLabel>
            <AuthInput
              id="plate"
              className={inputClass}
              value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value)}
              placeholder="LEA-1234"
            />
          </div>
          <div>
            <AuthLabel>AC</AuthLabel>
            <div className="mt-2 flex gap-2">
              {[
                { id: true, label: "AC" },
                { id: false, label: "Non-AC" },
              ].map((o) => (
                <button
                  key={String(o.id)}
                  type="button"
                  onClick={() => setAc(o.id)}
                  className={`rounded-full px-4 py-2 text-[13px] font-medium ${
                    ac === o.id
                      ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                      : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <AuthLabel htmlFor="issues">Vehicle issues (optional)</AuthLabel>
            <textarea
              id="issues"
              value={vehicleIssues}
              onChange={(e) => setVehicleIssues(e.target.value)}
              placeholder="e.g. AC works on long routes only, minor scratch on rear door"
              className="mt-2 min-h-[80px] w-full rounded-[14px] bg-[var(--color-bg-elevated)] px-3.5 py-3 text-[14px] ring-1 ring-[var(--color-border)] outline-none focus:ring-2 focus:ring-[var(--cc-color-3)]"
            />
          </div>
          <div>
            <AuthLabel htmlFor="seats">Seats to share</AuthLabel>
            <AuthInput
              id="seats"
              type="number"
              min={1}
              max={6}
              className={inputClass}
              value={seatsAvailable}
              onChange={(e) =>
                setSeatsAvailable(
                  Math.min(6, Math.max(1, Number(e.target.value) || 1)),
                )
              }
            />
          </div>
          <div>
            <AuthLabel>Vehicle photos (min 2)</AuthLabel>
            <input
              type="file"
              accept="image/*"
              multiple
              className="mt-2 block w-full text-[13px]"
              onChange={(e) => {
                const files = e.target.files;
                if (!files) return;
                void Promise.all(
                  [...files].slice(0, 4 - photos.length).map(uploadPhoto),
                )
                  .then((urls) =>
                    setPhotos((prev) => [...prev, ...urls].slice(0, 4)),
                  )
                  .catch(() => setError("Vehicle photo upload failed."));
              }}
            />
            <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
              {photos.length}/4 uploaded
            </p>
          </div>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <div>
            <AuthLabel>Fuel type</AuthLabel>
            <div className="mt-2 flex flex-wrap gap-2">
              {FUEL_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setFuelType(t);
                    setKmPerLiter(DEFAULT_KM_PER_LITER[t]);
                  }}
                  className={`rounded-full px-3 py-2 text-[12px] font-medium capitalize ${
                    fuelType === t
                      ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                      : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <AuthLabel htmlFor="kmpl">
              Average km per {fuelType === "cng" ? "kg" : "litre"}
            </AuthLabel>
            <AuthInput
              id="kmpl"
              type="number"
              min={1}
              step={0.5}
              className={inputClass}
              value={kmPerLiter}
              onChange={(e) => setKmPerLiter(Number(e.target.value) || 0)}
              placeholder={vehicleType === "bike" ? "35" : "11"}
            />
            <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
              Real-world average for your{" "}
              {vehicleType === "bike" ? "bike" : "car"}.
            </p>
          </div>
          <div>
            <AuthLabel>Choose your per-km rate</AuthLabel>
            <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
              Based on fuel average{ac ? " and AC" : ""}. Pick a tier or set
              your own.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {priceTiers.map((tier) => (
                <button
                  key={tier.label}
                  type="button"
                  onClick={() => {
                    setPricingMode(tier.mode);
                    if (tier.mode !== "flexible") setPerKmChargePkr(tier.value);
                  }}
                  className={[
                    "rounded-[14px] px-4 py-3 text-left text-[14px] font-medium transition",
                    pricingMode === tier.mode &&
                    (tier.mode !== "fixed" || perKmChargePkr === tier.value)
                      ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                      : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]",
                  ].join(" ")}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </div>
          {pricingMode === "custom" ? (
            <div>
              <AuthLabel htmlFor="perkm">Custom charge per km (Rs)</AuthLabel>
              <AuthInput
                id="perkm"
                type="number"
                min={5}
                className={inputClass}
                value={perKmChargePkr}
                onChange={(e) => setPerKmChargePkr(Number(e.target.value) || 0)}
              />
            </div>
          ) : null}
          <div className="border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] pt-4">
            <p className="text-[12px] font-semibold tracking-wider text-[var(--color-fg-muted)] uppercase">
              Payout details
            </p>
            <div className="mt-3 grid gap-3">
              <div>
                <AuthLabel htmlFor="bankname">Name on bank account</AuthLabel>
                <AuthInput
                  id="bankname"
                  className={inputClass}
                  value={bankAccountName}
                  onChange={(e) => setBankAccountName(e.target.value)}
                />
              </div>
              <div>
                <AuthLabel htmlFor="bank">Bank name</AuthLabel>
                <AuthInput
                  id="bank"
                  className={inputClass}
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="HBL, Meezan, etc."
                />
              </div>
              <div>
                <AuthLabel htmlFor="iban">IBAN</AuthLabel>
                <AuthInput
                  id="iban"
                  className={inputClass}
                  value={iban}
                  onChange={(e) => setIban(e.target.value)}
                  placeholder="PK00XXXX..."
                />
              </div>
              <div>
                <AuthLabel htmlFor="easypaisa">EasyPaisa (optional)</AuthLabel>
                <AuthInput
                  id="easypaisa"
                  className={inputClass}
                  value={easypaisa}
                  onChange={(e) => setEasypaisa(e.target.value)}
                />
              </div>
              <div>
                <AuthLabel htmlFor="jazzcash">JazzCash (optional)</AuthLabel>
                <AuthInput
                  id="jazzcash"
                  className={inputClass}
                  value={jazzcash}
                  onChange={(e) => setJazzcash(e.target.value)}
                />
              </div>
            </div>
          </div>
        </>
      ) : null}

      {step === 4 ? (
        <div className="rounded-[16px] bg-[var(--color-bg-elevated)] p-4 text-[14px] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
          <p>
            <strong>
              {brand} {model}
            </strong>{" "}
            · {registrationNumber || "—"}
          </p>
          <p className="mt-2 text-[var(--color-fg-muted)]">
            CNIC {nic || "—"} · License {drivingLicenseNumber || "—"} ·{" "}
            {experienceYears} yr experience
          </p>
          <p className="mt-2 text-[var(--color-fg-muted)]">
            {vehicleType} · {ac ? "AC" : "Non-AC"} · {seatsAvailable} seats ·{" "}
            {photos.length} photos · ~{kmPerLiter} km/L ·{" "}
            {pricingMode === "flexible"
              ? "Flexible / discuss"
              : pricingMode === "custom"
                ? `Custom Rs ${perKmChargePkr}/km`
                : `Rs ${perKmChargePkr}/km`}
          </p>
          {vehicleIssues ? (
            <p className="mt-2 text-[13px] text-[var(--color-fg-muted)]">
              Vehicle notes: {vehicleIssues}
            </p>
          ) : null}
          {(linkedInUrl || instagramUrl || twitterUrl) && (
            <p className="mt-2 text-[13px] text-[var(--color-fg-muted)]">
              Social:{" "}
              {[
                linkedInUrl && "LinkedIn",
                instagramUrl && "Instagram",
                twitterUrl && "X",
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
          )}
          <p className="mt-2 text-[13px] text-[var(--color-fg-muted)]">
            Payout: {bankAccountName || "—"} · {bankName || "—"} · IBAN{" "}
            {iban ? `${iban.slice(0, 8)}…` : "—"}
          </p>
          <p className="mt-3 text-[13px] text-[var(--color-fg-muted)]">
            Admin will verify before your profile goes live. Route charges
            appear automatically when you save a route.
          </p>
        </div>
      ) : null}

      <div className="flex gap-2 pt-2">
        {step > 1 ? (
          <Button
            type="button"
            variant="ghost"
            className="flex-1"
            onClick={() => setStep(step - 1)}
          >
            Back
          </Button>
        ) : onDismiss ? (
          <Button
            type="button"
            variant="ghost"
            className="flex-1"
            onClick={onDismiss}
          >
            Cancel
          </Button>
        ) : null}
        <Button
          type="button"
          className="flex-1"
          disabled={saving}
          onClick={() => void submitStep(step + 1)}
        >
          {saving ? "Saving…" : step === 4 ? "Submit" : "Continue"}
        </Button>
      </div>
    </div>
  );
}

/** Full-screen overlay — same flow when Captain opens Find tab. */
export function CaptainSetupOverlay({
  open,
  onComplete,
  onDismiss,
}: {
  open: boolean;
  onComplete: () => void;
  onDismiss: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-[var(--color-bg)]">
      <div className="mx-auto flex min-h-full max-w-lg flex-col px-5 py-8">
        <BecomeDriverWizard onComplete={onComplete} onDismiss={onDismiss} />
      </div>
    </div>
  );
}
