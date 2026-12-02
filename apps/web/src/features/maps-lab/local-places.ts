import { haversineMeters } from "./geo-utils";
import type { SearchHit } from "./types";

/** Client-side fallback when maps-api is offline — Karachi-first. */
export const LOCAL_PLACES: SearchHit[] = [
  { id: "khi-malir", label: "Malir", subtitle: "Karachi", lat: 24.8934, lng: 67.2116 },
  { id: "khi-malir-cantt", label: "Malir Cantt", subtitle: "Karachi", lat: 24.9185, lng: 67.188 },
  { id: "khi-malir-halt", label: "Malir Halt", subtitle: "Karachi", lat: 24.8825, lng: 67.1795 },
  { id: "khi-clifton", label: "Clifton", subtitle: "Karachi", lat: 24.8125, lng: 67.0225 },
  { id: "khi-dha5", label: "DHA Phase 5", subtitle: "Karachi", lat: 24.8055, lng: 67.0682 },
  { id: "khi-dha6", label: "DHA Phase 6", subtitle: "Karachi", lat: 24.793, lng: 67.062 },
  { id: "khi-gulshan", label: "Gulshan-e-Iqbal", subtitle: "Karachi", lat: 24.918, lng: 67.097 },
  { id: "khi-jauhar", label: "Gulistan-e-Jauhar", subtitle: "Karachi", lat: 24.9205, lng: 67.135 },
  { id: "khi-north", label: "North Nazimabad", subtitle: "Karachi", lat: 24.938, lng: 67.042 },
  { id: "khi-saddar", label: "Saddar", subtitle: "Karachi", lat: 24.8615, lng: 67.0099 },
  { id: "khi-tariq", label: "Tariq Road", subtitle: "Karachi", lat: 24.872, lng: 67.059 },
  { id: "khi-korangi", label: "Korangi", subtitle: "Karachi", lat: 24.845, lng: 67.145 },
  { id: "khi-korangi-crossing", label: "Korangi Crossing", subtitle: "Karachi", lat: 24.8175, lng: 67.108 },
  { id: "khi-aman-tower", label: "Aman Tower", subtitle: "Korangi, Karachi", lat: 24.8174, lng: 67.1082 },
  { id: "khi-indus", label: "Indus Hospital", subtitle: "Korangi, Karachi", lat: 24.8162, lng: 67.1101 },
  { id: "khi-landhi", label: "Landhi", subtitle: "Karachi", lat: 24.8455, lng: 67.19 },
  { id: "khi-surjani", label: "Surjani Town", subtitle: "Karachi", lat: 25.0205, lng: 67.075 },
  { id: "khi-orangi", label: "Orangi Town", subtitle: "Karachi", lat: 24.95, lng: 66.99 },
  { id: "khi-pechs", label: "PECHS", subtitle: "Karachi", lat: 24.872, lng: 67.055 },
  { id: "khi-indus-chowrangi", label: "Indus Chowrangi", subtitle: "Karachi", lat: 24.8465, lng: 67.1601 },
  { id: "khi-quaidabad", label: "Quaidabad", subtitle: "Karachi", lat: 24.8551, lng: 67.2117 },
  { id: "khi-imtiaz-qayyumabad", label: "Imtiaz Mega Qayyumabad", subtitle: "Defence, Karachi", lat: 24.8313, lng: 67.0805 },
  { id: "khi-kababjees-dv", label: "Kababjees Defence View", subtitle: "Karachi", lat: 24.8315, lng: 67.0791 },
  { id: "khi-aone", label: "A-One Super Store", subtitle: "DHA Phase 4", lat: 24.8205, lng: 67.0659 },
  { id: "khi-governor", label: "Governor House", subtitle: "Saddar, Karachi", lat: 24.8509, lng: 67.026 },
  { id: "khi-scout", label: "Scout Auditorium", subtitle: "Saddar, Karachi", lat: 24.8529, lng: 67.0232 },
  { id: "khi-manzoor", label: "Manzoor Colony", subtitle: "Karachi", lat: 24.8457, lng: 67.0877 },
  { id: "khi-iqra", label: "Iqra University", subtitle: "Defence View", lat: 24.8396, lng: 67.0823 },
  { id: "khi-baloch", label: "Baloch Pul", subtitle: "Shahrah-e-Faisal", lat: 24.8718, lng: 67.0798 },
  { id: "khi-ftc", label: "FTC", subtitle: "Shahrah-e-Faisal", lat: 24.8585, lng: 67.0523 },
  { id: "khi-tariq", label: "Tariq Road", subtitle: "PECHS, Karachi", lat: 24.876, lng: 67.063 },
  { id: "khi-bahadurabad", label: "Bahadurabad", subtitle: "Karachi", lat: 24.8823, lng: 67.0674 },
  { id: "khi-bahria-icon", label: "Bahria Icon Tower", subtitle: "Clifton", lat: 24.8118, lng: 67.0287 },
  { id: "khi-hussainabad", label: "Hussainabad", subtitle: "F.B. Area", lat: 24.9159, lng: 67.0596 },
  { id: "khi-airport", label: "Jinnah International Airport", subtitle: "Karachi", lat: 24.906, lng: 67.1608 },
  { id: "khi-bahria", label: "Bahria Town Karachi", subtitle: "Karachi", lat: 25.015, lng: 67.31 },
  { id: "khi-jail", label: "Jail Chowrangi", subtitle: "Karachi", lat: 24.905, lng: 67.075 },
  { id: "khi-safoora", label: "Safoora Chowrangi", subtitle: "Karachi", lat: 24.925, lng: 67.14 },
  { id: "khi-nagan", label: "Nagan Chowrangi", subtitle: "Karachi", lat: 24.965, lng: 67.065 },
  { id: "khi-fb", label: "F.B. Area", subtitle: "Karachi", lat: 24.925, lng: 67.08 },
  { id: "khi-sea", label: "Sea View", subtitle: "Karachi", lat: 24.805, lng: 67.03 },
  { id: "khi-haji-camp", label: "Haji Camp", subtitle: "Karachi", lat: 24.91, lng: 67.08 },
  { id: "khi-numaish", label: "Numaish Chowrangi", subtitle: "Karachi", lat: 24.875, lng: 67.035 },
  { id: "khi-empress", label: "Empress Market", subtitle: "Saddar, Karachi", lat: 24.859, lng: 67.01 },
  { id: "lhr-gulberg", label: "Gulberg", subtitle: "Lahore", lat: 31.51, lng: 74.345 },
  { id: "lhr-dha", label: "DHA Lahore", subtitle: "Lahore", lat: 31.4697, lng: 74.4111 },
  { id: "isb-blue", label: "Blue Area", subtitle: "Islamabad", lat: 33.718, lng: 73.071 },
];

export function searchLocalPlaces(q: string, limit = 8): SearchHit[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return [];
  return LOCAL_PLACES.filter((p) =>
    `${p.label} ${p.subtitle ?? ""}`.toLowerCase().includes(needle),
  )
    .sort((a, b) => {
      const as = a.label.toLowerCase().startsWith(needle) ? 0 : 1;
      const bs = b.label.toLowerCase().startsWith(needle) ? 0 : 1;
      return as - bs || a.label.localeCompare(b.label);
    })
    .slice(0, limit);
}

/** Exact local label only when pin is on/very near a curated place — never "Near …". */
export function reverseLocalPlace(
  lat: number,
  lng: number,
  maxM = 90,
): { label: string; subtitle?: string } {
  let best: SearchHit | null = null;
  let bestD = Number.POSITIVE_INFINITY;
  for (const p of LOCAL_PLACES) {
    const d = haversineMeters({ lat, lng }, p);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best && bestD <= maxM) {
    return { label: best.label, subtitle: best.subtitle };
  }
  return { label: "Selected location", subtitle: "Dropped pin" };
}
