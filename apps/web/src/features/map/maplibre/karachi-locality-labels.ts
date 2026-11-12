/**
 * Compact place names OpenStreetMap records only as a shop, bus stop, or
 * hospital. Each coordinate is that real feature, so Korangi 2.5 is one
 * spot instead of the long road, and Babar Market sits in Landhi.
 */
export type LocalityLabel = {
  name: string;
  lat: number;
  lng: number;
  /** Area names show from a neighbourhood zoom. Sectors show when you zoom in. */
  kind: "area" | "sector";
};

export const KARACHI_LOCALITY_LABELS: LocalityLabel[] = [
  { name: "Korangi 1", lat: 24.82223, lng: 67.13326, kind: "area" },
  { name: "Korangi 2.5", lat: 24.82109, lng: 67.1437, kind: "area" },
  { name: "Korangi 3", lat: 24.82664, lng: 67.15533, kind: "area" },
  { name: "Korangi 3.5", lat: 24.82576, lng: 67.15429, kind: "area" },
  { name: "Korangi 4", lat: 24.828, lng: 67.1581, kind: "area" },
  { name: "Korangi 5", lat: 24.82826, lng: 67.16213, kind: "area" },
  { name: "Korangi 6", lat: 24.82939, lng: 67.16932, kind: "area" },
  { name: "Babar Market", lat: 24.8445, lng: 67.19286, kind: "area" },
  { name: "Landhi", lat: 24.83519, lng: 67.17741, kind: "area" },
  { name: "Landhi 89 Chowk", lat: 24.84677, lng: 67.20591, kind: "area" },
  { name: "Defence", lat: 24.83285, lng: 67.06302, kind: "area" },
  { name: "Defence View Phase 1", lat: 24.83516, lng: 67.08034, kind: "area" },
  { name: "Defence View Phase 2", lat: 24.84022, lng: 67.08084, kind: "area" },
  { name: "Korangi Crossing", lat: 24.82032, lng: 67.10317, kind: "area" },
  { name: "Landhi Sector 21", lat: 24.85209, lng: 67.18647, kind: "sector" },
  { name: "Korangi Sector 5", lat: 24.84233, lng: 67.09478, kind: "sector" },
  { name: "Korangi Sector 7 A", lat: 24.84604, lng: 67.13365, kind: "sector" },
  { name: "Korangi Sector 8 B", lat: 24.84661, lng: 67.13686, kind: "sector" },
  { name: "Korangi Sector 10", lat: 24.85682, lng: 67.15016, kind: "sector" },
  { name: "Korangi Sector 15", lat: 24.83976, lng: 67.1165, kind: "sector" },
  { name: "Korangi Sector 16", lat: 24.84156, lng: 67.12702, kind: "sector" },
  { name: "Korangi Sector 17", lat: 24.84336, lng: 67.13981, kind: "sector" },
  { name: "Korangi Sector 18", lat: 24.8443, lng: 67.14389, kind: "sector" },
  { name: "Korangi Sector 20", lat: 24.85025, lng: 67.17009, kind: "sector" },
  { name: "Korangi Sector 22", lat: 24.83158, lng: 67.09646, kind: "sector" },
  { name: "Korangi Sector 23", lat: 24.83469, lng: 67.10962, kind: "sector" },
  { name: "Korangi Sector 24", lat: 24.83808, lng: 67.12659, kind: "sector" },
  { name: "Korangi Sector 25", lat: 24.8383, lng: 67.13607, kind: "sector" },
  { name: "Korangi Sector 26", lat: 24.83989, lng: 67.14387, kind: "sector" },
  { name: "Korangi Sector 27", lat: 24.84287, lng: 67.14967, kind: "sector" },
  { name: "Korangi Sector 28", lat: 24.84686, lng: 67.17223, kind: "sector" },
  { name: "Korangi Sector 30", lat: 24.82562, lng: 67.10145, kind: "sector" },
  { name: "Korangi Sector 31", lat: 24.82564, lng: 67.11256, kind: "sector" },
  { name: "Korangi Sector 32 C", lat: 24.82805, lng: 67.13365, kind: "sector" },
  { name: "Korangi Sector 33 A", lat: 24.82092, lng: 67.14307, kind: "sector" },
  { name: "Korangi Sector 33 B", lat: 24.82486, lng: 67.14559, kind: "sector" },
  { name: "Korangi Sector 33 C", lat: 24.82895, lng: 67.1417, kind: "sector" },
  { name: "Korangi Sector 33 D", lat: 24.83383, lng: 67.14073, kind: "sector" },
  { name: "Korangi Sector 33 E", lat: 24.83713, lng: 67.13911, kind: "sector" },
  { name: "Korangi Sector 33 F", lat: 24.83278, lng: 67.13739, kind: "sector" },
  { name: "Korangi Sector 33 P", lat: 24.8254, lng: 67.14342, kind: "sector" },
  { name: "Korangi Sector 33 Q", lat: 24.8244, lng: 67.13919, kind: "sector" },
  { name: "Korangi Sector 34/1", lat: 24.82778, lng: 67.14787, kind: "sector" },
  { name: "Korangi Sector 34/2", lat: 24.83081, lng: 67.14722, kind: "sector" },
  { name: "Korangi Sector 34/3", lat: 24.83675, lng: 67.14565, kind: "sector" },
  { name: "Korangi Sector 35 A", lat: 24.83332, lng: 67.15188, kind: "sector" },
  { name: "Korangi Sector 35 C", lat: 24.82562, lng: 67.15414, kind: "sector" },
  { name: "Korangi Sector 38", lat: 24.8129, lng: 67.10719, kind: "sector" },
  { name: "Korangi Sector 41 A", lat: 24.82089, lng: 67.14037, kind: "sector" },
  { name: "Korangi Sector 41 B", lat: 24.82162, lng: 67.14441, kind: "sector" },
  { name: "Korangi Sector 44 A", lat: 24.82551, lng: 67.16796, kind: "sector" },
  { name: "Korangi Sector 44 B", lat: 24.82613, lng: 67.172, kind: "sector" },
  { name: "Korangi Sector 44 C", lat: 24.82695, lng: 67.17725, kind: "sector" },
  { name: "Korangi Sector 51 A", lat: 24.82018, lng: 67.16967, kind: "sector" },
  { name: "Korangi Sector 51 B", lat: 24.82138, lng: 67.17668, kind: "sector" },
  { name: "Korangi Sector 51 C", lat: 24.82248, lng: 67.18338, kind: "sector" },
  { name: "Korangi Sector 51 D", lat: 24.81396, lng: 67.17413, kind: "sector" },
];
