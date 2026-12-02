/**
 * Upserts the Junior Social Media Content Creator vacancy.
 * No salary / compensation fields — salary is intentionally not stored or shown.
 *
 * Usage:
 *   node prisma/seed-careers-job.js
 */
const { PrismaClient, JobType, WorkMode, JobStatus } = require("@prisma/client");

const prisma = new PrismaClient();

const SLUG = "junior-social-media-content-creator";

const SUMMARY =
  "We're looking for a creative and motivated Junior Social Media Content Creator who can help us build a strong online presence through engaging content, creative visuals, and short-form videos. Someone who understands social media trends, has a creative mindset, and is willing to learn and grow with our team.";

const RESPONSIBILITIES = [
  "Create engaging social media posts, graphics, and carousels.",
  "Design and edit short-form videos, Instagram Reels, and promotional content.",
  "Create content for LinkedIn, Instagram, and Facebook.",
  "Write engaging captions and basic marketing copy.",
  "Research social media trends and content ideas.",
  "Assist in planning and maintaining a content calendar.",
  "Support organic social media growth and engagement.",
  "Maintain consistency in branding and content quality.",
];

const REQUIREMENTS = [
  "Basic experience with Canva and CapCut.",
  "Understanding of Instagram, Facebook, and LinkedIn.",
  "Creative thinking and good visual sense.",
  "Basic writing and communication skills.",
  "Interest in organic social media marketing.",
  "Ability to work independently and meet deadlines.",
  "Familiarity with AI content creation tools is a plus.",
  "Fresh candidates with a strong portfolio or creative samples are encouraged to apply.",
];

const BENEFITS = [
  "Flexible remote working.",
  "Opportunity to learn and grow with an AI-focused technology company.",
  "Practical experience working on real projects and marketing campaigns.",
];

async function main() {
  const job = await prisma.jobPosting.upsert({
    where: { slug: SLUG },
    create: {
      slug: SLUG,
      title: "Junior Social Media Content Creator",
      company: "CommuCircle",
      department: "Marketing & Social Media",
      jobType: JobType.full_time,
      workMode: WorkMode.remote,
      location: "Pakistan",
      experienceLevel: "Freshers / 0–1 Year",
      // Keep closed unless hiring is intentionally re-opened.
      status: JobStatus.closed,
      summary: SUMMARY,
      responsibilities: RESPONSIBILITIES,
      requirements: REQUIREMENTS,
      benefits: BENEFITS,
    },
    update: {
      title: "Junior Social Media Content Creator",
      company: "CommuCircle",
      department: "Marketing & Social Media",
      jobType: JobType.full_time,
      workMode: WorkMode.remote,
      location: "Pakistan",
      experienceLevel: "Freshers / 0–1 Year",
      status: JobStatus.closed,
      summary: SUMMARY,
      responsibilities: RESPONSIBILITIES,
      requirements: REQUIREMENTS,
      benefits: BENEFITS,
    },
  });

  console.log(`Careers job ready: ${job.slug} (${job.id})`);
  console.log(`Public URL path: /careers/${job.slug}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
