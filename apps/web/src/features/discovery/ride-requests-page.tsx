"use client";

import { Button } from "@commucircle/ui";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Phone } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { routes } from "@/constants/routes";
import { AuthGate } from "@/features/auth/auth-gate";
import { getMe } from "@/features/auth/api";
import { ChatPanel } from "@/features/discovery/chat-panel";
import {
  cancelRideRequest,
  getRideRequest,
  listRideRequests,
} from "@/features/discovery/discovery-api";
import type { RideRequest } from "@/features/discovery/types";
import {
  ProfileDetailCard,
  type PersonCard,
} from "@/features/profile/profile-detail-card";
import { estimateSeatFarePkr, formatPkr } from "@/lib/commute-pricing";
import { FEEDBACK_CATEGORIES } from "@/constants/feedback";
import { apiRequest, ApiError } from "@/services/api/client";

/** Map a ride request's driver into the shared full profile card. */
function driverToPersonCard(d: RideRequest["driver"]): PersonCard {
  return {
    accountId: d.accountId,
    displayName: d.displayName,
    avatarUrl: d.avatarUrl,
    role: "captain",
    persona: d.persona,
    ratingAvg: d.ratingAvg,
    reviewCount: d.reviewCount,
    nicOnFile: d.nicOnFile,
    phoneVerified: d.phoneVerified,
    contactPhone: d.contactPhone,
    homeArea: d.homeArea,
    workArea: d.workArea,
    memberSince: d.memberSince,
    photos: d.photos,
    vehicle: {
      label: d.vehicle,
      type: d.vehicleType,
      color: d.vehicleColor,
      plate: d.vehiclePlate,
      seats: d.vehicleSeats,
    },
  };
}

/** System-suggested seat fare for this request's boarding point → destination. */
function suggestedFareForRequest(req: RideRequest): number | null {
  const pickup =
    req.stop.lat && req.stop.lng
      ? { lat: req.stop.lat, lng: req.stop.lng }
      : { lat: req.home.lat, lng: req.home.lng };
  const dropoff = { lat: req.destination.lat, lng: req.destination.lng };
  if (!pickup.lat || !dropoff.lat) return null;
  return estimateSeatFarePkr({ pickup, dropoff }).farePkr;
}

function statusLabel(status: RideRequest["status"]) {
  switch (status) {
    case "pending":
      return "Waiting for a reply";
    case "accepted":
      return "Seat confirmed";
    case "declined":
    case "rejected":
      return "Declined";
    case "cancelled":
      return "Cancelled";
  }
}

function RiderGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    void getMe()
      .then((me) => {
        if (me.hasVehicle !== false || !me.riderSetupCompleted) {
          router.replace(
            me.hasVehicle === true
              ? routes.driverDashboard
              : routes.onboardingReady,
          );
          return;
        }
        setOk(true);
      })
      .catch(() => router.replace(routes.signIn));
  }, [router]);

  if (!ok) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-[15px] text-[var(--color-fg-muted)]">
          Just a moment…
        </p>
      </div>
    );
  }

  return <>{children}</>;
}

function RequestsList() {
  const reduce = useReducedMotion();
  const [items, setItems] = useState<RideRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void listRideRequests()
      .then((data) => setItems(data.items))
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Couldn’t load."),
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto min-h-svh w-full max-w-lg px-5 pt-6 pb-16">
      <div className="flex items-center gap-2">
        <Link
          href={routes.riderDashboard}
          className="flex size-10 items-center justify-center rounded-full text-[var(--color-fg)] hover:bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
          aria-label="Back"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <h1 className="font-[family-name:var(--font-display)] text-[1.35rem] font-extrabold tracking-[-0.02em] text-[var(--cc-color-1)]">
          Your requests
        </h1>
      </div>

      {loading ? (
        <p className="mt-10 text-[15px] text-[var(--color-fg-muted)]">
          Loading…
        </p>
      ) : null}
      {error ? (
        <p className="mt-6 text-[13px] text-[var(--color-danger)]">{error}</p>
      ) : null}

      {!loading && items.length === 0 ? (
        <div className="mt-10 rounded-[22px] bg-[var(--color-bg-elevated)] p-6 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
          <p className="font-[family-name:var(--font-display)] text-[1.1rem] font-extrabold text-[var(--cc-color-1)]">
            No requests yet
          </p>
          <p className="mt-2 text-[14px] text-[var(--color-fg-muted)]">
            Find a nearby pickup and request a seat in one tap.
          </p>
          <Button asChild size="lg" className="mt-5 w-full">
            <Link href={routes.suggestedRides}>Find pickups</Link>
          </Button>
        </div>
      ) : null}

      <div className="mt-8 flex flex-col gap-3">
        {items.map((req, index) => (
          <motion.div
            key={req.id}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: reduce ? 0 : index * 0.04 }}
          >
            <Link
              href={routes.rideRequest(req.id)}
              className="block rounded-[20px] bg-[var(--color-bg-elevated)] p-5 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[15px] font-semibold text-[var(--color-fg)]">
                    {req.driver.displayName}
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
                    {req.stop.address.split(",")[0]} · {req.walkMinutes} min
                    walk
                  </p>
                </div>
                <span className="rounded-full bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-brand)]">
                  {statusLabel(req.status)}
                </span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function RequestDetail({ id }: { id: string }) {
  const router = useRouter();
  const [req, setReq] = useState<RideRequest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reportMsg, setReportMsg] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportCats, setReportCats] = useState<Set<string>>(new Set());

  useEffect(() => {
    void getRideRequest(id)
      .then(setReq)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Not found."),
      );
  }, [id]);

  async function onCancel() {
    if (!req) return;
    setBusy(true);
    try {
      const next = await cancelRideRequest(req.id);
      setReq(next);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t cancel.");
    } finally {
      setBusy(false);
    }
  }

  async function onReport() {
    if (!req?.driver.accountId) return;
    const categories = FEEDBACK_CATEGORIES.filter((c) =>
      reportCats.has(c.id),
    ).map((c) => c.label);
    setBusy(true);
    setReportMsg(null);
    try {
      const res = await apiRequest<{ message: string }>("/v1/me/reports", {
        method: "POST",
        body: {
          targetAccountId: req.driver.accountId,
          categories,
          note: `Feedback on seat request ${req.id}`,
        },
      });
      setReportMsg(res.message);
      setReportOpen(false);
      setReportCats(new Set());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t report.");
    } finally {
      setBusy(false);
    }
  }

  if (!req && !error) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-[15px] text-[var(--color-fg-muted)]">Loading…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-svh w-full max-w-lg px-5 pt-6 pb-16">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Back"
          onClick={() => router.push(routes.rideRequests)}
          className="flex size-10 items-center justify-center rounded-full text-[var(--color-fg)] hover:bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
        >
          <ArrowLeft className="size-5" />
        </button>
        <h1 className="font-[family-name:var(--font-display)] text-[1.35rem] font-extrabold tracking-[-0.02em] text-[var(--cc-color-1)]">
          Request status
        </h1>
      </div>

      {error ? (
        <p className="mt-6 text-[13px] text-[var(--color-danger)]">{error}</p>
      ) : null}

      {req ? (
        <div className="mt-8 rounded-[24px] bg-[var(--color-bg-elevated)] p-6 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
          <p className="text-[13px] font-medium tracking-[0.12em] text-[var(--color-brand)] uppercase">
            {statusLabel(req.status)}
          </p>

          <div className="mt-4">
            <ProfileDetailCard person={driverToPersonCard(req.driver)} />
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] pt-5 text-[14px]">
            <div className="flex justify-between gap-4">
              <span className="text-[var(--color-fg-muted)]">Price</span>
              <span className="max-w-[60%] text-right text-[13px] font-medium text-[var(--color-fg)]">
                {suggestedFareForRequest(req) !== null ? (
                  <>
                    <b>{formatPkr(suggestedFareForRequest(req)!)}</b> suggested
                    · agree in chat
                  </>
                ) : (
                  "Agree in chat with the driver"
                )}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[var(--color-fg-muted)]">Pickup</span>
              <span className="max-w-[60%] text-right font-medium text-[var(--color-fg)]">
                {req.stop.address}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[var(--color-fg-muted)]">Walk</span>
              <span className="font-medium text-[var(--color-fg)]">
                {req.walkMinutes} min · {req.walkMeters} m
              </span>
            </div>
            {req.stop.arrivalTime ? (
              <div className="flex justify-between gap-4">
                <span className="text-[var(--color-fg-muted)]">ETA</span>
                <span className="font-medium text-[var(--color-fg)]">
                  {req.stop.arrivalTime}
                </span>
              </div>
            ) : null}
            <div className="flex justify-between gap-4">
              <span className="text-[var(--color-fg-muted)]">Route</span>
              <span className="max-w-[60%] text-right font-medium text-[var(--color-fg)]">
                {req.route.from.split(",")[0]} → {req.route.to.split(",")[0]}
              </span>
            </div>
          </div>

          <p className="mt-6 text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
            {req.status === "pending"
              ? "Waiting for them to accept. You can message now to coordinate."
              : req.status === "accepted"
                ? "Seat confirmed. Call or chat to coordinate pickup."
                : "This request is closed. You can find another pickup anytime."}
          </p>

          {req.paymentMethod ? (
            <p className="mt-3 rounded-[14px] bg-[var(--color-bg-elevated)] px-3 py-2 text-[13px] text-[var(--color-fg)] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
              Pay via{" "}
              <span className="font-semibold capitalize">
                {req.paymentMethod === "easypaisa"
                  ? "EasyPaisa"
                  : req.paymentMethod === "jazzcash"
                    ? "JazzCash"
                    : "Cash"}
              </span>
              {req.paymentAccount ? ` · ${req.paymentAccount}` : ""}
            </p>
          ) : null}

          <ChatPanel
            rideRequestId={req.id}
            enabled={req.status === "accepted" || req.status === "pending"}
            suggestedPricePkr={suggestedFareForRequest(req)}
          />

          <div className="mt-6 flex flex-col gap-3">
            {req.status === "accepted" && req.driver.contactPhone ? (
              <>
                <Button asChild size="lg" className="w-full">
                  <a href={`tel:${req.driver.contactPhone}`}>
                    <Phone className="mr-2 size-4" />
                    Call {req.driver.displayName.split(" ")[0]}
                  </a>
                </Button>
                <Button asChild variant="ghost" size="lg" className="w-full">
                  <a
                    href={`https://wa.me/${req.driver.contactPhone.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    WhatsApp
                  </a>
                </Button>
              </>
            ) : null}
            {req.status === "accepted" && !req.driver.contactPhone ? (
              <p className="rounded-[14px] bg-[var(--color-bg-elevated)] px-3 py-2 text-[13px] text-[var(--color-fg-muted)] shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
                Seat is confirmed, but their phone isn’t on file yet. Ask them
                to add it in setup — chat still works above.
              </p>
            ) : null}
            {req.status === "pending" ? (
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="w-full"
                disabled={busy}
                onClick={() => void onCancel()}
              >
                {busy ? "Cancelling…" : "Cancel request"}
              </Button>
            ) : null}
            {req.driver.accountId && !reportMsg ? (
              !reportOpen ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  className="w-full"
                  disabled={busy}
                  onClick={() => setReportOpen(true)}
                >
                  Report / give feedback
                </Button>
              ) : (
                <div className="rounded-[18px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_12px_30px_-26px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)]">
                  <p className="text-[13px] font-semibold text-[var(--color-fg)]">
                    What went wrong?
                  </p>
                  <p className="mt-0.5 text-[12px] text-[var(--color-fg-muted)]">
                    Pick anything that applies. This stays private and helps
                    keep CommuCircle safe.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {FEEDBACK_CATEGORIES.map((cat) => {
                      const active = reportCats.has(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() =>
                            setReportCats((prev) => {
                              const next = new Set(prev);
                              if (next.has(cat.id)) next.delete(cat.id);
                              else next.add(cat.id);
                              return next;
                            })
                          }
                          className={[
                            "rounded-full px-3 py-1.5 text-[12px] font-medium transition",
                            active
                              ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                              : "bg-[color-mix(in_srgb,var(--color-bg)_88%,transparent)] text-[var(--color-fg)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_10%,transparent)]",
                          ].join(" ")}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="lg"
                      className="flex-1"
                      disabled={busy}
                      onClick={() => {
                        setReportOpen(false);
                        setReportCats(new Set());
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="lg"
                      className="flex-1"
                      disabled={busy || reportCats.size === 0}
                      onClick={() => void onReport()}
                    >
                      {busy ? "Sending…" : "Submit"}
                    </Button>
                  </div>
                </div>
              )
            ) : null}
            {reportMsg ? (
              <p className="text-center text-[12px] text-[var(--color-brand)]">
                {reportMsg}
              </p>
            ) : null}
            <Button
              asChild
              size="lg"
              className="w-full"
              variant={req.status === "accepted" ? "ghost" : "primary"}
            >
              <Link href={routes.suggestedRides}>Find another pickup</Link>
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function RideRequestsPage() {
  return (
    <AuthGate expectStep="ready">
      <RiderGate>
        <RequestsList />
      </RiderGate>
    </AuthGate>
  );
}

export function RideRequestDetailPage({ id }: { id: string }) {
  return (
    <AuthGate expectStep="ready">
      <RiderGate>
        <RequestDetail id={id} />
      </RiderGate>
    </AuthGate>
  );
}
