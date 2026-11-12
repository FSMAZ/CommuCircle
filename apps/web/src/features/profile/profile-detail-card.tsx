"use client";

import { BadgeCheck, Car, MapPin, Phone, ShieldCheck, Star } from "lucide-react";

import { mediaUrl } from "@/lib/media-url";

/** Normalised person shown to the other party (Captain ↔ Circler). */
export type PersonCard = {
  accountId?: string;
  displayName: string;
  avatarUrl: string | null;
  role: "captain" | "circler";
  persona?: string | null;
  ratingAvg?: number | null;
  reviewCount?: number;
  nicOnFile?: boolean;
  phoneVerified?: boolean;
  contactPhone?: string | null;
  homeArea?: string | null;
  workArea?: string | null;
  memberSince?: string | null;
  photos?: string[];
  vehicle?: {
    label?: string | null;
    type?: string | null;
    color?: string | null;
    plate?: string | null;
    seats?: number | null;
  } | null;
};

function initials(name: string) {
  return (
    name
      .split(" ")
      .map((p) => p[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}

function memberSinceLabel(iso?: string | null) {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      year: "numeric",
    });
  } catch {
    return null;
  }
}

/**
 * Full, shareable profile detail card — the same rich card renders for both
 * the Captain (viewing a Circler) and the Circler (viewing a Captain).
 */
export function ProfileDetailCard({ person }: { person: PersonCard }) {
  const isCaptain = person.role === "captain";
  const roleLabel = isCaptain ? "Captain" : "Circler";
  const since = memberSinceLabel(person.memberSince);
  const vehicleLabel = person.vehicle?.label?.trim() || null;
  const photos = (person.photos ?? []).map(mediaUrl).filter(Boolean) as string[];

  return (
    <div className="overflow-hidden rounded-[22px] bg-[color-mix(in_srgb,var(--color-bg)_82%,transparent)] shadow-[var(--elev-1)] ring-1 ring-[color-mix(in_srgb,var(--color-fg)_7%,transparent)]">
      <div className="flex items-start gap-3.5 p-4">
        {person.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mediaUrl(person.avatarUrl) ?? undefined}
            alt=""
            className="size-14 shrink-0 rounded-full object-cover ring-2 ring-[color-mix(in_srgb,var(--color-brand)_30%,transparent)]"
          />
        ) : (
          <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-brand)_16%,transparent)] text-[16px] font-bold text-[var(--color-brand)]">
            {initials(person.displayName)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-[16px] font-semibold text-[var(--color-fg)]">
              {person.displayName}
            </p>
            <span
              className={[
                "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                isCaptain
                  ? "bg-[color-mix(in_srgb,var(--color-brand)_16%,transparent)] text-[var(--color-brand)]"
                  : "bg-[color-mix(in_srgb,var(--color-accent,#c45c26)_16%,transparent)] text-[var(--color-accent,#c45c26)]",
              ].join(" ")}
            >
              {roleLabel}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--color-fg-muted)]">
            {person.reviewCount ? (
              <span className="flex items-center gap-1 font-semibold text-[var(--color-fg)]">
                <Star className="size-3.5 fill-[#f5a524] text-[#f5a524]" />
                {person.ratingAvg?.toFixed(1)}
                <span className="font-normal text-[var(--color-fg-muted)]">
                  ({person.reviewCount})
                </span>
              </span>
            ) : (
              <span>New member</span>
            )}
            {person.persona ? <span>· {person.persona}</span> : null}
            {since ? <span>· Since {since}</span> : null}
          </div>
        </div>
      </div>

      {/* Trust badges */}
      <div className="flex flex-wrap gap-2 px-4">
        {person.nicOnFile ? (
          <span className="flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--color-success,#16a34a)_14%,transparent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-fg)]">
            <ShieldCheck className="size-3.5 text-[var(--color-success,#16a34a)]" />
            NIC verified
          </span>
        ) : null}
        {person.phoneVerified ? (
          <span className="flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-fg)]">
            <BadgeCheck className="size-3.5 text-[var(--color-brand)]" />
            Phone verified
          </span>
        ) : null}
      </div>

      {/* Commute areas */}
      {person.homeArea || person.workArea ? (
        <div className="mt-3 flex items-center gap-2 px-4 text-[13px] text-[var(--color-fg)]">
          <MapPin className="size-4 shrink-0 text-[var(--color-brand)]" />
          <span className="min-w-0 truncate">
            {person.homeArea ?? "—"}
            <span className="text-[var(--color-fg-muted)]"> → </span>
            {person.workArea ?? "—"}
          </span>
        </div>
      ) : null}

      {/* Vehicle (Captain) */}
      {isCaptain && (vehicleLabel || person.vehicle?.type) ? (
        <div className="mt-3 flex items-start gap-2 px-4 text-[13px] text-[var(--color-fg)]">
          <Car className="mt-0.5 size-4 shrink-0 text-[var(--color-brand)]" />
          <div className="min-w-0">
            <p className="font-medium">
              {vehicleLabel || person.vehicle?.type}
            </p>
            <p className="text-[12px] text-[var(--color-fg-muted)]">
              {[
                person.vehicle?.type,
                person.vehicle?.plate,
                person.vehicle?.seats
                  ? `${person.vehicle.seats} seats`
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </div>
      ) : null}

      {/* Contact (after accept) */}
      {person.contactPhone ? (
        <a
          href={`tel:${person.contactPhone}`}
          className="mt-3 flex items-center gap-2 px-4 text-[13px] font-medium text-[var(--color-brand)]"
        >
          <Phone className="size-4" />
          {person.contactPhone}
        </a>
      ) : null}

      {/* Photos */}
      {photos.length ? (
        <div className="mt-3 flex gap-2 overflow-x-auto px-4 pb-4">
          {photos.slice(0, 5).map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={src}
              src={src}
              alt=""
              className="size-16 shrink-0 rounded-[12px] object-cover"
            />
          ))}
        </div>
      ) : (
        <div className="pb-4" />
      )}
    </div>
  );
}
