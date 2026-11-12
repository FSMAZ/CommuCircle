"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { PremiumAtmosphere } from "@/components/app/premium-atmosphere";
import { APP_NAME } from "@/constants/app";
import { ROLE } from "@/constants/roles";
import { routes } from "@/constants/routes";
import { AuthGate } from "@/features/auth/auth-gate";
import {
  completeCaptainSetup,
  fetchCaptainSetup,
  patchCaptainSetup,
  startCaptainSetup,
  uploadSetupImage,
  type CaptainSetupState,
} from "@/features/captain-setup/captain-setup-api";
import {
  VEHICLE_PRESETS,
  type VehiclePresetId,
} from "@/features/details-setup/earnings-estimate";
import type { DriverVehicle } from "@/features/onboarding/types";
import { mediaUrl as toMediaUrl } from "@/lib/media-url";
import { ApiError } from "@/services/api/client";

const ease = [0.22, 1, 0.36, 1] as const;

type WizardStep = "welcome" | "nic" | "vehicle" | "plate" | "photos" | "submit";

const fieldClass =
  "h-12 w-full rounded-[14px] bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3.5 text-[15px] text-[var(--color-fg)] outline-none focus:shadow-[0_0_0_1.5px_var(--color-brand)]";

const labelClass =
  "mb-1.5 block text-[12px] font-semibold text-[var(--color-fg-muted)]";

function mediaUrl(path: string) {
  return toMediaUrl(path) ?? path;
}

function newVehicle(presetId: VehiclePresetId = "corolla"): DriverVehicle & {
  presetId: VehiclePresetId;
} {
  const preset = VEHICLE_PRESETS.find((item) => item.id === presetId)!;
  return {
    id: crypto.randomUUID(),
    presetId,
    vehicleType: preset.vehicleType,
    brand: preset.brand,
    model: preset.model,
    color: "",
    registrationNumber: "",
    seatsAvailable: preset.defaultSeats,
    photos: [],
  };
}

function inferStep(
  state: CaptainSetupState,
  vehicle: DriverVehicle | undefined,
): WizardStep {
  if (!state.inProgress && !state.isCaptain) return "welcome";
  if (!state.nic?.trim()) return "nic";
  if (!vehicle?.brand?.trim() || !vehicle.model?.trim() || !vehicle.color?.trim()) {
    return "vehicle";
  }
  if (!vehicle.registrationNumber?.trim()) return "plate";
  if (
    !state.avatarUrl?.trim() ||
    !vehicle.photos?.length ||
    vehicle.photos.length < 2
  ) {
    return "photos";
  }
  return "submit";
}

function CaptainSetupFlow() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [server, setServer] = useState<CaptainSetupState | null>(null);
  const [step, setStep] = useState<WizardStep>("welcome");
  const [vehicles, setVehicles] = useState<
    Array<DriverVehicle & { presetId?: VehiclePresetId }>
  >([newVehicle("corolla")]);
  const [nic, setNic] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const primary = vehicles[0];

  useEffect(() => {
    void (async () => {
      const state = await fetchCaptainSetup();
      if (state.isCaptain) {
        router.replace(
          state.completed ? routes.driverDashboard : routes.detailsSetup,
        );
        return;
      }
      setServer(state);
      setNic(state.nic ?? "");
      setAvatarUrl(state.avatarUrl ?? null);
      if (state.vehicles.length) {
        setVehicles(
          state.vehicles.map((vehicle) => ({
            ...vehicle,
            presetId: (VEHICLE_PRESETS.find(
              (preset) =>
                preset.model.toLowerCase() === (vehicle.model ?? "").toLowerCase() ||
                preset.brand.toLowerCase() === (vehicle.brand ?? "").toLowerCase(),
            )?.id ?? "other") as VehiclePresetId,
          })),
        );
      }
      setStep(inferStep(state, state.vehicles[0]));
    })().catch(() => router.replace(routes.signIn));
  }, [router]);

  const stepIndex = useMemo(() => {
    const order: WizardStep[] = ["welcome", "nic", "vehicle", "plate", "photos", "submit"];
    return order.indexOf(step) + 1;
  }, [step]);

  async function persist(patch: {
    step?: string;
    nic?: string;
    avatarUrl?: string | null;
    vehicles?: DriverVehicle[];
  }) {
    const next = await patchCaptainSetup(patch);
    setServer(next);
    return next;
  }

  async function persistVehicleStep(nextStep: WizardStep, stepKey: string) {
    const { presetId: _presetId, ...rest } = vehicles[0] ?? newVehicle();
    await persist({
      step: stepKey,
      nic: nic.trim() || undefined,
      avatarUrl: avatarUrl ?? undefined,
      vehicles: [{ ...rest, id: rest.id || crypto.randomUUID() }],
    });
    setStep(nextStep);
  }

  async function onUploadAvatar(file: File) {
    const { url } = await uploadSetupImage(file);
    setAvatarUrl(url);
    await persist({ step: "captain_photos", avatarUrl: url });
  }

  async function onUploadVehiclePhoto(file: File) {
    if (!primary) return;
    const { url } = await uploadSetupImage(file);
    const photos = [...(primary.photos ?? []), url].slice(0, 4);
    setVehicles((list) =>
      list.map((vehicle, index) =>
        index === 0 ? { ...vehicle, photos } : vehicle,
      ),
    );
    const { presetId: _presetId, ...rest } = { ...primary, photos };
    await persist({
      step: "captain_photos",
      vehicles: [rest],
    });
  }

  async function onSubmit() {
    setBusy(true);
    setError(null);
    try {
      const { presetId: _presetId, ...rest } = primary ?? newVehicle();
      await persist({
        step: "captain_submit",
        nic: nic.trim(),
        avatarUrl,
        vehicles: [rest],
      });
      await completeCaptainSetup();
      router.replace(routes.driverDashboard);
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Couldn’t complete Captain registration.",
      );
      setBusy(false);
    }
  }

  if (!server) {
    return (
      <div className="flex min-h-svh items-center justify-center text-[14px] text-[var(--color-fg-muted)]">
        Loading…
      </div>
    );
  }

  return (
    <div className="relative min-h-svh overflow-hidden">
      <PremiumAtmosphere />
      <main className="relative mx-auto flex min-h-svh max-w-lg flex-col justify-center px-5 py-10">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease }}
          className="rounded-[28px] bg-[color-mix(in_srgb,var(--color-bg)_82%,transparent)] p-6 shadow-[var(--elev-2)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] backdrop-blur-md"
        >
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--color-brand)]">
            {APP_NAME} · {ROLE.captain.label}
          </p>

          {step !== "welcome" ? (
            <p className="mt-2 text-[12px] text-[var(--color-fg-muted)]">
              Step {stepIndex} of 6
            </p>
          ) : null}

          {step === "welcome" ? (
            <>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-[1.85rem] font-semibold tracking-[-0.03em] text-[var(--color-fg)]">
                Register my car
              </h1>
              <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
                Become a {ROLE.captain.label} on the same profile — no second account.
                We review NIC, your photo, and car details before you can publish routes.
              </p>
              <ul className="mt-4 list-disc space-y-1 pl-5 text-[13px] text-[var(--color-fg-muted)]">
                <li>CNIC / NIC number</li>
                <li>Vehicle brand, model, color, and plate</li>
                <li>Your face photo and at least 2 car photos</li>
              </ul>
              <p className="mt-4 text-[13px] text-[var(--color-fg-muted)]">
                You stay a {ROLE.circler.label} until everything is saved and submitted.
              </p>
              <Button
                type="button"
                size="lg"
                className="mt-6 w-full"
                disabled={busy}
                onClick={() => {
                  void (async () => {
                    setBusy(true);
                    setError(null);
                    try {
                      const next = await startCaptainSetup();
                      setServer(next);
                      setStep("nic");
                    } catch (err) {
                      setError(
                        err instanceof ApiError || err instanceof Error
                          ? err.message
                          : "Couldn’t start Captain setup.",
                      );
                    } finally {
                      setBusy(false);
                    }
                  })();
                }}
              >
                Become a {ROLE.captain.label}
              </Button>
              <Button asChild variant="ghost" size="sm" className="mt-3 w-full">
                <Link href={routes.riderProfile}>Back to profile</Link>
              </Button>
            </>
          ) : null}

          {step === "nic" ? (
            <>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-[1.65rem] font-semibold text-[var(--color-fg)]">
                CNIC / NIC
              </h1>
              <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
                Required for Captain verification. Saved securely on your profile.
              </p>
              <div className="mt-5">
                <label className={labelClass} htmlFor="captain-nic">
                  NIC number
                </label>
                <input
                  id="captain-nic"
                  className={fieldClass}
                  value={nic}
                  onChange={(e) => setNic(e.target.value)}
                  placeholder="3520212345671"
                  inputMode="numeric"
                />
              </div>
              <div className="mt-5 flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  className="flex-1"
                  onClick={() => setStep("welcome")}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  size="lg"
                  className="flex-1"
                  disabled={busy || nic.trim().length < 5}
                  onClick={() => {
                    void (async () => {
                      setBusy(true);
                      setError(null);
                      try {
                        await persist({ step: "captain_nic", nic: nic.trim() });
                        setStep("vehicle");
                      } catch (err) {
                        setError(
                          err instanceof ApiError || err instanceof Error
                            ? err.message
                            : "Couldn’t save NIC.",
                        );
                      } finally {
                        setBusy(false);
                      }
                    })();
                  }}
                >
                  Continue
                </Button>
              </div>
            </>
          ) : null}

          {step === "vehicle" ? (
            <>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-[1.65rem] font-semibold text-[var(--color-fg)]">
                Your vehicle
              </h1>
              <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
                Tell us about the car you&apos;ll share on commutes.
              </p>
              <div className="mt-5 flex flex-col gap-3">
                <div>
                  <label className={labelClass} htmlFor="captain-brand">
                    Brand
                  </label>
                  <input
                    id="captain-brand"
                    className={fieldClass}
                    value={primary?.brand ?? ""}
                    onChange={(e) =>
                      setVehicles((list) =>
                        list.map((vehicle, index) =>
                          index === 0
                            ? { ...vehicle, brand: e.target.value }
                            : vehicle,
                        ),
                      )
                    }
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="captain-model">
                    Model
                  </label>
                  <input
                    id="captain-model"
                    className={fieldClass}
                    value={primary?.model ?? ""}
                    onChange={(e) =>
                      setVehicles((list) =>
                        list.map((vehicle, index) =>
                          index === 0
                            ? { ...vehicle, model: e.target.value }
                            : vehicle,
                        ),
                      )
                    }
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="captain-color">
                    Color
                  </label>
                  <input
                    id="captain-color"
                    className={fieldClass}
                    value={primary?.color ?? ""}
                    onChange={(e) =>
                      setVehicles((list) =>
                        list.map((vehicle, index) =>
                          index === 0
                            ? { ...vehicle, color: e.target.value }
                            : vehicle,
                        ),
                      )
                    }
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="captain-seats">
                    Empty seats to share
                  </label>
                  <input
                    id="captain-seats"
                    type="number"
                    min={1}
                    max={6}
                    className={fieldClass}
                    value={primary?.seatsAvailable ?? 3}
                    onChange={(e) =>
                      setVehicles((list) =>
                        list.map((vehicle, index) =>
                          index === 0
                            ? {
                                ...vehicle,
                                seatsAvailable: Number(e.target.value) || 1,
                              }
                            : vehicle,
                        ),
                      )
                    }
                  />
                </div>
              </div>
              <div className="mt-5 flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  className="flex-1"
                  onClick={() => setStep("nic")}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  size="lg"
                  className="flex-1"
                  disabled={
                    busy ||
                    !primary?.brand?.trim() ||
                    !primary?.model?.trim() ||
                    !primary?.color?.trim()
                  }
                  onClick={() => {
                    void (async () => {
                      setBusy(true);
                      setError(null);
                      try {
                        await persistVehicleStep("plate", "captain_vehicle");
                      } catch (err) {
                        setError(
                          err instanceof ApiError || err instanceof Error
                            ? err.message
                            : "Couldn’t save vehicle.",
                        );
                      } finally {
                        setBusy(false);
                      }
                    })();
                  }}
                >
                  Continue
                </Button>
              </div>
            </>
          ) : null}

          {step === "plate" ? (
            <>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-[1.65rem] font-semibold text-[var(--color-fg)]">
                Registration plate
              </h1>
              <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
                Must match your vehicle registration documents.
              </p>
              <div className="mt-5">
                <label className={labelClass} htmlFor="captain-plate">
                  Plate number
                </label>
                <input
                  id="captain-plate"
                  className={fieldClass}
                  value={primary?.registrationNumber ?? ""}
                  onChange={(e) =>
                    setVehicles((list) =>
                      list.map((vehicle, index) =>
                        index === 0
                          ? {
                              ...vehicle,
                              registrationNumber: e.target.value.toUpperCase(),
                            }
                          : vehicle,
                      ),
                    )
                  }
                  autoCapitalize="characters"
                  placeholder="LEA-1234"
                />
              </div>
              <div className="mt-5 flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  className="flex-1"
                  onClick={() => setStep("vehicle")}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  size="lg"
                  className="flex-1"
                  disabled={busy || (primary?.registrationNumber?.trim().length ?? 0) < 3}
                  onClick={() => {
                    void (async () => {
                      setBusy(true);
                      setError(null);
                      try {
                        await persistVehicleStep("photos", "captain_plate");
                      } catch (err) {
                        setError(
                          err instanceof ApiError || err instanceof Error
                            ? err.message
                            : "Couldn’t save plate.",
                        );
                      } finally {
                        setBusy(false);
                      }
                    })();
                  }}
                >
                  Continue
                </Button>
              </div>
            </>
          ) : null}

          {step === "photos" ? (
            <>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-[1.65rem] font-semibold text-[var(--color-fg)]">
                Photos for trust
              </h1>
              <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
                Add your face photo and at least 2 clear car photos.
              </p>
              <div className="mt-5 rounded-[20px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] p-4">
                <p className="text-[13px] font-semibold text-[var(--color-fg)]">
                  Your photo
                </p>
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={mediaUrl(avatarUrl)}
                    alt="Your profile"
                    className="mt-3 size-24 rounded-full object-cover"
                  />
                ) : null}
                <label className="mt-3 inline-flex cursor-pointer text-[13px] font-medium text-[var(--color-brand)]">
                  {avatarUrl ? "Replace photo" : "Upload face photo"}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      void onUploadAvatar(file).catch((uploadError) =>
                        setError(
                          uploadError instanceof Error
                            ? uploadError.message
                            : "Upload failed",
                        ),
                      );
                    }}
                  />
                </label>
              </div>
              <div className="mt-4 rounded-[20px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] p-4">
                <p className="text-[13px] font-semibold text-[var(--color-fg)]">
                  Car photos · {primary?.brand} {primary?.model}
                </p>
                <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
                  At least 2 (front / side). Max 4.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(primary?.photos ?? []).map((photo) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={photo}
                      src={mediaUrl(photo)}
                      alt="Vehicle"
                      className="size-20 rounded-[12px] object-cover"
                    />
                  ))}
                </div>
                <label className="mt-3 inline-flex cursor-pointer text-[13px] font-medium text-[var(--color-brand)]">
                  Add car photo
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      void onUploadVehiclePhoto(file).catch((uploadError) =>
                        setError(
                          uploadError instanceof Error
                            ? uploadError.message
                            : "Upload failed",
                        ),
                      );
                    }}
                  />
                </label>
              </div>
              <div className="mt-5 flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  className="flex-1"
                  onClick={() => setStep("plate")}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  size="lg"
                  className="flex-1"
                  disabled={
                    busy ||
                    !avatarUrl?.trim() ||
                    (primary?.photos?.length ?? 0) < 2
                  }
                  onClick={() => setStep("submit")}
                >
                  Review
                </Button>
              </div>
            </>
          ) : null}

          {step === "submit" ? (
            <>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-[1.65rem] font-semibold text-[var(--color-fg)]">
                Submit for review
              </h1>
              <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
                Confirm your details. Captain mode activates only after a valid submission.
              </p>
              <div className="mt-5 rounded-[18px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-4 py-3 text-[14px] text-[var(--color-fg)]">
                <p className="font-semibold">
                  {[primary?.color, primary?.brand, primary?.model]
                    .filter(Boolean)
                    .join(" ")}
                </p>
                <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
                  {primary?.registrationNumber?.toUpperCase()} · NIC on file ·{" "}
                  {primary?.photos?.length ?? 0} car photo
                  {(primary?.photos?.length ?? 0) === 1 ? "" : "s"}
                </p>
              </div>
              <p className="mt-4 text-[13px] text-[var(--color-fg-muted)]">
                Our team reviews new Captains. You can edit vehicles later from setup without
                losing approval if nothing material changed.
              </p>
              <Button
                type="button"
                size="lg"
                className="mt-6 w-full"
                disabled={busy || !server.readyToSubmit}
                onClick={() => void onSubmit()}
              >
                {busy ? "Submitting…" : `Activate ${ROLE.captain.label} mode`}
                <ArrowRight className="ml-2 size-4" />
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                className="mt-3 w-full"
                disabled={busy}
                onClick={() => setStep("photos")}
              >
                Back
              </Button>
            </>
          ) : null}

          {error ? (
            <p className="mt-4 text-[13px] text-[var(--color-danger)]" role="alert">
              {error}
            </p>
          ) : null}

          {server.validationError && step === "submit" ? (
            <p className="mt-2 text-[13px] text-[var(--color-danger)]" role="alert">
              {server.validationError}
            </p>
          ) : null}
        </motion.div>
      </main>
    </div>
  );
}

export function CaptainSetupPage() {
  return (
    <AuthGate expectStep="ready">
      <CaptainSetupFlow />
    </AuthGate>
  );
}
