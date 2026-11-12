/**
 * Seed Karachi boarding points into Postgres.
 * Run: node prisma/seed-karachi-boarding-points.js
 */
const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const dataPath = path.join(__dirname, "data", "karachi-boarding-points.json");
  if (!fs.existsSync(dataPath)) {
    console.error("Missing data file. Run: node prisma/generate-karachi-boarding-points.js");
    process.exit(1);
  }
  const points = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  console.log(`Seeding ${points.length} boarding points…`);

  const batchSize = 100;
  let upserted = 0;
  for (let i = 0; i < points.length; i += batchSize) {
    const batch = points.slice(i, i + batchSize);
    await prisma.$transaction(
      batch.map((p) =>
        prisma.boardingPoint.upsert({
          where: { id: p.id },
          create: {
            id: p.id,
            cityId: p.cityId,
            name: p.name,
            lat: p.lat,
            lng: p.lng,
            district: p.district ?? null,
            precise: Boolean(p.precise),
            active: true,
          },
          update: {
            name: p.name,
            lat: p.lat,
            lng: p.lng,
            district: p.district ?? null,
            precise: Boolean(p.precise),
            active: true,
          },
        }),
      ),
    );
    upserted += batch.length;
    console.log(`  ${upserted}/${points.length}`);
  }

  const total = await prisma.boardingPoint.count({ where: { cityId: "karachi" } });
  console.log(`Done. Karachi boarding points in DB: ${total}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => void prisma.$disconnect());
