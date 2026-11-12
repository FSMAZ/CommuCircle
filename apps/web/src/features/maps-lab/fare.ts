export function estimateFarePkr(distanceMeters: number, passengers: number) {
  const km = distanceMeters / 1000;
  const base = 80;
  const perKm = 28;
  return Math.round(base + km * perKm + Math.max(0, passengers - 1) * 40);
}
