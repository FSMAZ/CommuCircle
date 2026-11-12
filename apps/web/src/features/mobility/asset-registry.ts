/** Asset keys for the GLB models in public/assets/mobility. */
export const MOBILITY_ASSET_KEYS = {
  bike: "bike.default",
  car: "car.default",
  rickshaw: "rickshaw.default",
  pedestrian: "pedestrian.default",
} as const;

export type MobilityAssetType = keyof typeof MOBILITY_ASSET_KEYS;

export function mobilityAssetKey(type: MobilityAssetType): string {
  return MOBILITY_ASSET_KEYS[type];
}
