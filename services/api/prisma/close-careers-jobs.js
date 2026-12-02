/**
 * Close all open careers listings (public careers page shows "No jobs").
 *
 *   node prisma/close-careers-jobs.js
 */
const { PrismaClient, JobStatus } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const result = await prisma.jobPosting.updateMany({
    where: { status: JobStatus.open },
    data: { status: JobStatus.closed },
  });
  console.log(`Closed ${result.count} open job posting(s).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
