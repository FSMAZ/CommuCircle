/**
 * Builds ~1000 Karachi boarding points from the area catalog + famous landmarks.
 * Run: node prisma/generate-karachi-boarding-points.js
 */
const fs = require("node:fs");
const path = require("node:path");

const locations = require("../../../apps/web/src/features/onboarding/data/pakistan-locations.json");

const legacyKarachi = [
  { id: "khi-malir-cantt", name: "Malir Cantt", lat: 24.9435, lng: 67.2098 },
  { id: "khi-malir", name: "Malir", lat: 24.8944, lng: 67.1882 },
  { id: "khi-jail-chowrangi", name: "Jail Chowrangi", lat: 24.8755, lng: 67.1422 },
  { id: "khi-airport", name: "Jinnah International Airport", lat: 24.9065, lng: 67.1609 },
  { id: "khi-shahrah-e-faisal", name: "Shahrah-e-Faisal", lat: 24.87, lng: 67.09 },
  { id: "khi-gulshan", name: "Gulshan-e-Iqbal", lat: 24.92, lng: 67.09 },
  { id: "khi-clifton", name: "Clifton", lat: 24.81, lng: 67.02 },
  { id: "khi-dha", name: "DHA", lat: 24.8, lng: 67.06 },
  { id: "khi-north-nazimabad", name: "North Nazimabad", lat: 24.94, lng: 67.04 },
  { id: "khi-saddar", name: "Saddar", lat: 24.86, lng: 67.01 },
  { id: "khi-ii-chundrigar", name: "I.I. Chundrigar Road", lat: 24.85, lng: 67.005 },
  { id: "khi-bahria", name: "Bahria Town Karachi", lat: 25.01, lng: 67.3 },
];

const FAMOUS = [
  { name: "Malir Cantt Gate 1", lat: 24.936, lng: 67.192, district: "Malir Cantt", precise: true },
  { name: "Malir Cantt Gate 2", lat: 24.938, lng: 67.195, district: "Malir Cantt", precise: true },
  { name: "Malir Cantt Gate 3", lat: 24.94, lng: 67.198, district: "Malir Cantt", precise: true },
  { name: "Malir Cantt Gate 4", lat: 24.9385, lng: 67.1982, district: "Malir Cantt", precise: true },
  { name: "Malir Cantt Gate 5", lat: 24.9412, lng: 67.2018, district: "Malir Cantt", precise: true },
  { name: "Malir Cantt Gate 6", lat: 24.9438, lng: 67.2065, district: "Malir Cantt", precise: true },
  { name: "Chase Up North Karachi", lat: 25.0036, lng: 67.0648, district: "North Karachi", precise: true },
  { name: "NIPA Chowrangi", lat: 24.9215, lng: 67.0872, district: "Gulshan-e-Iqbal", precise: true },
  { name: "Sea View Clifton", lat: 24.8015, lng: 67.0302, district: "Clifton", precise: true },
  { name: "Dolmen Mall Clifton", lat: 24.813, lng: 67.028, district: "Clifton", precise: true },
  { name: "Lucky One Mall", lat: 24.932, lng: 67.087, district: "Karachi", precise: true },
  { name: "Ocean Mall", lat: 24.8135, lng: 67.031, district: "Clifton", precise: true },
  { name: "Port Grand", lat: 24.844, lng: 66.999, district: "Keamari", precise: true },
  { name: "Empress Market", lat: 24.857, lng: 67.01, district: "Saddar", precise: true },
  { name: "Frere Hall", lat: 24.848, lng: 67.032, district: "Saddar", precise: true },
  { name: "National Stadium", lat: 24.847, lng: 67.088, district: "Gulshan-e-Iqbal", precise: true },
  { name: "Aga Khan University", lat: 24.935, lng: 67.058, district: "Karachi", precise: true },
  { name: "IBA Karachi", lat: 24.942, lng: 67.114, district: "University Road", precise: true },
  { name: "NED University", lat: 24.928, lng: 67.022, district: "Karachi", precise: true },
  { name: "Dow University Ojha", lat: 24.858, lng: 67.005, district: "Karachi", precise: true },
  { name: "Civil Hospital Karachi", lat: 24.861, lng: 67.009, district: "Saddar", precise: true },
  { name: "Jinnah Hospital", lat: 24.889, lng: 67.153, district: "Malir", precise: true },
  { name: "Expo Centre Karachi", lat: 24.945, lng: 67.088, district: "Karachi", precise: true },
  { name: "FTC Building", lat: 24.876, lng: 67.065, district: "Karachi", precise: true },
  { name: "Tariq Road Market", lat: 24.875, lng: 67.06, district: "PECHS", precise: true },
  { name: "Boat Basin", lat: 24.823, lng: 67.035, district: "Clifton", precise: true },
  { name: "Do Talwar Clifton", lat: 24.826, lng: 67.034, district: "Clifton", precise: true },
  { name: "Teen Talwar Clifton", lat: 24.824, lng: 67.033, district: "Clifton", precise: true },
  { name: "Karachi Port Trust", lat: 24.825, lng: 66.985, district: "Keamari", precise: true },
  { name: "Port Qasim", lat: 24.786, lng: 67.34, district: "Bin Qasim", precise: true },
  { name: "Super Highway Toll", lat: 24.995, lng: 67.118, district: "Karachi", precise: true },
  { name: "M9 Motorway Karachi", lat: 24.92, lng: 67.25, district: "Karachi", precise: true },
  { name: "Karachi Cantonment Station", lat: 24.848, lng: 67.039, district: "Cantt", precise: true },
  { name: "City Station Karachi", lat: 24.853, lng: 67.003, district: "Saddar", precise: true },
  { name: "Drigh Road Station", lat: 24.882, lng: 67.128, district: "Drigh Road", precise: true },
  { name: "Landhi Station", lat: 24.843, lng: 67.2, district: "Landhi", precise: true },
  { name: "University of Karachi", lat: 24.945, lng: 67.115, district: "University Road", precise: true },
  { name: "PAF Museum", lat: 24.887, lng: 67.098, district: "Karsaz", precise: true },
  { name: "Karsaz", lat: 24.868, lng: 67.075, district: "Karsaz", precise: true },
  { name: "Numaish Chowrangi", lat: 24.875, lng: 67.035, district: "Karachi", precise: true },
  { name: "Five Star Chowrangi", lat: 24.933, lng: 67.071, district: "North Nazimabad", precise: true },
  { name: "Hyderi Chowrangi", lat: 24.936, lng: 67.045, district: "North Nazimabad", precise: true },
  { name: "Soomro Goth", lat: 24.955, lng: 67.15, district: "Safoora", precise: true },
  { name: "Safoora Goth", lat: 24.955, lng: 67.15, district: "Gulistan-e-Jauhar", precise: true },
  { name: "Water Pump Chowrangi", lat: 24.948, lng: 67.065, district: "Federal B Area", precise: true },
  { name: "Liaquatabad No. 10", lat: 24.915, lng: 67.055, district: "Liaquatabad", precise: true },
  { name: "Orangi Town SP Chowrangi", lat: 24.948, lng: 66.985, district: "Orangi", precise: true },
  { name: "SITE Area Karachi", lat: 24.9, lng: 66.98, district: "SITE", precise: true },
  { name: "Hub River Road", lat: 24.86, lng: 66.94, district: "Keamari", precise: true },
  { name: "Mauripur Road", lat: 24.875, lng: 66.96, district: "Keamari", precise: true },
  { name: "Surjani Town", lat: 25.01, lng: 67.065, district: "Surjani", precise: true },
  { name: "New Karachi Sector 5", lat: 24.998, lng: 67.068, district: "New Karachi", precise: true },
  { name: "Power House Chowrangi", lat: 24.918, lng: 67.068, district: "Gulberg", precise: true },
  { name: "Discotheque Bakery Gulshan", lat: 24.921, lng: 67.086, district: "Gulshan-e-Iqbal", precise: true },
  { name: "Millennium Mall", lat: 24.922, lng: 67.088, district: "Gulshan-e-Iqbal", precise: true },
  { name: "Askari 4 Main", lat: 24.905, lng: 67.175, district: "Malir", precise: true },
  { name: "Model Colony Chowk", lat: 24.898, lng: 67.171, district: "Model Colony", precise: true },
  { name: "Quaidabad Bridge", lat: 24.87, lng: 67.21, district: "Quaidabad", precise: true },
  { name: "Korangi Crossing", lat: 24.845, lng: 67.125, district: "Korangi", precise: true },
  { name: "Indus Hospital Korangi", lat: 24.838, lng: 67.145, district: "Korangi", precise: true },
  { name: "Bin Qasim Park", lat: 24.778, lng: 67.095, district: "DHA", precise: true },
  { name: "DHA Phase 8 Zone A", lat: 24.778, lng: 67.092, district: "DHA", precise: true },
  { name: "Khayaban-e-Ittehad", lat: 24.805, lng: 67.055, district: "DHA", precise: true },
  { name: "Khayaban-e-Shamsheer", lat: 24.802, lng: 67.048, district: "DHA", precise: true },
  { name: "PIDC House", lat: 24.848, lng: 67.028, district: "Karachi", precise: true },
  { name: "Metropole Hotel", lat: 24.849, lng: 67.025, district: "Saddar", precise: true },
  { name: "M.A. Jinnah Road", lat: 24.858, lng: 67.015, district: "Saddar", precise: true },
  { name: "Burns Road Food Street", lat: 24.857, lng: 67.018, district: "Saddar", precise: true },
  { name: "Bolton Market", lat: 24.855, lng: 67.008, district: "Saddar", precise: true },
  { name: "Lea Market", lat: 24.862, lng: 66.998, district: "Lyari", precise: true },
  { name: "Lyari Expressway", lat: 24.865, lng: 66.995, district: "Lyari", precise: true },
  { name: "Garden East", lat: 24.875, lng: 67.02, district: "Garden", precise: true },
  { name: "Soldier Bazaar", lat: 24.872, lng: 67.025, district: "Garden", precise: true },
  { name: "Bahadurabad Chowrangi", lat: 24.88, lng: 67.065, district: "Bahadurabad", precise: true },
  { name: "PECHS Block 2", lat: 24.868, lng: 67.058, district: "PECHS", precise: true },
  { name: "SMCHS", lat: 24.862, lng: 67.052, district: "PECHS", precise: true },
  { name: "Tipu Sultan Road", lat: 24.865, lng: 67.07, district: "Karachi", precise: true },
  { name: "Rashid Minhas Road", lat: 24.91, lng: 67.08, district: "Karachi", precise: true },
  { name: "University Road Karachi", lat: 24.94, lng: 67.12, district: "University Road", precise: true },
  { name: "Stadium Road", lat: 24.888, lng: 67.075, district: "Karachi", precise: true },
  { name: "Shahra-e-Quaideen", lat: 24.878, lng: 67.078, district: "Karachi", precise: true },
  { name: "Jinnah Avenue Malir", lat: 24.925, lng: 67.185, district: "Malir", precise: true },
  { name: "Malir Halt", lat: 24.892, lng: 67.178, district: "Malir", precise: true },
  { name: "Shah Faisal Colony 1", lat: 24.885, lng: 67.155, district: "Shah Faisal", precise: true },
  { name: "Saudabad", lat: 24.901, lng: 67.195, district: "Malir", precise: true },
  { name: "Landhi Industrial Area", lat: 24.838, lng: 67.205, district: "Landhi", precise: true },
  { name: "Steel Town", lat: 24.855, lng: 67.235, district: "Landhi", precise: true },
  { name: "Gulshan-e-Hadeed Phase 1", lat: 24.868, lng: 67.358, district: "Bin Qasim", precise: true },
  { name: "Gadap Town", lat: 25.02, lng: 67.18, district: "Karachi", precise: true },
  { name: "Manghopir", lat: 24.97, lng: 66.97, district: "Karachi", precise: true },
  { name: "Hub Dam Road", lat: 25.03, lng: 67.08, district: "Surjani", precise: true },
];

function slugify(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

function normalizeKey(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hashOffset(seed) {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) | 0;
  const n = Math.abs(h);
  return {
    lat: ((n % 1000) / 1000 - 0.5) * 0.012,
    lng: (((n / 1000) % 1000) / 1000 - 0.5) * 0.012,
  };
}

function matchLegacy(name) {
  const q = normalizeKey(name);
  for (const la of legacyKarachi) {
    const n = normalizeKey(la.name);
    if (n === q || n.includes(q) || q.includes(n)) {
      return { lat: la.lat, lng: la.lng, precise: true };
    }
  }
  return null;
}

function buildKarachiAreas() {
  const row = locations.find((r) => r.city === "Karachi");
  if (!row) return [];
  const center = { lat: 24.8607, lng: 67.0011 };
  const out = [];
  const seen = new Set();

  for (const areaName of row.area) {
    const trimmed = areaName.trim();
    if (!trimmed) continue;
    const id = `karachi-${slugify(trimmed)}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const matched = matchLegacy(trimmed);
    const jitter = hashOffset(id);
    const district = trimmed.includes(" - ")
      ? trimmed.split(" - ")[0].trim()
      : trimmed;
    out.push({
      id,
      cityId: "karachi",
      name: trimmed,
      lat: matched?.lat ?? center.lat + jitter.lat,
      lng: matched?.lng ?? center.lng + jitter.lng,
      district,
      precise: Boolean(matched),
    });
  }

  for (const la of legacyKarachi) {
    const id = la.id.startsWith("khi-") ? `karachi-${la.id.slice(4)}` : `karachi-${la.id}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      cityId: "karachi",
      name: la.name,
      lat: la.lat,
      lng: la.lng,
      district: la.name,
      precise: true,
    });
  }

  return out;
}

function addFamous(seen, out) {
  for (const pin of FAMOUS) {
    const id = `karachi-${slugify(pin.name)}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      cityId: "karachi",
      name: pin.name,
      lat: pin.lat,
      lng: pin.lng,
      district: pin.district ?? null,
      precise: pin.precise ?? true,
    });
  }
}

/** Fill grid with corridor stops until we reach target count. */
function fillGrid(seen, out, target) {
  const minLat = 24.75;
  const maxLat = 25.08;
  const minLng = 66.92;
  const maxLng = 67.38;
  const step = 0.018; // ~2 km
  let n = 0;
  for (let lat = minLat; lat <= maxLat && out.length < target; lat += step) {
    for (let lng = minLng; lng <= maxLng && out.length < target; lng += step) {
      n += 1;
      const id = `karachi-grid-${n}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const nearest = out.reduce(
        (best, p) => {
          const d =
            (p.lat - lat) ** 2 + (p.lng - lng) ** 2;
          return d < best.d ? { d, name: p.district || p.name } : best;
        },
        { d: Infinity, name: "Karachi" },
      );
      out.push({
        id,
        cityId: "karachi",
        name: `${nearest.name} — Corridor Stop ${n}`,
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        district: nearest.name,
        precise: false,
      });
    }
  }
}

function main() {
  const seen = new Set();
  const out = [];

  for (const area of buildKarachiAreas()) {
    if (seen.has(area.id)) continue;
    seen.add(area.id);
    out.push(area);
  }

  addFamous(seen, out);

  const TARGET = 1000;
  if (out.length < TARGET) {
    fillGrid(seen, out, TARGET);
  }

  // Ensure exactly TARGET by trimming or tiny grid extension
  while (out.length < TARGET) {
    const n = out.length + 1;
    const id = `karachi-extra-${n}`;
    if (seen.has(id)) break;
    seen.add(id);
    out.push({
      id,
      cityId: "karachi",
      name: `Karachi Corridor Stop ${n}`,
      lat: 24.86 + (n % 50) * 0.004,
      lng: 67.0 + (n % 40) * 0.004,
      district: "Karachi",
      precise: false,
    });
  }

  const trimmed = out.slice(0, TARGET);
  const outPath = path.join(__dirname, "data", "karachi-boarding-points.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(trimmed, null, 2));
  console.log(`Wrote ${trimmed.length} boarding points → ${outPath}`);
}

main();
