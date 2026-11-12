import type { LngLat, Vec3 } from '../types';
import { DEG } from './heading-converter';

const EARTH_CIRCUMFERENCE = 40075016.685578488; // metres

export function lngToMercX(lng: number): number { return (180 + lng) / 360; }
export function latToMercY(lat: number): number {
  const s = Math.sin(lat * DEG);
  return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
}
export function mercXToLng(x: number): number { return x * 360 - 180; }
export function mercYToLat(y: number): number {
  const y2 = 180 - y * 360;
  return (360 / Math.PI) * Math.atan(Math.exp((y2 * Math.PI) / 180)) - 90;
}

/** Mercator units per metre at a latitude (this is MapLibre's meterInMercatorCoordinateUnits). */
export function mercatorUnitsPerMetre(lat: number): number {
  return 1 / (EARTH_CIRCUMFERENCE * Math.cos(lat * DEG));
}

/** Ground metres per CSS pixel at a latitude/zoom for a 512px-tile web-mercator map (MapLibre). */
export function metresPerPixel(lat: number, zoom: number): number {
  return (EARTH_CIRCUMFERENCE * Math.cos(lat * DEG)) / (512 * Math.pow(2, zoom));
}

export function haversineMetres(a: LngLat, b: LngLat): number {
  const R = 6371008.8;
  const dLat = (b.lat - a.lat) * DEG, dLng = (b.lng - a.lng) * DEG;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * DEG) * Math.cos(b.lat * DEG) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

/**
 * Relative-to-centre (RTC) world frame. All entity positions are expressed in metres from `origin` so float32
 * on the GPU never sees city-scale coordinates. World axes: X=east, Y=up, Z=south.
 * The same origin/scale are used to build the custom-layer matrix, so world metres map 1:1 onto the map.
 */
export class WorldFrame {
  origin: LngLat;
  /** mercator units per metre at the origin latitude */
  scale: number;
  originX: number;
  originY: number;
  version = 0;

  constructor(origin: LngLat) {
    this.origin = origin; // overwritten by rebase()
    this.scale = 1; this.originX = 0; this.originY = 0;
    this.rebase(origin);
  }

  rebase(origin: LngLat): void {
    this.origin = { lng: origin.lng, lat: origin.lat };
    this.originX = lngToMercX(origin.lng);
    this.originY = latToMercY(origin.lat);
    this.scale = mercatorUnitsPerMetre(origin.lat);
    this.version++;
  }

  toWorld(lat: number, lng: number, altitudeM = 0, out: Vec3 = { x: 0, y: 0, z: 0 }): Vec3 {
    out.x = (lngToMercX(lng) - this.originX) / this.scale;
    out.z = (latToMercY(lat) - this.originY) / this.scale;
    out.y = altitudeM;
    return out;
  }

  toLngLat(x: number, z: number): LngLat {
    return { lng: mercXToLng(this.originX + x * this.scale), lat: mercYToLat(this.originY + z * this.scale) };
  }

  distanceFromOrigin(p: LngLat): number { return haversineMetres(this.origin, p); }
}
