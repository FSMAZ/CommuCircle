"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  deleteAdminUser,
  getAdminStats,
  listAdminRegistrations,
} from "@/features/admin/admin-api";
import { AdminGate } from "@/features/admin/admin-gate";
import { AdminShell } from "@/features/admin/admin-shell";
import { ApiError } from "@/services/api/client";
import type {
  AdminRegistrationUser,
  AdminRegistrationsResponse,
  AdminRoleFilter,
  AdminStatsResponse,
} from "@/types/admin";

const PAGE_SIZE = 25;

const ROLE_FILTERS: Array<{ id: AdminRoleFilter; label: string }> = [
  { id: "all", label: "All users" },
  { id: "driver", label: "Captains" },
  { id: "rider", label: "Circlers" },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function roleLabel(user: AdminRegistrationUser) {
  return (
    user.roleLabel ||
    (user.role === "driver"
      ? "Captain"
      : user.role === "rider"
        ? "Circler"
        : "Unset")
  );
}

function boolLabel(done: boolean) {
  return done ? "Yes" : "No";
}

function prettyPref(value: string | null | undefined) {
  if (!value) return "—";
  return value.replaceAll("_", " ");
}

function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: "neutral" | "success" | "warning" | "info";
}) {
  const classes = {
    neutral:
      "bg-[var(--color-bg-muted)] text-[var(--color-fg-secondary)] ring-[var(--color-border)]",
    success:
      "bg-[var(--color-success-subtle)] text-[var(--color-success)] ring-[var(--color-success-border)]/30",
    warning:
      "bg-[var(--color-warning-subtle)] text-[var(--color-warning)] ring-[var(--color-warning-border)]/30",
    info: "bg-[var(--color-info-subtle)] text-[var(--color-info)] ring-[var(--color-info-border)]/30",
  }[tone];

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${classes}`}
    >
      {label}
    </span>
  );
}

function accountStatusTone(
  code: AdminRegistrationUser["accountStatus"]["code"],
): "neutral" | "success" | "warning" | "info" {
  if (code === "ready") return "success";
  if (code === "schedule_pending") return "warning";
  if (code === "email_pending") return "info";
  return "neutral";
}

function routeSummary(user: AdminRegistrationUser) {
  if (user.routes.primary) {
    const { from, to, label } = user.routes.primary;
    const corridor = `${from} → ${to}`;
    return label ? `${label}: ${corridor}` : corridor;
  }
  if (user.homeArea && user.workArea) {
    return `${user.homeArea} → ${user.workArea}`;
  }
  if (user.routes.count > 0) {
    return `${user.routes.count} route${user.routes.count === 1 ? "" : "s"}`;
  }
  return "—";
}

function paymentSummary(user: AdminRegistrationUser) {
  const prefs = user.paymentPrefs;
  if (!prefs) return "—";
  const parts: string[] = [];
  if (prefs.cash) parts.push("Cash");
  if (prefs.easypaisa) parts.push(`EasyPaisa ${prefs.easypaisa}`);
  if (prefs.jazzcash) parts.push(`JazzCash ${prefs.jazzcash}`);
  return parts.length ? parts.join(" · ") : "—";
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="border-line bg-surface rounded-xl border px-4 py-3">
      <p className="text-xs font-medium tracking-wide text-[var(--color-fg-muted)] uppercase">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold text-[var(--color-fg)] tabular-nums">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

function DetailGrid({ user }: { user: AdminRegistrationUser }) {
  const enabledDays = user.weeklySchedule.filter((d) => d.enabled);
  return (
    <div className="border-line mt-3 space-y-4 rounded-xl border bg-[var(--color-bg-muted)]/40 p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <DetailItem label="Phone" value={user.phoneE164 || "—"} />
        <DetailItem label="Persona" value={prettyPref(user.persona)} />
        <DetailItem label="Gender" value={prettyPref(user.gender)} />
        <DetailItem
          label="Company as Captain"
          value={prettyPref(user.companyAsCaptain)}
        />
        <DetailItem
          label="Company as Circler"
          value={prettyPref(user.companyAsCircler)}
        />
        <DetailItem label="Payments" value={paymentSummary(user)} />
        <DetailItem label="Home / start" value={user.homeArea || "—"} />
        <DetailItem label="Work / end" value={user.workArea || "—"} />
        <DetailItem label="Route" value={routeSummary(user)} />
        <DetailItem
          label="Email verified"
          value={boolLabel(user.emailVerified)}
        />
        <DetailItem
          label="Phone verified"
          value={boolLabel(user.phoneVerified)}
        />
        <DetailItem label="Consents" value={boolLabel(user.consentsAccepted)} />
        <DetailItem
          label="Onboarding"
          value={boolLabel(user.onboardingCompleted)}
        />
        <DetailItem
          label="Weekly schedule"
          value={boolLabel(user.weeklyScheduleCompleted)}
        />
        <DetailItem label="Review" value={user.reviewStatus} />
        <DetailItem
          label="Cars"
          value={
            user.vehicles?.length
              ? user.vehicles
                  .map((car) =>
                    [
                      car.label,
                      car.registrationNumber,
                      car.photoCount ? `${car.photoCount} photos` : null,
                    ]
                      .filter(Boolean)
                      .join(" · "),
                  )
                  .join("; ")
              : "—"
          }
        />
      </div>

      {enabledDays.length ? (
        <div>
          <p className="text-xs font-medium tracking-wide text-[var(--color-fg-muted)] uppercase">
            Weekly rhythm
          </p>
          <ul className="mt-2 grid gap-1 sm:grid-cols-2">
            {enabledDays.map((day) => (
              <li
                key={day.day}
                className="text-[13px] text-[var(--color-fg-secondary)]"
              >
                <span className="font-medium text-[var(--color-fg)]">
                  {day.day}
                </span>
                {" · "}
                leave {day.departureTime}
                {day.returnTime ? ` · return ${day.returnTime}` : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {user.corridorStops.length ? (
        <div>
          <p className="text-xs font-medium tracking-wide text-[var(--color-fg-muted)] uppercase">
            Stops
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px] text-[var(--color-fg-secondary)]">
            {user.corridorStops.map((stop) => (
              <li key={stop}>{stop}</li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-medium tracking-wide text-[var(--color-fg-muted)] uppercase">
        {label}
      </p>
      <p className="mt-0.5 text-[13px] text-[var(--color-fg)]">{value}</p>
    </div>
  );
}

function LoadingTable() {
  return (
    <div className="border-line bg-surface overflow-hidden rounded-xl border">
      <div className="animate-pulse space-y-0">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="border-line flex h-14 items-center gap-4 border-b px-4 last:border-b-0"
          >
            <div className="h-3 w-32 rounded bg-[var(--color-bg-muted)]" />
            <div className="h-3 w-48 rounded bg-[var(--color-bg-muted)]" />
            <div className="hidden h-3 w-20 rounded bg-[var(--color-bg-muted)] md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

function RegistrationsTable({
  items,
  onDelete,
  deletingId,
}: {
  items: AdminRegistrationUser[];
  onDelete: (user: AdminRegistrationUser) => void;
  deletingId: string | null;
}) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <>
      <div className="border-line bg-surface hidden overflow-x-auto rounded-xl border md:block">
        <table className="min-w-full text-left text-sm">
          <thead className="border-line border-b bg-[var(--color-bg-muted)]/60 text-xs font-medium tracking-wide text-[var(--color-fg-muted)] uppercase">
            <tr>
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Corridor</th>
              <th className="px-4 py-3">Registered</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody>
            {items.map((user) => {
              const open = openId === user.accountId;
              return (
                <tr
                  key={user.accountId}
                  className="border-line border-b last:border-b-0"
                >
                  <td className="px-4 py-3 align-top" colSpan={open ? 7 : 1}>
                    {!open ? (
                      <>
                        <p className="font-medium text-[var(--color-fg)]">
                          {user.displayName}
                        </p>
                        <p className="mt-0.5 text-[13px] text-[var(--color-fg-muted)]">
                          {user.email}
                        </p>
                      </>
                    ) : (
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-[var(--color-fg)]">
                              {user.displayName}
                            </p>
                            <p className="mt-0.5 text-[13px] text-[var(--color-fg-muted)]">
                              {user.email}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              disabled={deletingId === user.accountId}
                              className="text-sm font-medium text-[var(--color-danger)] disabled:opacity-50"
                              onClick={() => onDelete(user)}
                            >
                              {deletingId === user.accountId
                                ? "Deleting…"
                                : "Delete user"}
                            </button>
                            <button
                              type="button"
                              className="text-sm font-medium text-[var(--color-brand)]"
                              onClick={() => setOpenId(null)}
                            >
                              Close
                            </button>
                          </div>
                        </div>
                        <DetailGrid user={user} />
                      </div>
                    )}
                  </td>
                  {!open ? (
                    <>
                      <td className="px-4 py-3 align-top text-[var(--color-fg-secondary)]">
                        {user.phoneE164 || "—"}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <StatusBadge label={roleLabel(user)} tone="neutral" />
                      </td>
                      <td className="px-4 py-3 align-top">
                        <StatusBadge
                          label={user.accountStatus.label}
                          tone={accountStatusTone(user.accountStatus.code)}
                        />
                      </td>
                      <td className="max-w-xs px-4 py-3 align-top text-[13px] text-[var(--color-fg-secondary)]">
                        {routeSummary(user)}
                      </td>
                      <td className="px-4 py-3 align-top whitespace-nowrap text-[var(--color-fg-secondary)]">
                        {formatDate(user.registeredAt)}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <button
                          type="button"
                          className="text-sm font-medium text-[var(--color-brand)]"
                          onClick={() => setOpenId(user.accountId)}
                        >
                          View all
                        </button>
                      </td>
                    </>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {items.map((user) => {
          const open = openId === user.accountId;
          return (
            <article
              key={user.accountId}
              className="border-line bg-surface rounded-xl border p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-[var(--color-fg)]">
                    {user.displayName}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--color-fg-muted)]">
                    {user.email}
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--color-fg-secondary)]">
                    {user.phoneE164 || "No phone"}
                  </p>
                </div>
                <StatusBadge label={roleLabel(user)} tone="neutral" />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <StatusBadge
                  label={user.accountStatus.label}
                  tone={accountStatusTone(user.accountStatus.code)}
                />
              </div>
              <p className="mt-3 text-[13px] text-[var(--color-fg-secondary)]">
                {routeSummary(user)}
              </p>
              <button
                type="button"
                className="mt-3 text-sm font-medium text-[var(--color-brand)]"
                onClick={() =>
                  setOpenId((current) =>
                    current === user.accountId ? null : user.accountId,
                  )
                }
              >
                {open ? "Hide details" : "View all details"}
              </button>
              {open ? (
                <>
                  <DetailGrid user={user} />
                  <button
                    type="button"
                    disabled={deletingId === user.accountId}
                    className="mt-3 text-sm font-medium text-[var(--color-danger)] disabled:opacity-50"
                    onClick={() => onDelete(user)}
                  >
                    {deletingId === user.accountId
                      ? "Deleting…"
                      : "Delete user"}
                  </button>
                </>
              ) : null}
            </article>
          );
        })}
      </div>
    </>
  );
}

function AdminRegistrationsContent() {
  const [role, setRole] = useState<AdminRoleFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [data, setData] = useState<AdminRegistrationsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsResult, listResult] = await Promise.all([
        getAdminStats(),
        listAdminRegistrations({
          role,
          search,
          page,
          pageSize: PAGE_SIZE,
        }),
      ]);
      setStats(statsResult);
      setData(listResult);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.status === 403
            ? "You do not have permission to view registrations."
            : err.message
          : "Could not load registrations.";
      setError(message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [page, role, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = useCallback(
    async (user: AdminRegistrationUser) => {
      const confirmed = window.confirm(
        `Permanently delete ${user.displayName || user.email}?\n\nThis removes their account and all data from the database. This cannot be undone.`,
      );
      if (!confirmed) return;
      setDeletingId(user.accountId);
      setError(null);
      try {
        await deleteAdminUser(user.accountId);
        await load();
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : "Could not delete user.",
        );
      } finally {
        setDeletingId(null);
      }
    },
    [load],
  );

  const rangeLabel = useMemo(() => {
    if (!data || data.total === 0) return "0 members";
    const start = (data.page - 1) * data.pageSize + 1;
    const end = Math.min(data.page * data.pageSize, data.total);
    return `${start}–${end} of ${data.total.toLocaleString()}`;
  }, [data]);

  return (
    <AdminShell
      active="registrations"
      title="Registrations"
      description="Every member stays on their own account. Open a row for the corridor and schedule. Approve a Captain's car from Car approvals."
    >
      {stats ? (
        <section className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total users" value={stats.users} />
          <StatCard label="Captains" value={stats.captains ?? stats.drivers} />
          <StatCard label="Circlers" value={stats.circlers ?? stats.riders} />
          <StatCard label="Onboarded" value={stats.onboardingComplete ?? 0} />
          <Link
            href="/admin/approvals"
            className="block rounded-xl focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] focus-visible:outline-none"
          >
            <StatCard
              label="Cars waiting"
              value={stats.pendingCaptains ?? stats.pendingDrivers}
            />
          </Link>
        </section>
      ) : null}

      <section className="border-line bg-surface mb-4 rounded-xl border p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {ROLE_FILTERS.map((filter) => {
              const active = role === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => {
                    setRole(filter.id);
                    setPage(1);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                      : "bg-[var(--color-bg-muted)] text-[var(--color-fg-secondary)] hover:text-[var(--color-fg)]"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
          <div className="w-full lg:max-w-sm">
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search name, email, phone or area"
              aria-label="Search registrations"
            />
          </div>
        </div>
      </section>

      {error ? (
        <div className="border-line bg-surface mb-4 rounded-xl border border-[var(--color-danger-border)]/40 p-4">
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

      {loading ? <LoadingTable /> : null}

      {!loading && !error && data?.items.length === 0 ? (
        <div className="border-line bg-surface rounded-xl border p-8">
          <EmptyState
            title="No registrations found"
            description={
              search
                ? "Try a different search term or clear filters."
                : "New sign-ups will appear here as members register."
            }
          />
        </div>
      ) : null}

      {!loading && !error && data && data.items.length > 0 ? (
        <>
          <RegistrationsTable
            items={data.items}
            onDelete={handleDelete}
            deletingId={deletingId}
          />
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[var(--color-fg-muted)]">{rangeLabel}</p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <span className="text-sm text-[var(--color-fg-secondary)]">
                Page {data.page} / {data.totalPages}
              </span>
              <Button
                variant="secondary"
                disabled={page >= data.totalPages}
                onClick={() =>
                  setPage((current) => Math.min(data.totalPages, current + 1))
                }
              >
                Next
              </Button>
            </div>
          </div>
        </>
      ) : null}
    </AdminShell>
  );
}

export function AdminRegistrationsPage() {
  return (
    <AdminGate>
      <AdminRegistrationsContent />
    </AdminGate>
  );
}
