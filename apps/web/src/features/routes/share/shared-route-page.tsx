"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { decodePolylineToLatLng } from "@/features/routes/polyline";
import {
  decodeSharedRoute,
  googleMapsDirectionsUrl,
  type SharedRoute,
} from "@/features/routes/share-route-link";

const SharedRouteMap = dynamic(
  () => import("@/features/routes/share/shared-route-map").then((mod) => mod.SharedRouteMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-[14px] text-[var(--color-fg-muted)]">
        Loading map…
      </div>
    ),
  },
);

async function fetchRoadLine(route: SharedRoute): Promise<Array<[number, number]> | null> {
  const points = [route.start, ...route.stops, route.end];
  const coords = points.map((point) => `${point.lng},${point.lat}`).join(";");
  const response = await fetch(
    `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=polyline&steps=false`,
  );
  if (!response.ok) return null;
  const data = (await response.json()) as { routes?: Array<{ geometry?: string }> };
  const geometry = data.routes?.[0]?.geometry;
  if (!geometry) return null;
  const line = decodePolylineToLatLng(geometry);
  return line.length >= 2 ? line : null;
}

export function SharedRoutePage() {
  const params = useSearchParams();
  const route = useMemo(() => decodeSharedRoute(params.get("d") ?? ""), [params]);
  const [roadLine, setRoadLine] = useState<Array<[number, number]> | null>(null);

  useEffect(() => {
    if (!route) return;
    // Share links omit polyline on purpose (short URL). Always rebuild the
    // road-following line so the map shows a clear route for anyone who opens it.
    let cancelled = false;
    setRoadLine(null);
    fetchRoadLine(route)
      .then((line) => {
        if (!cancelled) setRoadLine(line);
      })
      .catch(() => {
        if (!cancelled) setRoadLine(null);
      });
    return () => {
      cancelled = true;
    };
  }, [route]);

  if (!route) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-[var(--color-bg)] px-6">
        <p className="max-w-sm text-center text-[15px] text-[var(--color-fg-muted)]">
          This route link is incomplete. Ask the person who shared it to send a new one.
        </p>
      </main>
    );
  }

  const googleUrl = googleMapsDirectionsUrl(route);
  const rows = [
    { role: "Start", label: route.start.label },
    ...route.stops.map((stop, index) => ({ role: `Stop ${index + 1}`, label: stop.label })),
    { role: "Destination", label: route.end.label },
  ];

  return (
    <main className="flex h-[100dvh] flex-col bg-[var(--color-bg)] lg:flex-row">
      <section className="relative min-h-0 flex-1">
        <SharedRouteMap route={route} roadLine={roadLine} />
      </section>
      <aside className="flex max-h-[46vh] w-full shrink-0 flex-col border-t border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-[var(--color-bg)] lg:max-h-none lg:w-[380px] lg:border-l lg:border-t-0">
        <div className="px-5 pb-2 pt-5">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--color-brand)]">
            CommuCircle
          </p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-[-0.03em] text-[var(--color-fg)]">
            Shared route
          </h1>
          <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
            Start, stops, and destination. No account needed.
          </p>
        </div>
        <ol className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-3">
          {rows.map((row) => (
            <li key={`${row.role}-${row.label}`} className="flex gap-3">
              <span className="w-24 shrink-0 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--color-fg-muted)]">
                {row.role}
              </span>
              <span className="text-[14px] text-[var(--color-fg)]">{row.label}</span>
            </li>
          ))}
        </ol>
        <div className="p-5 pt-2">
          <a
            href={googleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 w-full items-center justify-center rounded-[14px] bg-[var(--color-brand)] text-[14px] font-semibold text-[var(--color-on-brand)]"
          >
            Open in Google Maps
          </a>
        </div>
      </aside>
    </main>
  );
}
