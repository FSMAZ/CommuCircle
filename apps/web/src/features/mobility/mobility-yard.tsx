"use client";

import { useEffect, useMemo, useState } from "react";

import { zonesForPoints } from "@/features/map/hex-cell";
import { LineLayer, PinMarker, ZoneLayer } from "@/features/map/maplibre/maplibre-layers";
import { useMaplibre } from "@/features/map/maplibre/maplibre-canvas";
import { mobilityAssetKey } from "@/features/mobility/asset-registry";
import { ROAD, ROUTE_STOPS, poseAt } from "@/features/mobility/drive-route";
import { commitLiveFix, type DeviceFix } from "@/features/mobility/live-follow";
import { canSeeRouteVehicle } from "@/features/mobility/route-vehicle-visibility";
import {
  fetchManifest,
  LocationStream,
  MobilityLayer,
  MobilityRenderer,
} from "@/features/mobility-3d";

/** This route belongs to one driver. The map shows that driver's vehicle only. */
const ROUTE_DRIVER = {
  driverId: "route-driver",
  acceptedRiderIds: ["booked-rider"],
  viewerId: "route-driver",
  vehicleId: "route-driver-vehicle",
  vehicleType: "car" as const,
};

/**
 * One route, one vehicle, the same way a booked ride works.
 * The phone fix moves or stops that vehicle. Other vehicles are not drawn.
 */
export function MobilityYard() {
  const ctx = useMaplibre();
  const zones = useMemo(() => zonesForPoints(ROAD), []);
  const [lines, setLines] = useState<string[]>(["Loading your vehicle…"]);
  const visible = canSeeRouteVehicle(ROUTE_DRIVER);

  useEffect(() => {
    if (!ctx || !visible) return;
    const { map } = ctx;
    let cancelled = false;
    let uninstall = () => {};
    let renderer: MobilityRenderer | null = null;
    let timer = 0;
    const started = performance.now();
    const seen = new Map<string, DeviceFix>();

    void fetchManifest("/assets/mobility/manifest.json")
      .then((manifest) => {
        if (cancelled) return;
        const stream = new LocationStream();
        renderer = new MobilityRenderer({
          manifest,
          interpolator: { renderDelayMs: 1100, maxBuffer: 40 },
          sizing: { minPx: 52, maxScale: 8 },
          onError: (error) => {
            setLines([error instanceof Error ? error.message : "A vehicle model failed to load."]);
          },
        });
        renderer.attachStream(stream);
        stream.setAuthorizedEntities([ROUTE_DRIVER.vehicleId]);
        uninstall = MobilityLayer.install(map, renderer).uninstall;
        const push = () => {
          const elapsed = performance.now() - started;
          const recordedAt = Date.now();
          const sample = poseAt(elapsed);
          const fix: DeviceFix = {
            lat: sample.lat,
            lng: sample.lng,
            recordedAt,
            heading: sample.heading,
            accuracy: 8,
          };
          const { motion, committed } = commitLiveFix(seen.get(ROUTE_DRIVER.vehicleId) ?? null, fix);
          seen.set(ROUTE_DRIVER.vehicleId, committed);
          stream.push({
            entityId: ROUTE_DRIVER.vehicleId,
            vehicleType: ROUTE_DRIVER.vehicleType,
            assetKey: mobilityAssetKey(ROUTE_DRIVER.vehicleType),
            lat: motion.lat,
            lng: motion.lng,
            heading: motion.heading,
            speed: motion.speed,
            accuracy: 8,
            status: motion.status,
            recordedAt,
          });
          const action = motion.status === "stopped" ? "stopped at" : "moving toward";
          if (!cancelled) setLines([`Your car — ${action} ${sample.place}`]);
          map.triggerRepaint();
        };
        push();
        timer = window.setInterval(push, 1000);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLines([error instanceof Error ? error.message : "The vehicles could not load."]);
        }
      });

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      uninstall();
      renderer?.dispose();
    };
  }, [ctx, visible]);

  return (
    <>
      <ZoneLayer zones={zones} />
      <LineLayer path={ROAD} color="#0B6E4F" width={6} />
      {ROUTE_STOPS.map((stop, index) => (
        <PinMarker
          key={stop.name}
          position={stop}
          label={String(index + 1)}
          color="#025833"
          scale={11}
          anchor="bottom"
          title={stop.name}
        />
      ))}
      <div className="pointer-events-none absolute left-3 top-3 z-30 max-w-[280px] rounded-2xl bg-white/95 px-3 py-2 text-[12px] leading-5 text-[#1c1917] shadow">
        <p className="font-semibold">Your vehicle on this route</p>
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <p className="text-[#57534e]">Other vehicles stay off the map.</p>
      </div>
    </>
  );
}
