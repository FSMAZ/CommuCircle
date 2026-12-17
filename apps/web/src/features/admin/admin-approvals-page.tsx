"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import {
  type AdminUserDetail,
  type AdminVehicle,
  getAdminStats,
  getAdminUser,
  listAdminRegistrations,
  reviewAdminCaptain,
} from "@/features/admin/admin-api";
import { AdminGate } from "@/features/admin/admin-gate";
import { AdminShell } from "@/features/admin/admin-shell";
import { mediaUrl } from "@/lib/media-url";
import { ApiError } from "@/services/api/client";
import type { AdminRegistrationUser } from "@/types/admin";

type ReviewFilter = "pending" | "approved" | "rejected";

const FILTERS: Array<{ id: ReviewFilter; label: string }> = [
  { id: "pending", label: "Waiting" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
];

function vehiclesOf(detail: AdminUserDetail): AdminVehicle[] {
  const data = detail.driverData;
  if (!data) return [];
  if (Array.isArray(data.vehicles) && data.vehicles.length > 0) {
    return data.vehicles;
  }
  if (data.brand || data.model || data.registrationNumber) {
    return [
      {
        brand: data.brand,
        model: data.model,
        color: data.color,
        vehicleType: data.vehicleType,
        seatsAvailable: data.seatsAvailable,
        registrationNumber: data.registrationNumber,
        photos: [],
      },
    ];
  }
  return [];
}

function carLabel(vehicle: AdminVehicle) {
  const name = [vehicle.color, vehicle.brand, vehicle.model]
    .filter(Boolean)
    .join(" ");
  return name || "Car";
}

function statusTone(status: string) {
  if (status === "approved") {
    return "bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] text-[var(--color-brand)]";
  }
  if (status === "rejected") {
    return "bg-[color-mix(in_srgb,var(--color-danger)_12%,transparent)] text-[var(--color-danger)]";
  }
  if (status === "pending") {
    return "bg-[color-mix(in_srgb,#b45309_14%,transparent)] text-[#9a5b00]";
  }
  return "bg-[var(--color-bg-muted)] text-[var(--color-fg-secondary)]";
}

export function AdminApprovalsPage() {
  return (
    <AdminGate>
      <AdminApprovalsContent />
    </AdminGate>
  );
}

function AdminApprovalsContent() {
  const [filter, setFilter] = useState<ReviewFilter>("pending");
  const [waitingCount, setWaitingCount] = useState<number | null>(null);
  const [items, setItems] = useState<AdminRegistrationUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [stats, list] = await Promise.all([
        getAdminStats(),
        listAdminRegistrations({
          role: "driver",
          review: filter,
          page: 1,
          pageSize: 100,
        }),
      ]);
      setWaitingCount(stats.pendingCaptains ?? stats.pendingDrivers);
      setItems(list.items);
      setSelectedId((current) =>
        current && list.items.some((item) => item.accountId === current)
          ? current
          : null,
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.status === 403
            ? "You do not have permission to review cars."
            : err.message
          : "Could not load car approvals.",
      );
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      setDetailError(null);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    setDetailError(null);
    setNote("");
    void getAdminUser(selectedId)
      .then((user) => {
        if (!cancelled) setDetail(user);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setDetail(null);
        setDetailError(
          err instanceof ApiError
            ? err.message
            : "Could not open this Captain.",
        );
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const vehicles = useMemo(() => (detail ? vehiclesOf(detail) : []), [detail]);

  const checks = useMemo(() => {
    if (!detail) return [];
    return [
      { label: "Face photo", ok: Boolean(mediaUrl(detail.avatarUrl)) },
      { label: "Phone verified", ok: detail.phoneVerified },
      { label: "Email verified", ok: detail.emailVerified },
      {
        label: "NIC on file",
        ok: Boolean(detail.nic && detail.nic.trim().length >= 5),
      },
      {
        label: "Car photos (2+)",
        ok: vehicles.some((vehicle) => (vehicle.photos?.length ?? 0) >= 2),
      },
      {
        label: "Plate number",
        ok: vehicles.some((vehicle) =>
          Boolean(vehicle.registrationNumber?.trim()),
        ),
      },
      { label: "Daily route", ok: detail.routes.length > 0 },
    ];
  }, [detail, vehicles]);

  const decide = useCallback(
    async (status: "approved" | "rejected") => {
      if (!selectedId || !detail?.hasVehicle) return;
      setBusy(true);
      setFlash(null);
      setError(null);
      try {
        const result = await reviewAdminCaptain(selectedId, status, note);
        setFlash(result.message);
        setSelectedId(null);
        await load();
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : "Could not save this decision.",
        );
      } finally {
        setBusy(false);
      }
    },
    [detail?.hasVehicle, load, note, selectedId],
  );

  return (
    <AdminShell
      active="approvals"
      title="Car approvals"
      description="Captains who submitted a car stay on the same account. Check the face, plate, photos and NIC, then approve or reject. Circlers do not appear here."
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((item) => {
          const active = filter === item.id;
          const count =
            item.id === "pending" && waitingCount !== null
              ? ` (${waitingCount})`
              : "";
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setFilter(item.id);
                setSelectedId(null);
                setFlash(null);
              }}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                  : "bg-[var(--color-bg-muted)] text-[var(--color-fg-secondary)] hover:text-[var(--color-fg)]"
              }`}
            >
              {item.label}
              {count}
            </button>
          );
        })}
      </div>

      {flash ? (
        <p className="border-line bg-surface mb-4 rounded-xl border px-4 py-3 text-sm font-medium text-[var(--color-brand)]">
          {flash}
        </p>
      ) : null}

      {error ? (
        <div className="border-line bg-surface mb-4 rounded-xl border p-4">
          <p className="text-sm text-[var(--color-danger)]">{error}</p>
          <Button
            className="mt-3"
            variant="secondary"
            onClick={() => void load()}
          >
            Try again
          </Button>
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-[var(--color-fg-muted)]">
          Loading captains…
        </p>
      ) : null}

      {!loading && !error && items.length === 0 ? (
        <div className="border-line bg-surface rounded-xl border p-8">
          <EmptyState
            title={
              filter === "pending"
                ? "No cars waiting"
                : filter === "approved"
                  ? "No approved cars yet"
                  : "No rejected cars"
            }
            description={
              filter === "pending"
                ? "When a Captain submits a car, it shows up here for approval."
                : "Decisions you save will be listed in this filter."
            }
          />
        </div>
      ) : null}

      {!loading && items.length > 0 ? (
        <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <ul className="border-line bg-surface divide-line divide-y overflow-hidden rounded-xl border">
            {items.map((user) => {
              const selected = selectedId === user.accountId;
              return (
                <li key={user.accountId}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(user.accountId)}
                    className={`w-full px-4 py-3 text-left ${
                      selected
                        ? "bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)]"
                        : "hover:bg-[var(--color-bg-muted)]"
                    }`}
                  >
                    <span className="block font-medium text-[var(--color-fg)]">
                      {user.displayName}
                    </span>
                    <span className="mt-0.5 block text-[13px] text-[var(--color-fg-muted)]">
                      {user.email}
                    </span>
                    <span className="mt-1 block text-[13px] text-[var(--color-fg-secondary)]">
                      {user.phoneE164 || "No phone"}
                    </span>
                    <span
                      className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${statusTone(user.reviewStatus)}`}
                    >
                      {user.reviewStatus.replaceAll("_", " ")}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <section className="border-line bg-surface min-h-64 rounded-xl border p-4 md:p-5">
            {!selectedId ? (
              <p className="text-sm text-[var(--color-fg-muted)]">
                Select a Captain to check the car, photos, plate and NIC.
              </p>
            ) : null}
            {detailLoading ? (
              <p className="text-sm text-[var(--color-fg-muted)]">
                Opening Captain…
              </p>
            ) : null}
            {detailError ? (
              <p className="text-sm text-[var(--color-danger)]">
                {detailError}
              </p>
            ) : null}
            {detail && !detailLoading ? (
              <CaptainReview
                detail={detail}
                vehicles={vehicles}
                checks={checks}
                note={note}
                busy={busy}
                onNote={setNote}
                onDecide={(status) => void decide(status)}
                onOpenPhoto={setPhoto}
              />
            ) : null}
          </section>
        </div>
      ) : null}

      {photo ? (
        <button
          type="button"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPhoto(null)}
          aria-label="Close photo"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo}
            alt="Full size"
            className="max-h-[90vh] max-w-[96vw] rounded-xl object-contain"
          />
        </button>
      ) : null}
    </AdminShell>
  );
}

function CaptainReview({
  detail,
  vehicles,
  checks,
  note,
  busy,
  onNote,
  onDecide,
  onOpenPhoto,
}: {
  detail: AdminUserDetail;
  vehicles: AdminVehicle[];
  checks: Array<{ label: string; ok: boolean }>;
  note: string;
  busy: boolean;
  onNote: (value: string) => void;
  onDecide: (status: "approved" | "rejected") => void;
  onOpenPhoto: (url: string) => void;
}) {
  const avatar = mediaUrl(detail.avatarUrl);
  const corridor = [detail.homeArea, detail.workArea]
    .filter(Boolean)
    .join(" → ");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start gap-4">
        {avatar ? (
          <button
            type="button"
            onClick={() => onOpenPhoto(avatar)}
            className="shrink-0"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={avatar}
              alt=""
              className="h-16 w-16 rounded-full object-cover"
            />
          </button>
        ) : null}
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-[var(--color-fg)]">
            {detail.displayName}
          </h2>
          <p className="text-sm text-[var(--color-fg-muted)]">{detail.email}</p>
          <p className="text-sm text-[var(--color-fg-secondary)]">
            {detail.phoneE164 || "No phone"}
            {detail.phoneVerified ? " · verified" : " · not verified"}
          </p>
          <span
            className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${statusTone(detail.reviewStatus)}`}
          >
            {detail.reviewStatus.replaceAll("_", " ")}
          </span>
        </div>
      </div>

      <dl className="grid gap-3 sm:grid-cols-2">
        <Info label="NIC" value={detail.nic || "—"} />
        <Info label="Corridor" value={corridor || "—"} />
        <Info
          label="Reviewed"
          value={
            detail.reviewedAt
              ? new Date(detail.reviewedAt).toLocaleString()
              : "Not reviewed yet"
          }
        />
        <Info label="Last note" value={detail.reviewNote || "—"} />
      </dl>

      <ul className="flex flex-wrap gap-2">
        {checks.map((check) => (
          <li
            key={check.label}
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              check.ok
                ? "bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] text-[var(--color-brand)]"
                : "bg-[var(--color-bg-muted)] text-[var(--color-fg-muted)]"
            }`}
          >
            {check.ok ? "Yes" : "Missing"} · {check.label}
          </li>
        ))}
      </ul>

      {vehicles.length === 0 ? (
        <p className="text-sm text-[var(--color-fg-muted)]">
          No vehicle details on file.
        </p>
      ) : (
        <div className="space-y-4">
          {vehicles.map((vehicle, index) => {
            const photos = (vehicle.photos ?? [])
              .map((item) => mediaUrl(item))
              .filter((item): item is string => Boolean(item));
            return (
              <article
                key={
                  vehicle.id ??
                  `${vehicle.registrationNumber ?? "car"}-${index}`
                }
                className="border-line rounded-xl border p-4"
              >
                <h3 className="font-semibold text-[var(--color-fg)]">
                  {carLabel(vehicle)}
                </h3>
                <dl className="mt-3 grid gap-3 sm:grid-cols-3">
                  <Info label="Type" value={vehicle.vehicleType || "—"} />
                  <Info
                    label="Seats offered"
                    value={
                      vehicle.seatsAvailable === undefined
                        ? "—"
                        : String(vehicle.seatsAvailable)
                    }
                  />
                  <Info
                    label="Plate"
                    value={vehicle.registrationNumber || "—"}
                  />
                </dl>
                {photos.length > 0 ? (
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {photos.map((src) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => onOpenPhoto(src)}
                        className="overflow-hidden rounded-xl"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt="Car"
                          className="aspect-[4/3] w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-[var(--color-fg-muted)]">
                    No car photos.
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {detail.routes.length > 0 ? (
        <div>
          <p className="text-xs font-semibold tracking-wide text-[var(--color-fg-muted)] uppercase">
            Routes
          </p>
          <ul className="mt-2 space-y-1 text-sm text-[var(--color-fg-secondary)]">
            {detail.routes.map((route) => (
              <li key={route.id}>
                {(route.name ? `${route.name}: ` : "") +
                  [route.from, route.to].filter(Boolean).join(" → ")}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div>
        <label
          className="text-sm font-medium text-[var(--color-fg)]"
          htmlFor="review-note"
        >
          Note for the Captain
        </label>
        <textarea
          id="review-note"
          value={note}
          onChange={(event) => onNote(event.target.value)}
          rows={3}
          maxLength={500}
          placeholder="Optional. Shown if you reject."
          className="border-line mt-2 w-full rounded-xl border bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-fg)]"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            disabled={busy || !detail.hasVehicle}
            onClick={() => onDecide("approved")}
          >
            {busy ? "Saving…" : "Approve car"}
          </Button>
          <Button
            variant="danger"
            disabled={busy || !detail.hasVehicle}
            onClick={() => onDecide("rejected")}
          >
            Reject
          </Button>
        </div>
        <p className="mt-2 text-xs text-[var(--color-fg-muted)]">
          Approve only when the face, car photos, plate and NIC match. The
          Captain keeps this account and gets an in-app alert.
        </p>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-[var(--color-fg-muted)] uppercase">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-[var(--color-fg)]">{value}</dd>
    </div>
  );
}
