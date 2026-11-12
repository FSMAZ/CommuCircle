/**
 * Seed Korangi–Landhi corridor boarding stops (ordered sequence).
 * Run: node prisma/seed-korangi-landhi-corridor.js
 */
const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const dataPath = path.join(
    __dirname,
    "..",
    "..",
    "..",
    "apps",
    "web",
    "src",
    "features",
    "geo",
    "data",
    "korangi-landhi-corridor.json",
  );
  const points = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  console.log(`Seeding ${points.length} Korangi–Landhi corridor stops…`);

  for (const p of points) {
    await prisma.boardingPoint.upsert({
      where: { id: p.id },
      create: {
        id: p.id,
        cityId: p.cityId,
        name: p.name,
        lat: p.lat,
        lng: p.lng,
        district: p.district ?? null,
        precise: true,
        active: true,
        corridorId: p.corridorId,
        sequence: p.sequence,
      },
      update: {
        name: p.name,
        lat: p.lat,
        lng: p.lng,
        district: p.district ?? null,
        precise: true,
        active: true,
        corridorId: p.corridorId,
        sequence: p.sequence,
      },
    });
  }

  console.log("Done.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
