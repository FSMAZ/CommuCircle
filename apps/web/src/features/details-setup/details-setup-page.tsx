"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { PremiumAtmosphere } from "@/components/app/premium-atmosphere";
import { AuthInput, AuthLabel } from "@/components/auth/auth-field";
import { APP_NAME } from "@/constants/app";
import { routes } from "@/constants/routes";
import { AuthGate } from "@/features/auth/auth-gate";
import { getMe } from "@/features/auth/api";
import {
  requestEmailVerification,
  confirmEmailVerification,
} from "@/features/auth/api";
import {
  completeDetailsSetup,
  fetchDetailsSetup,
  saveDetailsSetup,
  uploadSetupImage,
  type DetailsSetupDraft,
} from "@/features/details-setup/details-setup-api";
import {
  VEHICLE_PRESETS,
  estimateFleet,
  estimateForPreset,
  formatPkr,
  type VehiclePresetId,
} from "@/features/details-setup/earnings-estimate";
import type { DriverVehicle } from "@/features/onboarding/types";
import {
  confirmPhoneVerification,
  requestPhoneVerification,
} from "@/features/onboarding/api";
import { mediaUrl as toMediaUrl } from "@/lib/media-url";
import { ApiError } from "@/services/api/client";

const ease = [0.22, 1, 0.36, 1] as const;

type Step =
  "welcome" | "vehicles" | "plates" | "photos" | "verify" | "earnings" | "done";

function mediaUrl(path: string) {
  return toMediaUrl(path) ?? path;
}

function newVehicle(presetId: VehiclePresetId = "corolla"): DriverVehicle & {
  presetId: VehiclePresetId;
} {
  const p = VEHICLE_PRESETS.find((x) => x.id === presetId)!;
  return {
    id: crypto.randomUUID(),
    presetId,
    vehicleType: p.vehicleType,
    brand: p.brand,
    model: p.model,
    color: "",
    registrationNumber: "",
    seatsAvailable: p.defaultSeats,
    photos: [],
  };
}

function DetailsFlow() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState<DetailsSetupDraft | null>(null);
  const [step, setStep] = useState<Step>("welcome");
  const [vehicles, setVehicles] = useState<
    Array<DriverVehicle & { presetId?: VehiclePresetId }>
  >([newVehicle("corolla")]);
  const [nic, setNic] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneOtp, setPhoneOtp] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [phoneSent, setPhoneSent] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [devPhone, setDevPhone] = useState<string | null>(null);
  const [devEmail, setDevEmail] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const me = await getMe();
      if (me.detailsSetupCompleted) {
        router.replace(
          me.hasVehicle ? routes.driverDashboard : routes.riderDashboard,
        );
        return;
      }
      const d = await fetchDetailsSetup();
      setDraft(d);
      setNic(d.nic ?? "");
      setAvatarUrl(d.avatarUrl ?? null);
      if (d.vehicles?.length) {
        setVehicles(
          d.vehicles.map((v) => ({
            ...v,
            presetId: (VEHICLE_PRESETS.find(
              (p) =>
                p.model.toLowerCase() === (v.model ?? "").toLowerCase() ||
                p.brand.toLowerCase() === (v.brand ?? "").toLowerCase(),
            )?.id ?? "other") as VehiclePresetId,
          })),
        );
      }
      if (d.hasVehicle === false) setStep("verify");
    })().catch(() => router.replace(routes.signIn));
  }, [router]);

  const estimate = useMemo(
    () =>
      estimateFleet(
        vehicles.map((v) => ({
          presetId: v.presetId,
          seats: v.seatsAvailable,
        })),
      ),
    [vehicles],
  );

  async function persistVehicles() {
    await saveDetailsSetup({
      nic: nic.trim() || undefined,
      avatarUrl: avatarUrl ?? undefined,
      vehicles: vehicles.map(({ presetId: _p, ...rest }) => rest),
    });
  }

  async function onUploadAvatar(file: File) {
    const { url } = await uploadSetupImage(file);
    setAvatarUrl(url);
    await saveDetailsSetup({ avatarUrl: url });
  }

  async function onUploadVehiclePhoto(vehicleId: string, file: File) {
    const { url } = await uploadSetupImage(file);
    setVehicles((list) =>
      list.map((v) =>
        v.id === vehicleId
          ? { ...v, photos: [...(v.photos ?? []), url].slice(0, 4) }
          : v,
      ),
    );
  }

  if (!draft) {
    return (
      <div className="relative flex min-h-svh items-center justify-center bg-[var(--color-bg)]">
        <PremiumAtmosphere dense />
        <p className="relative z-10 text-[15px] text-[var(--color-fg-muted)]">
          Loading…
        </p>
      </div>
    );
  }

  const isDriver = draft.hasVehicle === true;

  return (
    <div className="relative min-h-svh overflow-x-hidden bg-[var(--color-bg)]">
      <PremiumAtmosphere />
      <header className="relative z-20 px-6 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <p className="font-[family-name:var(--font-display)] text-[1.2rem] font-extrabold tracking-tight text-[var(--cc-color-1)]">
          {APP_NAME}
        </p>
        <p className="mt-0.5 text-[13px] text-[var(--color-fg-muted)]">
          Profile details · {draft.displayName.split(" ")[0]}
        </p>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-lg px-6 pt-8 pb-16">
        <motion.div
          key={step}
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease }}
        >
          {step === "welcome" ? (
            <>
              <h1 className="font-[family-name:var(--font-display)] text-[2.2rem] leading-[1.1] font-extrabold tracking-[-0.04em] text-[var(--cc-color-1)]">
                A few details next
              </h1>
              <p className="mt-3 max-w-[32ch] text-[15px] leading-relaxed text-[var(--color-fg-muted)]">
                {isDriver
                  ? "Add vehicles, photos of you and the car, NIC, then verify contact. Admin reviews before you go live."
                  : "Verify your phone and email so people sharing seats can reach you safely."}
              </p>
              <Button
                size="lg"
                className="mt-10 h-14 w-full"
                onClick={() => setStep(isDriver ? "vehicles" : "verify")}
              >
                Continue
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </>
          ) : null}

          {step === "vehicles" ? (
            <>
              <h1 className="font-[family-name:var(--font-display)] text-[1.85rem] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
                Your vehicles
              </h1>
              <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
                Select one or more. Tap a model to add it.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2">
                {VEHICLE_PRESETS.filter((p) => p.id !== "other").map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      setVehicles((list) => [...list, newVehicle(p.id)])
                    }
                    className="rounded-[16px] bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)] px-3 py-3 text-left text-[13px] font-medium text-[var(--color-fg)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
                  >
                    {p.label}
                    <span className="mt-1 block text-[11px] text-[var(--color-fg-muted)]">
                      ~{formatPkr(estimateForPreset(p.id).monthlyPkr)}/mo idea
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-6 flex flex-col gap-3">
                {vehicles.map((v, index) => (
                  <div
                    key={v.id}
                    className="rounded-[20px] bg-[color-mix(in_srgb,var(--color-bg)_80%,transparent)] p-4 ring-1 ring-[color-mix(in_srgb,var(--color-fg)_7%,transparent)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[15px] font-semibold text-[var(--color-fg)]">
                          {v.brand} {v.model}
                        </p>
                        <p className="text-[12px] text-[var(--color-fg-muted)]">
                          Vehicle {index + 1}
                        </p>
                      </div>
                      {vehicles.length > 1 ? (
                        <button
                          type="button"
                          aria-label="Remove"
                          onClick={() =>
                            setVehicles((list) =>
                              list.filter((x) => x.id !== v.id),
                            )
                          }
                        >
                          <Trash2 className="size-4 text-[var(--color-fg-muted)]" />
                        </button>
                      ) : null}
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div>
                        <AuthLabel htmlFor={`color-${v.id}`}>Color</AuthLabel>
                        <AuthInput
                          id={`color-${v.id}`}
                          value={v.color ?? ""}
                          placeholder="White"
                          onChange={(e) =>
                            setVehicles((list) =>
                              list.map((x) =>
                                x.id === v.id
                                  ? { ...x, color: e.target.value }
                                  : x,
                              ),
                            )
                          }
                        />
                      </div>
                      <div>
                        <AuthLabel htmlFor={`seats-${v.id}`}>
                          Seats to share
                        </AuthLabel>
                        <AuthInput
                          id={`seats-${v.id}`}
                          inputMode="numeric"
                          value={String(v.seatsAvailable ?? 3)}
                          onChange={(e) =>
                            setVehicles((list) =>
                              list.map((x) =>
                                x.id === v.id
                                  ? {
                                      ...x,
                                      seatsAvailable: Math.max(
                                        1,
                                        Math.min(
                                          6,
                                          Number(e.target.value) || 1,
                                        ),
                                      ),
                                    }
                                  : x,
                              ),
                            )
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-[var(--color-brand)]"
                onClick={() =>
                  setVehicles((list) => [...list, newVehicle("other")])
                }
              >
                <Plus className="size-3.5" />
                Add another vehicle
              </button>

              <Button
                size="lg"
                className="mt-8 h-12 w-full"
                disabled={!vehicles.length || busy}
                onClick={() => {
                  void (async () => {
                    setBusy(true);
                    setError(null);
                    try {
                      await persistVehicles();
                      setStep("plates");
                    } catch (err) {
                      setError(
                        err instanceof ApiError
                          ? err.message
                          : "Couldn’t save vehicles.",
                      );
                    } finally {
                      setBusy(false);
                    }
                  })();
                }}
              >
                Continue
              </Button>
            </>
          ) : null}

          {step === "plates" ? (
            <>
              <h1 className="font-[family-name:var(--font-display)] text-[1.85rem] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
                NIC & registration
              </h1>
              <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
                Needed for trust. Routes come later when you publish a drive.
              </p>
              <div className="mt-6">
                <AuthLabel htmlFor="nic">NIC / CNIC</AuthLabel>
                <AuthInput
                  id="nic"
                  value={nic}
                  placeholder="42101-1234567-1"
                  onChange={(e) => setNic(e.target.value)}
                />
              </div>
              <div className="mt-4 flex flex-col gap-3">
                {vehicles.map((v, i) => (
                  <div key={v.id}>
                    <AuthLabel htmlFor={`plate-${v.id}`}>
                      Plate · {v.brand} {v.model} (#{i + 1})
                    </AuthLabel>
                    <AuthInput
                      id={`plate-${v.id}`}
                      value={v.registrationNumber ?? ""}
                      placeholder="ABC-123"
                      onChange={(e) =>
                        setVehicles((list) =>
                          list.map((x) =>
                            x.id === v.id
                              ? { ...x, registrationNumber: e.target.value }
                              : x,
                          ),
                        )
                      }
                    />
                  </div>
                ))}
              </div>
              <Button
                size="lg"
                className="mt-8 h-12 w-full"
                disabled={busy || nic.trim().length < 5}
                onClick={() => {
                  void (async () => {
                    setBusy(true);
                    setError(null);
                    try {
                      await persistVehicles();
                      setStep("photos");
                    } catch (err) {
                      setError(
                        err instanceof ApiError
                          ? err.message
                          : "Couldn’t save details.",
                      );
                    } finally {
                      setBusy(false);
                    }
                  })();
                }}
              >
                Continue
              </Button>
            </>
          ) : null}

          {step === "photos" ? (
            <>
              <h1 className="font-[family-name:var(--font-display)] text-[1.85rem] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
                Photos for trust
              </h1>
              <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
                Riders see your face and car before they ask for a seat. Clear
                daylight photos work best.
              </p>

              <div className="mt-6 rounded-[20px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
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
                      void onUploadAvatar(file).catch((err) =>
                        setError(
                          err instanceof Error ? err.message : "Upload failed",
                        ),
                      );
                    }}
                  />
                </label>
              </div>

              <div className="mt-4 flex flex-col gap-4">
                {vehicles.map((v, i) => (
                  <div
                    key={v.id}
                    className="rounded-[20px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
                  >
                    <p className="text-[13px] font-semibold text-[var(--color-fg)]">
                      Car photos · {v.brand} {v.model} (#{i + 1})
                    </p>
                    <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
                      At least 2 (front / side). Max 4.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(v.photos ?? []).map((p) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={p}
                          src={mediaUrl(p)}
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
                          void onUploadVehiclePhoto(v.id, file).catch((err) =>
                            setError(
                              err instanceof Error
                                ? err.message
                                : "Upload failed",
                            ),
                          );
                        }}
                      />
                    </label>
                  </div>
                ))}
              </div>

              <Button
                size="lg"
                className="mt-8 h-12 w-full"
                disabled={
                  busy ||
                  !avatarUrl ||
                  vehicles.some((v) => (v.photos?.length ?? 0) < 2)
                }
                onClick={() => {
                  void (async () => {
                    setBusy(true);
                    setError(null);
                    try {
                      await persistVehicles();
                      setStep("verify");
                    } catch (err) {
                      setError(
                        err instanceof ApiError
                          ? err.message
                          : "Couldn’t save photos.",
                      );
                    } finally {
                      setBusy(false);
                    }
                  })();
                }}
              >
                Continue
              </Button>
            </>
          ) : null}

          {step === "verify" ? (
            <>
              <h1 className="font-[family-name:var(--font-display)] text-[1.85rem] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
                Verify contact
              </h1>
              <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
                Phone and email verification unlock Call / WhatsApp after a seat
                is accepted.
              </p>

              <section className="mt-6 rounded-[20px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
                <p className="text-[13px] font-semibold text-[var(--color-fg)]">
                  Phone · {draft.phoneE164 ?? "Add a number"}
                </p>
                {draft.phoneVerified ? (
                  <p className="mt-1 text-[13px] text-[var(--color-brand)]">
                    Verified
                  </p>
                ) : (
                  <div className="mt-3 flex flex-col gap-2">
                    {phoneSent ? (
                      <AuthInput
                        value={phoneOtp}
                        placeholder="6-digit code"
                        inputMode="numeric"
                        maxLength={6}
                        onChange={(e) =>
                          setPhoneOtp(
                            e.target.value.replace(/\D/g, "").slice(0, 6),
                          )
                        }
                      />
                    ) : null}
                    {devPhone ? (
                      <p className="text-[12px] text-[var(--color-fg-muted)]">
                        Local code: {devPhone}
                      </p>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy || !draft.phoneE164}
                      onClick={() => {
                        void (async () => {
                          setBusy(true);
                          setError(null);
                          try {
                            if (!phoneSent) {
                              const res = await requestPhoneVerification(
                                draft.phoneE164!,
                              );
                              setPhoneSent(true);
                              if (res.devCode) {
                                setDevPhone(res.devCode);
                                setPhoneOtp(res.devCode);
                              }
                            } else {
                              await confirmPhoneVerification(phoneOtp);
                              setDraft(await fetchDetailsSetup());
                            }
                          } catch (err) {
                            setError(
                              err instanceof ApiError
                                ? err.message
                                : "Phone verify failed.",
                            );
                          } finally {
                            setBusy(false);
                          }
                        })();
                      }}
                    >
                      {phoneSent ? "Confirm phone" : "Send phone code"}
                    </Button>
                  </div>
                )}
              </section>

              <section className="mt-3 rounded-[20px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
                <p className="text-[13px] font-semibold text-[var(--color-fg)]">
                  Email · {draft.email}
                </p>
                {draft.emailVerified ? (
                  <p className="mt-1 text-[13px] text-[var(--color-brand)]">
                    Verified
                  </p>
                ) : (
                  <div className="mt-3 flex flex-col gap-2">
                    {emailSent ? (
                      <AuthInput
                        value={emailOtp}
                        placeholder="6-digit code"
                        inputMode="numeric"
                        maxLength={6}
                        onChange={(e) =>
                          setEmailOtp(
                            e.target.value.replace(/\D/g, "").slice(0, 6),
                          )
                        }
                      />
                    ) : null}
                    {devEmail ? (
                      <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
                        Local code: {devEmail}
                      </p>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => {
                        void (async () => {
                          setBusy(true);
                          setError(null);
                          try {
                            if (!emailSent) {
                              const res = await requestEmailVerification();
                              setEmailSent(true);
                              if (res.devCode) {
                                setDevEmail(res.devCode);
                                setEmailOtp(res.devCode);
                              }
                            } else {
                              await confirmEmailVerification(emailOtp);
                              setDraft(await fetchDetailsSetup());
                            }
                          } catch (err) {
                            setError(
                              err instanceof ApiError
                                ? err.message
                                : "Email verify failed.",
                            );
                          } finally {
                            setBusy(false);
                          }
                        })();
                      }}
                    >
                      {emailSent ? "Confirm email" : "Send email code"}
                    </Button>
                  </div>
                )}
              </section>

              <Button
                size="lg"
                className="mt-8 h-12 w-full"
                onClick={() => setStep(isDriver ? "earnings" : "done")}
              >
                {isDriver ? "See earning idea" : "Finish"}
              </Button>
              <button
                type="button"
                className="mt-3 w-full text-center text-[12px] text-[var(--color-fg-muted)]"
                onClick={() => setStep(isDriver ? "earnings" : "done")}
              >
                Skip for now
              </button>
            </>
          ) : null}

          {step === "earnings" ? (
            <>
              <h1 className="font-[family-name:var(--font-display)] text-[1.85rem] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
                Earning expectation
              </h1>
              <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
                Based on your seats and typical fill rates. This is an idea
                only, not a confirmation or guarantee.
              </p>
              <div className="mt-8 rounded-[28px] bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] px-5 py-6">
                <p className="text-[12px] font-semibold tracking-[0.14em] text-[var(--color-brand)] uppercase">
                  Monthly idea
                </p>
                <p className="mt-2 font-[family-name:var(--font-display)] text-[2.6rem] font-extrabold tracking-[-0.04em] text-[var(--cc-color-1)]">
                  {formatPkr(estimate.monthlyPkr)}
                </p>
                <p className="mt-2 text-[13px] text-[var(--color-fg-muted)]">
                  About {formatPkr(estimate.dailyPkr)} per workday
                </p>
                <p className="mt-4 text-[12px] leading-relaxed text-[var(--color-fg-muted)]">
                  {estimate.formulaLabel}
                </p>
              </div>
              <p className="mt-4 text-[12px] text-[var(--color-fg-muted)]">
                Example: a Corolla sharing 3 seats on busy weekday corridors
                often lands near Rs 30,000 / month under this model.
              </p>
              <Button
                size="lg"
                className="mt-8 h-12 w-full"
                disabled={busy}
                onClick={() => setStep("done")}
              >
                Looks good
              </Button>
            </>
          ) : null}

          {step === "done" ? (
            <>
              <h1 className="font-[family-name:var(--font-display)] text-[1.85rem] font-extrabold tracking-[-0.03em] text-[var(--cc-color-1)]">
                {isDriver ? "Submitted for review" : "You’re ready"}
              </h1>
              <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
                {isDriver
                  ? "An admin checks your photos and NIC before riders can find you. You can prepare your daily drive while waiting."
                  : "Your dashboard opens next. Search for a seat on your corridor anytime."}
              </p>

              {isDriver ? (
                <div className="mt-6 rounded-[22px] bg-[var(--color-bg-elevated)] p-5 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
                  <p className="text-[12px] font-semibold tracking-[0.14em] text-[var(--color-brand)] uppercase">
                    Preview · as riders see you
                  </p>
                  <div className="mt-4 flex items-start gap-3">
                    {avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={mediaUrl(avatarUrl)}
                        alt=""
                        className="size-14 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex size-14 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] text-[var(--color-brand)]">
                        You
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-[16px] font-semibold text-[var(--color-fg)]">
                        Your profile
                      </p>
                      <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
                        {[
                          vehicles[0]?.color,
                          vehicles[0]?.brand,
                          vehicles[0]?.model,
                        ]
                          .filter(Boolean)
                          .join(" ") || "Shared vehicle"}
                        {" · "}
                        {vehicles[0]?.seatsAvailable ?? 1} seats
                      </p>
                      <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
                        Price agreed with riders in chat · NIC on file when
                        saved
                      </p>
                    </div>
                  </div>
                  {(vehicles[0]?.photos ?? []).length ? (
                    <div className="mt-3 flex gap-2 overflow-x-auto">
                      {vehicles[0]!.photos!.slice(0, 4).map((p) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={p}
                          src={mediaUrl(p)}
                          alt=""
                          className="size-16 shrink-0 rounded-[12px] object-cover"
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              <Button
                size="lg"
                className="mt-10 h-14 w-full"
                disabled={busy}
                onClick={() => {
                  void (async () => {
                    setBusy(true);
                    setError(null);
                    try {
                      if (isDriver) await persistVehicles();
                      const me = await completeDetailsSetup();
                      router.replace(
                        me.hasVehicle
                          ? routes.driverDashboard
                          : routes.riderDashboard,
                      );
                    } catch (err) {
                      setError(
                        err instanceof ApiError
                          ? err.message
                          : "Couldn’t finish setup.",
                      );
                      setBusy(false);
                    }
                  })();
                }}
              >
                Open dashboard
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </>
          ) : null}

          {error ? (
            <p
              className="mt-4 text-[13px] text-[var(--color-danger)]"
              role="alert"
            >
              {error}
            </p>
          ) : null}
        </motion.div>
      </main>
    </div>
  );
}

export function DetailsSetupPage() {
  return (
    <AuthGate expectStep="ready">
      <DetailsFlow />
    </AuthGate>
  );
}
