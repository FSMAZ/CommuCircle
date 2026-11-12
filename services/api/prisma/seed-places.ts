/**
 * Idempotent seed for the predefined-location catalogue.
 *
 *   pnpm --filter api prisma:seed:places [path/to/file.csv]
 *
 * - Upserts by `slug` (stable key): re-running never creates duplicates.
 * - Every row is validated first; any invalid row aborts the run (no writes).
 * - Never deletes. Rows in the DB but not in the CSV are reported, untouched.
 * - `popularity` is never overwritten (it is derived from usage later).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  PlaceCategory,
  PlaceVerification,
  Prisma,
  PrismaClient,
} from "@prisma/client";
import {
  buildSearchText,
  parseCsv,
  validateSeedRow,
  type PlaceSeedRecord,
} from "../src/places/place-text";

export type SeedResult = {
  file: string;
  created: number;
  updated: number;
  unchanged: number;
  notInCsv: string[];
};

export function loadSeedFile(file: string): PlaceSeedRecord[] {
  const rows = parseCsv(readFileSync(file, "utf8"));
  const problems: string[] = [];
  const records: PlaceSeedRecord[] = [];
  const seen = new Map<string, number>();
  const seenWikidata = new Map<string, number>();
  const seenOsm = new Map<string, number>();

  rows.forEach((row, i) => {
    const line = i + 2;
    const result = validateSeedRow(row);
    if (!result.ok) {
      problems.push(`line ${line} (${row.slug || "?"}): ${result.errors.join("; ")}`);
      return;
    }
    const r = result.record;
    for (const [key, map, label] of [
      [r.slug, seen, "slug"],
      [r.wikidataId, seenWikidata, "wikidata_id"],
      [r.osmId, seenOsm, "osm_id"],
    ] as const) {
      if (!key) continue;
      const prev = map.get(key);
      if (prev) problems.push(`line ${line}: duplicate ${label} "${key}" (first on line ${prev})`);
      else map.set(key, line);
    }
    records.push(r);
  });

  if (problems.length) {
    throw new Error(`Seed file rejected (${problems.length} problem(s)):\n- ${problems.join("\n- ")}`);
  }
  return records;
}

function toData(r: PlaceSeedRecord) {
  return {
    name: r.name,
    nameUr: r.nameUr,
    aliases: r.aliases,
    searchText: buildSearchText(r),
    category: r.category as PlaceCategory,
    lat: r.lat,
    lng: r.lng,
    cityId: r.cityId,
    area: r.area,
    address: r.address,
    verification: r.verification as PlaceVerification,
    isActive: r.isActive,
    source: r.source,
    sourceLicense: r.sourceLicense,
    osmId: r.osmId,
    wikidataId: r.wikidataId,
    verifiedAt: r.verifiedAt,
    verificationNote: r.verificationNote,
  } satisfies Omit<Prisma.PlaceCreateInput, "slug">;
}

const COMPARED = [
  "name", "nameUr", "aliases", "searchText", "category", "lat", "lng", "cityId",
  "area", "address", "verification", "isActive", "source", "sourceLicense",
  "osmId", "wikidataId", "verificationNote",
] as const;

export async function seedPlaces(prisma: PrismaClient, file: string): Promise<SeedResult> {
  const records = loadSeedFile(file);
  const existing = await prisma.place.findMany({
    where: { slug: { in: records.map((r) => r.slug) } },
  });
  const bySlug = new Map(existing.map((p) => [p.slug, p]));

  let created = 0;
  let updated = 0;
  let unchanged = 0;

  await prisma.$transaction(async (tx) => {
    for (const r of records) {
      const data = toData(r);
      const prev = bySlug.get(r.slug);
      if (!prev) {
        await tx.place.create({ data: { slug: r.slug, ...data } });
        created += 1;
        continue;
      }
      const same =
        COMPARED.every(
          (k) => JSON.stringify(prev[k]) === JSON.stringify(data[k]),
        ) && (prev.verifiedAt?.getTime() ?? null) === (data.verifiedAt?.getTime() ?? null);
      if (same) {
        unchanged += 1;
        continue;
      }
      await tx.place.update({ where: { slug: r.slug }, data });
      updated += 1;
    }
  });

  const csvSlugs = new Set(records.map((r) => r.slug));
  const all = await prisma.place.findMany({
    where: { cityId: { in: [...new Set(records.map((r) => r.cityId))] } },
    select: { slug: true },
  });
  const notInCsv = all.map((p) => p.slug).filter((s) => !csvSlugs.has(s));

  return { file, created, updated, unchanged, notInCsv };
}

async function main() {
  const file = process.argv[2] ?? join(__dirname, "data", "karachi-places.csv");
  const prisma = new PrismaClient();
  try {
    const result = await seedPlaces(prisma, file);
    // eslint-disable-next-line no-console
    console.log(
      `[places] ${result.file}\n  created: ${result.created}, updated: ${result.updated}, unchanged: ${result.unchanged}` +
        (result.notInCsv.length
          ? `\n  in DB but not in CSV (left untouched): ${result.notInCsv.join(", ")}`
          : ""),
    );
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    // eslint-disable-next-line no-console
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
