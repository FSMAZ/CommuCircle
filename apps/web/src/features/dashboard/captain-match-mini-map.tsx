"use client";

import type { CaptainMatch } from "@/features/dashboard/captain-match-types";

type CaptainMatchMiniMapProps = {
  captain: CaptainMatch;
  className?: string;
};

/** Lightweight route preview — no Leaflet per card (mobile-friendly). */
export function CaptainMatchMiniMap({
  captain,
  className = "",
}: CaptainMatchMiniMapProps) {
  const pts = captain.routePath;
  if (pts.length < 2) return null;

  const lats = pts.map((p) => p.lat);
  const lngs = pts.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const pad = 0.08;
  const latR = maxLat - minLat || 0.01;
  const lngR = maxLng - minLng || 0.01;

  const toXY = (lat: number, lng: number) => {
    const x = ((lng - minLng) / lngR) * 80 + 10;
    const y = 50 - ((lat - minLat) / latR) * 36;
    return { x, y };
  };

  const poly = pts
    .map((p) => {
      const { x, y } = toXY(p.lat, p.lng);
      return `${x},${y}`;
    })
    .join(" ");

  const start = toXY(pts[0]!.lat, pts[0]!.lng);
  const end = toXY(pts[pts.length - 1]!.lat, pts[pts.length - 1]!.lng);

  return (
    <div
      className={[
        "relative overflow-hidden rounded-[14px] bg-[#e8f0ec]",
        className,
      ].join(" ")}
    >
      <svg
        viewBox="0 0 100 56"
        className="h-full w-full"
        aria-hidden
        preserveAspectRatio="xMidYMid meet"
      >
        <polyline
          points={poly}
          fill="none"
          stroke="#0F5C4C"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={start.x} cy={start.y} r="3.5" fill="#0F5C4C" />
        <circle
          cx={end.x}
          cy={end.y}
          r="3.5"
          fill="#fff"
          stroke="#0F5C4C"
          strokeWidth="1.5"
        />
      </svg>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#e8f0ec] to-transparent px-2 pb-1.5 pt-4">
        <p className="truncate text-[9px] font-semibold text-[#0F5C4C]">
          {captain.routeFrom.split(",")[0]} → {captain.routeTo.split(",")[0]}
        </p>
      </div>
    </div>
  );
}
