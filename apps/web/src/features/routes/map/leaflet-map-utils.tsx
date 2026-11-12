"use client";

import { useEffect } from "react";
import { useMap } from "react-leaflet";

function mapIsAlive(map: ReturnType<typeof useMap>) {
  const el = map.getContainer?.();
  return Boolean(el && el.isConnected && el.offsetWidth > 0 && el.offsetHeight > 0);
}

/**
 * Leaflet often renders at 0 height until the container is measured.
 * Calling invalidateSize during a zoom animation (or when the pane has no
 * `_leaflet_pos`) throws TypeError — skip those frames.
 */
export function MapInvalidateSize() {
  const map = useMap();
  useEffect(() => {
    const run = () => {
      if (!mapIsAlive(map)) return;
      const zooming = (map as { isZooming?: () => boolean }).isZooming?.();
      if (zooming) return;
      try {
        map.invalidateSize({ animate: false, pan: false });
      } catch {
        /* pane not ready yet */
      }
    };
    run();
    const t1 = window.setTimeout(run, 120);
    const t2 = window.setTimeout(run, 400);
    const t3 = window.setTimeout(run, 900);
    window.addEventListener("resize", run);
    const el = map.getContainer();
    const ro =
      typeof ResizeObserver !== "undefined" && el
        ? new ResizeObserver(() => run())
        : null;
    if (el && ro) ro.observe(el);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener("resize", run);
      ro?.disconnect();
    };
  }, [map]);
  return null;
}

export function MapPickCursor({ active }: { active: boolean }) {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    if (active) el.classList.add("cc-map-pick");
    else el.classList.remove("cc-map-pick");
    return () => el.classList.remove("cc-map-pick");
  }, [active, map]);
  return null;
}
