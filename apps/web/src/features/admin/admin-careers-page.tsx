"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type AdminCareerApplication,
  listAdminCareerApplications,
  patchAdminCareerApplicationStatus,
  retryAdminCareerHrEmail,
} from "@/features/admin/admin-api";
import { AdminGate } from "@/features/admin/admin-gate";
import { AdminShell } from "@/features/admin/admin-shell";
import { getAccessToken } from "@/services/api/auth-tokens";
import { ApiError } from "@/services/api/client";
import { getPublicEnv } from "@/lib/env";

const STATUSES = [
  "submitted",
  "under_review",
  "shortlisted",
  "interview",
  "rejected",
  "hired",
] as const;

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function pretty(value: string) {
  return value.replaceAll("_", " ");
}

export function AdminCareersPage() {
  return (
    <AdminGate>
      <AdminShell
        active="careers"
        title="Careers applications"
        description="Every received job application. Download CVs, update hiring status, and retry HR email when needed."
      >
        <CareersBody />
      </AdminShell>
    </AdminGate>
  );
}

function CareersBody() {
  const [rows, setRows] = useState<AdminCareerApplication[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminCareerApplication | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAdminCareerApplications({
        page,
        pageSize: 25,
        search: search.trim() || undefined,
        status: status || undefined,
      });
      setRows(res.applications);
      setTotal(res.total);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Couldn’t load career applications.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onStatusChange(id: string, next: string) {
    setBusyId(id);
    try {
      await patchAdminCareerApplicationStatus(id, next);
      await load();
      setSelected((cur) => (cur?.id === id ? { ...cur, status: next } : cur));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Couldn’t update status.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function onRetryEmail(id: string) {
    setBusyId(id);
    try {
      const res = await retryAdminCareerHrEmail(id);
      setSelected(res.application);
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Couldn’t retry HR email.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function onDownloadCv(row: AdminCareerApplication) {
    try {
      const { NEXT_PUBLIC_API_BASE_URL } = getPublicEnv();
      const access = getAccessToken();
      const res = await fetch(
        `${NEXT_PUBLIC_API_BASE_URL}/v1/admin/careers/applications/${row.id}/cv`,
        {
          credentials: "include",
          headers: access ? { Authorization: `Bearer ${access}` } : undefined,
        },
      );
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = row.cvOriginalName || "cv.pdf";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Couldn’t download CV.");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="border-line bg-surface rounded-xl border p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <Input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search name, email, phone, reference…"
            className="lg:max-w-sm"
          />
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="h-10 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-[14px]"
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {pretty(s)}
              </option>
            ))}
          </select>
          <p className="text-[13px] text-[var(--color-fg-muted)] lg:ml-auto">
            {total.toLocaleString()} application{total === 1 ? "" : "s"}
          </p>
        </div>
      </section>

      {error ? (
        <p className="text-[13px] text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-[14px] text-[var(--color-fg-muted)]">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--color-border)] px-4 py-10 text-center text-[14px] text-[var(--color-fg-muted)]">
          No applications yet.
        </p>
      ) : (
        <div className="border-line overflow-x-auto rounded-xl border">
          <table className="min-w-full text-left text-[13px]">
            <thead className="bg-[var(--color-bg-muted)] text-[var(--color-fg-muted)]">
              <tr>
                <th className="px-3 py-2 font-medium">Received</th>
                <th className="px-3 py-2 font-medium">Candidate</th>
                <th className="px-3 py-2 font-medium">Role</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Email</th>
                <th className="px-3 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-[var(--color-border)]"
                >
                  <td className="px-3 py-3 align-top whitespace-nowrap">
                    <div>{formatDate(row.createdAt)}</div>
                    <div className="text-[11px] text-[var(--color-fg-muted)]">
                      {row.referenceNumber}
                    </div>
                  </td>
                  <td className="px-3 py-3 align-top">
                    <div className="font-medium text-[var(--color-fg)]">
                      {row.fullName}
                    </div>
                    <div className="text-[var(--color-fg-muted)]">{row.email}</div>
                    <div className="text-[var(--color-fg-muted)]">{row.phone}</div>
                  </td>
                  <td className="px-3 py-3 align-top">
                    <div className="font-medium">{row.job.title}</div>
                    <div className="text-[var(--color-fg-muted)]">
                      {row.job.company}
                    </div>
                  </td>
                  <td className="px-3 py-3 align-top capitalize">
                    {pretty(row.status)}
                  </td>
                  <td className="px-3 py-3 align-top capitalize">
                    {pretty(row.emailStatus)}
                  </td>
                  <td className="px-3 py-3 align-top">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setSelected(row)}
                      >
                        View
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void onDownloadCv(row)}
                      >
                        CV
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          Previous
        </Button>
        <span className="text-[13px] text-[var(--color-fg-muted)]">
          Page {page}
        </span>
        <Button
          type="button"
          variant="outline"
          disabled={page * 25 >= total}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </Button>
      </div>

      {selected ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="bg-surface max-h-[90svh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--color-border)] p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--color-brand)]">
                  {selected.referenceNumber}
                </p>
                <h2 className="mt-1 text-xl font-semibold text-[var(--color-fg)]">
                  {selected.fullName}
                </h2>
                <p className="text-[14px] text-[var(--color-fg-muted)]">
                  {selected.job.title} · {selected.job.company}
                </p>
              </div>
              <button
                type="button"
                className="text-[13px] text-[var(--color-fg-muted)]"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>

            <dl className="mt-5 grid gap-3 text-[14px] sm:grid-cols-2">
              <div>
                <dt className="text-[var(--color-fg-muted)]">Email</dt>
                <dd>
                  <a
                    href={`mailto:${selected.email}`}
                    className="text-[var(--color-brand)]"
                  >
                    {selected.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-fg-muted)]">Phone</dt>
                <dd>
                  <a
                    href={`tel:${selected.phone}`}
                    className="text-[var(--color-brand)]"
                  >
                    {selected.phone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-fg-muted)]">Received</dt>
                <dd>{formatDate(selected.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-[var(--color-fg-muted)]">HR email</dt>
                <dd className="capitalize">
                  {pretty(selected.emailStatus)}
                  {selected.emailError ? (
                    <span className="mt-1 block text-[12px] text-[var(--color-danger)]">
                      {selected.emailError}
                    </span>
                  ) : null}
                </dd>
              </div>
            </dl>

            {selected.portfolioUrl || selected.linkedinUrl ? (
              <div className="mt-4 flex flex-col gap-1 text-[14px]">
                {selected.portfolioUrl ? (
                  <a
                    href={selected.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--color-brand)]"
                  >
                    Portfolio
                  </a>
                ) : null}
                {selected.linkedinUrl ? (
                  <a
                    href={selected.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--color-brand)]"
                  >
                    LinkedIn
                  </a>
                ) : null}
              </div>
            ) : null}

            {selected.experience ? (
              <div className="mt-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--color-fg-muted)]">
                  Experience
                </p>
                <p className="mt-1 whitespace-pre-wrap text-[14px] text-[var(--color-fg-secondary)]">
                  {selected.experience}
                </p>
              </div>
            ) : null}

            {selected.coverLetter ? (
              <div className="mt-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--color-fg-muted)]">
                  Cover letter
                </p>
                <p className="mt-1 whitespace-pre-wrap text-[14px] text-[var(--color-fg-secondary)]">
                  {selected.coverLetter}
                </p>
              </div>
            ) : null}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="text-[13px] text-[var(--color-fg-muted)]">
                Status
                <select
                  className="mt-1 block h-10 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-[14px] sm:w-48"
                  value={selected.status}
                  disabled={busyId === selected.id}
                  onChange={(e) => void onStatusChange(selected.id, e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {pretty(s)}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                type="button"
                variant="outline"
                disabled={busyId === selected.id}
                onClick={() => void onDownloadCv(selected)}
              >
                Download CV
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busyId === selected.id}
                onClick={() => void onRetryEmail(selected.id)}
              >
                Retry HR email
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
