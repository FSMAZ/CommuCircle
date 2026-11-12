"use client";

import { MaplibreCanvas } from "@/features/map/maplibre/maplibre-canvas";
import { routeCamera } from "@/features/mobility/drive-route";
import { MobilityYard } from "@/features/mobility/mobility-yard";

const CAMERA = routeCamera();

export default function MobilityPreviewPage() {
  return (
    <main className="relative h-svh w-full">
      <MaplibreCanvas
        className="h-full w-full"
        defaultCenter={{ lat: CAMERA.lat, lng: CAMERA.lng }}
        defaultGoogleZoom={19}
        pitch={36}
        bearing={CAMERA.bearing}
      >
        <MobilityYard />
      </MaplibreCanvas>
    </main>
  );
}
