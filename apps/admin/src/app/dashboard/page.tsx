"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { adminFetch, setAdminToken } from "@/lib/api";
import { mediaUrl } from "@/lib/media";

type AreaRow = {
  id: string;
  slug: string;
  name: string;
  cityName: string | null;
  useCount: number;
  lat: number;
  lng: number;
  updatedAt?: string;
};

type Stats = {
  users: number;
  drivers: number;
  riders: number;
  pendingDrivers: number;
  activeRoutes: number;
  openRequests: number;
  communityAreas: number;
};

type UserRow = {
  accountId: string;
  email: string;
  displayName: string;
  hasVehicle: boolean | null;
  reviewStatus: string;
  phoneE164: string | null;
  nic: string | null;
  homeArea: string | null;
  workArea: string | null;
  avatarUrl?: string | null;
};

type Vehicle = {
  id?: string;
  brand?: string;
  model?: string;
  color?: string;
  vehicleType?: string;
  seatsAvailable?: number;
  registrationNumber?: string;
  photos?: string[];
};

type RouteRow = {
  id: string;
  name: string | null;
  from: string;
  to: string;
  seatsAvailable: number;
  scheduleDays: string[];
  stops: number;
};

type UserDetail = {
  accountId: string;
  email: string;
  phoneE164: string | null;
  phoneVerified: boolean;
  emailVerified: boolean;
  displayName: string;
  avatarUrl: string | null;
  hasVehicle: boolean | null;
  nic: string | null;
  reviewStatus: string;
  reviewNote: string | null;
  reviewedAt?: string | null;
  homeArea: string | null;
  workArea: string | null;
  driverData: {
    brand?: string;
    model?: string;
    color?: string;
    vehicleType?: string;
    seatsAvailable?: number;
    registrationNumber?: string;
    vehicles?: Vehicle[];
  } | null;
  reportedAt: string | null;
  reportNote: string | null;
  routes: RouteRow[];
  rideRequestsAsRider: number;
  rideRequestsAsDriver: number;
};

const STATUS_COLOR: Record<string, { bg: string; fg: string }> = {
  pending: { bg: "#FFF4E5", fg: "#9A5B00" },
  approved: { bg: "#E7F2EF", fg: "#0F5C4C" },
  rejected: { bg: "#FDECEC", fg: "#B42318" },
  not_required: { bg: "#F0F0F0", fg: "#555" },
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [filter, setFilter] = useState<
    "all" | "pending" | "driver" | "rider" | "areas"
  >("pending");
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [areas, setAreas] = useState<AreaRow[]>([]);
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [areaDraft, setAreaDraft] = useState({
    name: "",
    cityName: "",
    lat: "",
    lng: "",
    useCount: "",
  });
  const [newArea, setNewArea] = useState({
    name: "",
    cityName: "",
    lat: "",
    lng: "",
  });
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [flash, setFlash] = useState<{
    tone: "ok" | "warn";
    message: string;
  } | null>(null);

  async function reload() {
    const s = await adminFetch<Stats>("/v1/admin/stats");
    setStats(s);
    if (filter === "areas") {
      const a = await adminFetch<{ items: AreaRow[] }>(
        "/v1/admin/community-areas",
      );
      setAreas(a.items);
      setUsers([]);
      return;
    }
    const u = await adminFetch<{ items: UserRow[] }>(
      filter === "pending"
        ? "/v1/admin/users?role=driver&review=pending"
        : filter === "driver"
          ? "/v1/admin/users?role=driver"
          : filter === "rider"
            ? "/v1/admin/users?role=rider"
            : "/v1/admin/users",
    );
    setUsers(u.items);
  }

  useEffect(() => {
    void reload().catch((err) => {
      setError(err instanceof Error ? err.message : "Failed to load");
      if (String(err).includes("401") || String(err).includes("Admin")) {
        router.replace("/");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function openUser(id: string) {
    setSelected(id);
    setSelectedArea(null);
    setError(null);
    const d = await adminFetch<UserDetail>(`/v1/admin/users/${id}`);
    setDetail(d);
    setNote(d.reviewNote ?? "");
  }

  async function review(status: "approved" | "rejected") {
    if (!selected) return;
    setBusy(true);
    setFlash(null);
    try {
      const res = await adminFetch<{
        message?: string;
        reviewStatus: string;
        displayName?: string;
      }>(`/v1/admin/users/${selected}/review`, {
        method: "PATCH",
        body: { status, note },
      });
      setNote("");
      await reload();
      await openUser(selected);
      setFlash({
        tone: status === "approved" ? "ok" : "warn",
        message:
          res.message ||
          (status === "approved"
            ? "Approved. Driver will see this on their dashboard."
            : "Rejected. Driver will see the note on their dashboard."),
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review failed");
    } finally {
      setBusy(false);
    }
  }

  function openArea(a: AreaRow) {
    setSelected(null);
    setDetail(null);
    setSelectedArea(a.id);
    setAreaDraft({
      name: a.name,
      cityName: a.cityName ?? "",
      lat: String(a.lat),
      lng: String(a.lng),
      useCount: String(a.useCount),
    });
  }

  async function saveArea() {
    if (!selectedArea) return;
    setBusy(true);
    setError(null);
    try {
      await adminFetch(`/v1/admin/community-areas/${selectedArea}`, {
        method: "PATCH",
        body: {
          name: areaDraft.name.trim(),
          cityName: areaDraft.cityName.trim() || null,
          lat: Number(areaDraft.lat),
          lng: Number(areaDraft.lng),
          useCount: Number(areaDraft.useCount),
        },
      });
      setFlash({ tone: "ok", message: "Community area updated." });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update area");
    } finally {
      setBusy(false);
    }
  }

  async function deleteArea() {
    if (!selectedArea) return;
    if (!window.confirm("Delete this community area from the stop DB?")) return;
    setBusy(true);
    setError(null);
    try {
      await adminFetch(`/v1/admin/community-areas/${selectedArea}`, {
        method: "DELETE",
      });
      setSelectedArea(null);
      setFlash({ tone: "warn", message: "Community area deleted." });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete area");
    } finally {
      setBusy(false);
    }
  }

  async function createArea() {
    setBusy(true);
    setError(null);
    try {
      const created = await adminFetch<AreaRow>("/v1/admin/community-areas", {
        method: "POST",
        body: {
          name: newArea.name.trim(),
          cityName: newArea.cityName.trim() || null,
          lat: Number(newArea.lat),
          lng: Number(newArea.lng),
        },
      });
      setNewArea({ name: "", cityName: "", lat: "", lng: "" });
      setFlash({ tone: "ok", message: `Added ${created.name}.` });
      await reload();
      openArea(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create area");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 20px 48px" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
          gap: 16,
        }}
      >
        <div>
          <p
            style={{
              margin: 0,
              color: "#0F5C4C",
              fontWeight: 700,
              fontSize: 12,
              letterSpacing: "0.12em",
            }}
          >
            ADMIN
          </p>
          <h1 style={{ margin: "6px 0 0", fontSize: 28 }}>
            CommuCircle control
          </h1>
          <p style={{ margin: "6px 0 0", color: "#666", fontSize: 14 }}>
            Review face + car photos, NIC, plate and corridor before go-live.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAdminToken(null);
            router.replace("/");
          }}
          style={{
            border: "1px solid #ddd",
            background: "#fff",
            color: "#333",
            fontSize: 14,
            cursor: "pointer",
            borderRadius: 999,
            padding: "10px 16px",
            fontWeight: 600,
          }}
        >
          Sign out
        </button>
      </header>

      {error ? (
        <p
          style={{
            color: "#b42318",
            marginBottom: 12,
            background: "#FDECEC",
            padding: "10px 14px",
            borderRadius: 12,
          }}
        >
          {error}
        </p>
      ) : null}

      {flash ? (
        <div
          style={{
            marginBottom: 14,
            padding: "14px 16px",
            borderRadius: 14,
            background: flash.tone === "ok" ? "#E7F2EF" : "#FFF4E5",
            color: flash.tone === "ok" ? "#0F5C4C" : "#9A5B00",
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            alignItems: "center",
            border:
              flash.tone === "ok"
                ? "1px solid #b7d9cf"
                : "1px solid #f0d2a8",
          }}
        >
          <div>
            <p
              style={{
                margin: 0,
                fontWeight: 800,
                fontSize: 13,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
              }}
            >
              {flash.tone === "ok" ? "Confirmed · Approved" : "Confirmed · Rejected"}
            </p>
            <p style={{ margin: "6px 0 0", fontSize: 14, fontWeight: 600 }}>
              {flash.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFlash(null)}
            style={{
              border: 0,
              background: "transparent",
              color: "inherit",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: 13,
            }}
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {stats ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))",
            gap: 12,
            marginBottom: 20,
          }}
        >
          {(
            [
              ["Users", stats.users],
              ["Drivers", stats.drivers],
              ["Riders", stats.riders],
              ["Pending review", stats.pendingDrivers],
              ["Active routes", stats.activeRoutes],
              ["Open requests", stats.openRequests],
              ["Areas", stats.communityAreas],
            ] as const
          ).map(([label, value]) => (
            <div
              key={label}
              style={{
                background: "#fff",
                borderRadius: 16,
                padding: 16,
                boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
              }}
            >
              <p style={{ margin: 0, fontSize: 12, color: "#666" }}>{label}</p>
              <p style={{ margin: "6px 0 0", fontSize: 24, fontWeight: 700 }}>
                {value}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      <div
        style={{
          display: "flex",
          gap: 8,
          marginBottom: 16,
          flexWrap: "wrap",
        }}
      >
        {(
          [
            ["pending", "Pending drivers"],
            ["driver", "All drivers"],
            ["rider", "Riders"],
            ["all", "Everyone"],
            ["areas", "Community areas"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setFilter(id);
              setSelected(null);
              setDetail(null);
            }}
            style={{
              border: 0,
              borderRadius: 999,
              padding: "8px 14px",
              background: filter === id ? "#0F5C4C" : "#fff",
              color: filter === id ? "#fff" : "#333",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(260px,340px) 1fr",
          gap: 16,
          alignItems: "start",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {filter === "areas"
            ? areas.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => openArea(a)}
                  style={{
                    textAlign: "left",
                    background: selectedArea === a.id ? "#e7f2ef" : "#fff",
                    border:
                      selectedArea === a.id
                        ? "1.5px solid #0F5C4C"
                        : "1px solid #e5e5e5",
                    borderRadius: 14,
                    padding: 14,
                    cursor: "pointer",
                  }}
                >
                  <strong>{a.name}</strong>
                  <div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>
                    {a.cityName || "City unknown"} · used {a.useCount}×
                  </div>
                </button>
              ))
            : users.map((u) => {
                const avatar = mediaUrl(u.avatarUrl);
                const tone =
                  STATUS_COLOR[u.reviewStatus] ?? STATUS_COLOR.not_required!;
                return (
                  <button
                    key={u.accountId}
                    type="button"
                    onClick={() => void openUser(u.accountId)}
                    style={{
                      textAlign: "left",
                      background:
                        selected === u.accountId ? "#e7f2ef" : "#fff",
                      border:
                        selected === u.accountId
                          ? "1.5px solid #0F5C4C"
                          : "1px solid #e5e5e5",
                      borderRadius: 14,
                      padding: 12,
                      cursor: "pointer",
                      display: "flex",
                      gap: 12,
                      alignItems: "center",
                    }}
                  >
                    {avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={avatar}
                        alt=""
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: "50%",
                          objectFit: "cover",
                          flexShrink: 0,
                        }}
                      />
                    ) : (
                      <span
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: "50%",
                          background: "#e7f2ef",
                          color: "#0F5C4C",
                          display: "grid",
                          placeItems: "center",
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {(u.displayName || "?").slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span style={{ minWidth: 0 }}>
                      <strong
                        style={{
                          display: "block",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {u.displayName}
                      </strong>
                      <span
                        style={{
                          display: "block",
                          fontSize: 12,
                          color: "#666",
                          marginTop: 2,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {u.email}
                      </span>
                      <span
                        style={{
                          display: "inline-block",
                          marginTop: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 999,
                          background: tone.bg,
                          color: tone.fg,
                          textTransform: "uppercase",
                        }}
                      >
                        {u.hasVehicle ? "Driver" : "Rider"} · {u.reviewStatus}
                      </span>
                    </span>
                  </button>
                );
              })}
          {filter === "areas" && !areas.length ? (
            <p style={{ color: "#666" }}>No community areas yet.</p>
          ) : null}
          {filter !== "areas" && !users.length ? (
            <p style={{ color: "#666" }}>No users in this filter.</p>
          ) : null}
        </div>

        <div
          style={{
            background: "#fff",
            borderRadius: 18,
            padding: 20,
            minHeight: 420,
            boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
          }}
        >
          {filter === "areas" ? (
            <div>
              <h2 style={{ marginTop: 0, fontSize: 20 }}>
                Community stop DB
              </h2>
              <p style={{ color: "#666", fontSize: 14, marginTop: 4 }}>
                Areas and landmarks feed discovery. Add, edit, or delete from
                here.
              </p>

              <div
                style={{
                  marginTop: 16,
                  padding: 14,
                  borderRadius: 14,
                  background: "#F7FAF9",
                  border: "1px solid #e5e5e5",
                }}
              >
                <strong style={{ fontSize: 13 }}>Add area / landmark</strong>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 8,
                    marginTop: 10,
                  }}
                >
                  <input
                    placeholder="Name · e.g. Caltex Chowk"
                    value={newArea.name}
                    onChange={(e) =>
                      setNewArea((d) => ({ ...d, name: e.target.value }))
                    }
                    style={inputStyle}
                  />
                  <input
                    placeholder="City · e.g. Karachi"
                    value={newArea.cityName}
                    onChange={(e) =>
                      setNewArea((d) => ({ ...d, cityName: e.target.value }))
                    }
                    style={inputStyle}
                  />
                  <input
                    placeholder="Lat"
                    value={newArea.lat}
                    onChange={(e) =>
                      setNewArea((d) => ({ ...d, lat: e.target.value }))
                    }
                    style={inputStyle}
                  />
                  <input
                    placeholder="Lng"
                    value={newArea.lng}
                    onChange={(e) =>
                      setNewArea((d) => ({ ...d, lng: e.target.value }))
                    }
                    style={inputStyle}
                  />
                </div>
                <button
                  type="button"
                  disabled={
                    busy ||
                    !newArea.name.trim() ||
                    !newArea.lat ||
                    !newArea.lng
                  }
                  onClick={() => void createArea()}
                  style={{
                    marginTop: 10,
                    ...btnPrimary,
                    opacity:
                      busy ||
                      !newArea.name.trim() ||
                      !newArea.lat ||
                      !newArea.lng
                        ? 0.5
                        : 1,
                  }}
                >
                  Create
                </button>
              </div>

              {selectedArea ? (
                <div style={{ marginTop: 20 }}>
                  <strong style={{ fontSize: 13 }}>Edit selected</strong>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 8,
                      marginTop: 10,
                    }}
                  >
                    <input
                      value={areaDraft.name}
                      onChange={(e) =>
                        setAreaDraft((d) => ({ ...d, name: e.target.value }))
                      }
                      style={inputStyle}
                      placeholder="Name"
                    />
                    <input
                      value={areaDraft.cityName}
                      onChange={(e) =>
                        setAreaDraft((d) => ({
                          ...d,
                          cityName: e.target.value,
                        }))
                      }
                      style={inputStyle}
                      placeholder="City"
                    />
                    <input
                      value={areaDraft.lat}
                      onChange={(e) =>
                        setAreaDraft((d) => ({ ...d, lat: e.target.value }))
                      }
                      style={inputStyle}
                      placeholder="Lat"
                    />
                    <input
                      value={areaDraft.lng}
                      onChange={(e) =>
                        setAreaDraft((d) => ({ ...d, lng: e.target.value }))
                      }
                      style={inputStyle}
                      placeholder="Lng"
                    />
                    <input
                      value={areaDraft.useCount}
                      onChange={(e) =>
                        setAreaDraft((d) => ({
                          ...d,
                          useCount: e.target.value,
                        }))
                      }
                      style={inputStyle}
                      placeholder="Use count"
                    />
                  </div>
                  <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void saveArea()}
                      style={btnPrimary}
                    >
                      Save changes
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void deleteArea()}
                      style={btnDanger}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ) : (
                <p style={{ color: "#666", marginTop: 20 }}>
                  Select an area on the left to edit or delete.
                </p>
              )}
            </div>
          ) : !detail ? (
            <p style={{ color: "#666", margin: 0 }}>
              Select a driver to review photos, NIC, plate and corridor.
            </p>
          ) : (
            <ReviewPanel
              detail={detail}
              note={note}
              busy={busy}
              flash={
                flash && selected === detail.accountId ? flash : null
              }
              onNote={setNote}
              onReview={review}
              onOpenPhoto={setLightbox}
            />
          )}
        </div>
      </div>

      {lightbox ? (
        <button
          type="button"
          onClick={() => setLightbox(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.82)",
            border: 0,
            zIndex: 50,
            cursor: "zoom-out",
            display: "grid",
            placeItems: "center",
            padding: 24,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightbox}
            alt="Full size"
            style={{
              maxWidth: "min(960px, 96vw)",
              maxHeight: "90vh",
              borderRadius: 12,
              objectFit: "contain",
            }}
          />
        </button>
      ) : null}
    </div>
  );
}

function ReviewPanel({
  detail,
  note,
  busy,
  flash,
  onNote,
  onReview,
  onOpenPhoto,
}: {
  detail: UserDetail;
  note: string;
  busy: boolean;
  flash: { tone: "ok" | "warn"; message: string } | null;
  onNote: (v: string) => void;
  onReview: (status: "approved" | "rejected") => void;
  onOpenPhoto: (url: string) => void;
}) {
  const tone =
    STATUS_COLOR[detail.reviewStatus] ?? STATUS_COLOR.not_required!;
  const avatar = mediaUrl(detail.avatarUrl);
  const vehicles = useMemo(() => {
    const list = detail.driverData?.vehicles;
    if (Array.isArray(list) && list.length) return list;
    if (detail.driverData?.brand || detail.driverData?.model) {
      return [
        {
          brand: detail.driverData.brand,
          model: detail.driverData.model,
          color: detail.driverData.color,
          vehicleType: detail.driverData.vehicleType,
          seatsAvailable: detail.driverData.seatsAvailable,
          registrationNumber: detail.driverData.registrationNumber,
          photos: [],
        } satisfies Vehicle,
      ];
    }
    return [] as Vehicle[];
  }, [detail.driverData]);

  const checks = [
    {
      label: "Face photo",
      ok: Boolean(avatar),
    },
    {
      label: "Phone verified",
      ok: detail.phoneVerified,
    },
    {
      label: "Email verified",
      ok: detail.emailVerified,
    },
    {
      label: "NIC on file",
      ok: Boolean(detail.nic && String(detail.nic).length >= 5),
    },
    {
      label: "Car photos (2+)",
      ok: vehicles.some((v) => (v.photos?.length ?? 0) >= 2),
    },
    {
      label: "Plate number",
      ok: vehicles.some((v) => Boolean(v.registrationNumber?.trim())),
    },
    {
      label: "Daily route",
      ok: detail.routes.length > 0,
    },
  ];

  return (
    <div>
      <div
        style={{
          display: "flex",
          gap: 16,
          alignItems: "flex-start",
          flexWrap: "wrap",
        }}
      >
        {avatar ? (
          <button
            type="button"
            onClick={() => onOpenPhoto(avatar)}
            style={{
              border: 0,
              padding: 0,
              background: "transparent",
              cursor: "zoom-in",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={avatar}
              alt={`${detail.displayName} face`}
              style={{
                width: 140,
                height: 140,
                borderRadius: 20,
                objectFit: "cover",
                display: "block",
                boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
              }}
            />
          </button>
        ) : (
          <div
            style={{
              width: 140,
              height: 140,
              borderRadius: 20,
              background: "#f0f0f0",
              display: "grid",
              placeItems: "center",
              color: "#888",
              fontSize: 13,
            }}
          >
            No face photo
          </div>
        )}

        <div style={{ flex: 1, minWidth: 220 }}>
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <h2 style={{ margin: 0, fontSize: 26 }}>{detail.displayName}</h2>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: 999,
                background: tone.bg,
                color: tone.fg,
                textTransform: "uppercase",
              }}
            >
              {detail.reviewStatus}
            </span>
            {detail.reportedAt ? (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: "4px 10px",
                  borderRadius: 999,
                  background: "#FDECEC",
                  color: "#B42318",
                }}
              >
                Reported
              </span>
            ) : null}
          </div>
          <p style={{ margin: "8px 0 0", color: "#555", fontSize: 14 }}>
            {detail.email}
          </p>
          <p style={{ margin: "4px 0 0", color: "#555", fontSize: 14 }}>
            {detail.phoneE164 || "No phone"}{" "}
            {detail.phoneVerified ? "· verified" : "· not verified"}
          </p>
          {detail.reviewNote ? (
            <p
              style={{
                margin: "10px 0 0",
                fontSize: 13,
                color: "#9A5B00",
                background: "#FFF4E5",
                padding: "8px 12px",
                borderRadius: 10,
              }}
            >
              Last note: {detail.reviewNote}
            </p>
          ) : null}
        </div>
      </div>

      <Section title="Trust checklist">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          {checks.map((c) => (
            <span
              key={c.label}
              style={{
                fontSize: 12,
                fontWeight: 600,
                padding: "6px 10px",
                borderRadius: 999,
                background: c.ok ? "#E7F2EF" : "#F5F5F5",
                color: c.ok ? "#0F5C4C" : "#777",
              }}
            >
              {c.ok ? "✓" : "–"} {c.label}
            </span>
          ))}
        </div>
      </Section>

      <Section title="Identity">
        <Grid
          rows={[
            ["NIC / CNIC", detail.nic || "—"],
            ["Home area", detail.homeArea || "—"],
            ["Work / destination", detail.workArea || "—"],
            ["Email verified", detail.emailVerified ? "Yes" : "No"],
            ["Phone verified", detail.phoneVerified ? "Yes" : "No"],
            [
              "Seat requests (as driver)",
              String(detail.rideRequestsAsDriver ?? 0),
            ],
          ]}
        />
      </Section>

      <Section title="Vehicles">
        {!vehicles.length ? (
          <p style={{ margin: 0, color: "#888", fontSize: 14 }}>
            No vehicle details on file.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {vehicles.map((v, i) => {
              const photos = (v.photos ?? [])
                .map((p) => mediaUrl(p))
                .filter(Boolean) as string[];
              return (
                <div
                  key={v.id ?? `${v.brand}-${i}`}
                  style={{
                    border: "1px solid #eee",
                    borderRadius: 16,
                    padding: 14,
                    background: "#fafafa",
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      fontWeight: 700,
                      fontSize: 16,
                      color: "#111",
                    }}
                  >
                    {[v.color, v.brand, v.model].filter(Boolean).join(" ") ||
                      `Vehicle ${i + 1}`}
                  </p>
                  <Grid
                    rows={[
                      ["Type", v.vehicleType || "—"],
                      ["Seats offered", String(v.seatsAvailable ?? "—")],
                      ["Registration / plate", v.registrationNumber || "—"],
                    ]}
                  />
                  {photos.length ? (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fill, minmax(160px, 1fr))",
                        gap: 10,
                        marginTop: 12,
                      }}
                    >
                      {photos.map((src) => (
                        <button
                          key={src}
                          type="button"
                          onClick={() => onOpenPhoto(src)}
                          style={{
                            border: 0,
                            padding: 0,
                            background: "transparent",
                            cursor: "zoom-in",
                            borderRadius: 14,
                            overflow: "hidden",
                            aspectRatio: "4 / 3",
                          }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={src}
                            alt="Vehicle"
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                              display: "block",
                            }}
                          />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p
                      style={{
                        margin: "12px 0 0",
                        color: "#b42318",
                        fontSize: 13,
                      }}
                    >
                      No car photos uploaded.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Section>

      <Section title="Daily routes">
        {!detail.routes.length ? (
          <p style={{ margin: 0, color: "#888", fontSize: 14 }}>
            No published daily route yet.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {detail.routes.map((r) => (
              <div
                key={r.id}
                style={{
                  border: "1px solid #eee",
                  borderRadius: 14,
                  padding: 14,
                  background: "#fafafa",
                }}
              >
                <p style={{ margin: 0, fontWeight: 700 }}>
                  {r.name || `${r.from.split(",")[0]} → ${r.to.split(",")[0]}`}
                </p>
                <p style={{ margin: "6px 0 0", fontSize: 13, color: "#555" }}>
                  {r.from} → {r.to}
                </p>
                <p style={{ margin: "6px 0 0", fontSize: 13, color: "#555" }}>
                  {r.seatsAvailable} seat{r.seatsAvailable === 1 ? "" : "s"} ·{" "}
                  {r.scheduleDays.join(" ")} · {r.stops} corridor stop
                  {r.stops === 1 ? "" : "s"}
                </p>
              </div>
            ))}
          </div>
        )}
      </Section>

      {detail.reportedAt || detail.reportNote ? (
        <Section title="Safety reports">
          <p style={{ margin: 0, fontSize: 13, color: "#555" }}>
            Reported at: {detail.reportedAt || "—"}
          </p>
          {detail.reportNote ? (
            <pre
              style={{
                marginTop: 8,
                whiteSpace: "pre-wrap",
                fontSize: 12,
                background: "#FDECEC",
                padding: 12,
                borderRadius: 12,
                color: "#7A1C12",
              }}
            >
              {detail.reportNote}
            </pre>
          ) : null}
        </Section>
      ) : null}

      {detail.hasVehicle ? (
        <Section title="Decision">
          {flash ? (
            <div
              style={{
                marginBottom: 12,
                padding: "14px 16px",
                borderRadius: 14,
                background: flash.tone === "ok" ? "#E7F2EF" : "#FFF4E5",
                color: flash.tone === "ok" ? "#0F5C4C" : "#9A5B00",
                fontWeight: 700,
                fontSize: 15,
              }}
            >
              {flash.tone === "ok" ? "✓ " : "! "}
              {flash.message}
            </div>
          ) : null}
          {detail.reviewStatus === "approved" ? (
            <div
              style={{
                marginBottom: 12,
                padding: "12px 14px",
                borderRadius: 12,
                background: "#E7F2EF",
                color: "#0F5C4C",
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              Status: Approved
              {detail.reviewedAt
                ? ` · ${new Date(detail.reviewedAt).toLocaleString()}`
                : ""}
              . Driver dashboard is unlocked.
            </div>
          ) : null}
          {detail.reviewStatus === "rejected" ? (
            <div
              style={{
                marginBottom: 12,
                padding: "12px 14px",
                borderRadius: 12,
                background: "#FDECEC",
                color: "#B42318",
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              Status: Rejected
              {detail.reviewedAt
                ? ` · ${new Date(detail.reviewedAt).toLocaleString()}`
                : ""}
              . Driver was notified.
            </div>
          ) : null}
          <textarea
            value={note}
            onChange={(e) => onNote(e.target.value)}
            placeholder="Optional note (shown if you reject)"
            rows={3}
            style={{
              width: "100%",
              borderRadius: 12,
              border: "1px solid #ddd",
              padding: 12,
              boxSizing: "border-box",
              fontSize: 14,
              resize: "vertical",
            }}
          />
          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            <button
              type="button"
              disabled={busy}
              onClick={() => onReview("approved")}
              style={btn("#0F5C4C")}
            >
              {busy ? "Saving…" : "Approve driver"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onReview("rejected")}
              style={btn("#b42318")}
            >
              Reject
            </button>
          </div>
          <p style={{ margin: "10px 0 0", fontSize: 12, color: "#777" }}>
            Approve only if face, car photos, plate and NIC look consistent and
            real. Driver gets an in-app alert immediately.
          </p>
        </Section>
      ) : (
        <Section title="Rider corridor">
          <Grid
            rows={[
              ["Home / pickup", detail.homeArea || "—"],
              ["Destination", detail.workArea || "—"],
              [
                "Requests as rider",
                String(detail.rideRequestsAsRider ?? 0),
              ],
            ]}
          />
        </Section>
      )}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section style={{ marginTop: 22 }}>
      <h3
        style={{
          margin: "0 0 10px",
          fontSize: 13,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "#0F5C4C",
        }}
      >
        {title}
      </h3>
      {children}
    </section>
  );
}

function Grid({ rows }: { rows: Array<[string, string]> }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "160px 1fr",
        gap: "8px 12px",
        marginTop: 8,
        fontSize: 14,
      }}
    >
      {rows.map(([label, value]) => (
        <div key={label} style={{ display: "contents" }}>
          <div style={{ color: "#777" }}>{label}</div>
          <div style={{ color: "#111", fontWeight: 600, wordBreak: "break-word" }}>
            {value}
          </div>
        </div>
      ))}
    </div>
  );
}

function btn(bg: string): React.CSSProperties {
  return {
    flex: 1,
    height: 48,
    border: 0,
    borderRadius: 999,
    background: bg,
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: 15,
  };
}

const inputStyle: React.CSSProperties = {
  height: 40,
  borderRadius: 10,
  border: "1px solid #ddd",
  padding: "0 12px",
  fontSize: 14,
  width: "100%",
  boxSizing: "border-box",
};

const btnPrimary: React.CSSProperties = {
  height: 40,
  border: 0,
  borderRadius: 999,
  background: "#0F5C4C",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer",
  fontSize: 13,
  padding: "0 16px",
};

const btnDanger: React.CSSProperties = {
  height: 40,
  border: 0,
  borderRadius: 999,
  background: "#B42318",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer",
  fontSize: 13,
  padding: "0 16px",
};
