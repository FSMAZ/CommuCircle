/**
 * Capture Connect QA screenshots via Playwright (local only).
 *   npx --yes playwright install chromium
 *   node scripts/connect-screenshots.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices } from "playwright";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = (process.env.WEB_BASE || "http://127.0.0.1:3000").replace(/\/$/, "");
const MANIFEST = path.join(
  ROOT,
  "Docs/communication-evidence/reports/connect-test-users.local.json",
);
const OUT_DIR = path.join(ROOT, "Docs/communication-evidence/screenshots");
const INDEX = path.join(ROOT, "Docs/CONNECT_SCREENSHOT_INDEX.md");

async function shot(page, rel) {
  const full = path.join(OUT_DIR, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  await page.screenshot({ path: full, fullPage: false });
  console.log("SHOT", rel);
  return rel;
}

async function signIn(page, email, password) {
  await page.goto(`${WEB}/sign-in`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);
  const emailInput =
    (await page.$('input[type="email"]')) ||
    (await page.$('input[name="email"]')) ||
    (await page.$('input[autocomplete="email"]'));
  const passInput =
    (await page.$('input[type="password"]')) ||
    (await page.$('input[name="password"]'));
  if (!emailInput || !passInput) {
    throw new Error("Sign-in inputs not found");
  }
  await emailInput.fill(email);
  await passInput.fill(password);
  const submit =
    (await page.$('button[type="submit"]')) ||
    (await page.getByRole("button", { name: /sign in|log in|continue/i }).first());
  await submit.click();
  await page.waitForTimeout(2500);
}

async function main() {
  if (!fs.existsSync(MANIFEST)) {
    throw new Error("Seed first: node services/api/prisma/seed-connect-test-users.js");
  }
  const seed = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  const email = seed.users.find((u) => u.email.includes("circler1")).email;
  const password = seed.password;
  const captured = [];

  const browser = await chromium.launch({ headless: true });
  try {
    // Desktop
    const desk = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    await desk.goto(`${WEB}/`, { waitUntil: "domcontentloaded" });
    captured.push(await shot(desk, "messaging/desktop-home.png"));
    await signIn(desk, email, password);
    captured.push(await shot(desk, "messaging/desktop-after-signin.png"));
    // Try chat / dashboard routes commonly used
    for (const route of ["/dashboard", "/dashboard?tab=chat", "/app", "/home"]) {
      await desk.goto(`${WEB}${route}`, { waitUntil: "domcontentloaded" }).catch(() => null);
      await desk.waitForTimeout(1500);
      const url = desk.url();
      if (!url.includes("sign-in")) {
        captured.push(await shot(desk, `messaging/desktop-chat-route.png`));
        // Click chat-ish controls if present
        const chatBtn = desk.getByRole("button", { name: /chat|message/i }).first();
        if (await chatBtn.count()) {
          await chatBtn.click().catch(() => null);
          await desk.waitForTimeout(1000);
          captured.push(await shot(desk, "messaging/desktop-conversation-list.png"));
        }
        const peer = desk.getByText(/Test Captain|Captain|Connect QA/i).first();
        if (await peer.count()) {
          await peer.click().catch(() => null);
          await desk.waitForTimeout(1000);
          captured.push(await shot(desk, "messaging/desktop-private-chat.png"));
        }
        break;
      }
    }
    await desk.close();

    // Mobile
    const mobile = await browser.newPage({
      ...devices["iPhone 13"],
    });
    await signIn(mobile, email, password);
    await mobile.goto(`${WEB}/dashboard`, { waitUntil: "domcontentloaded" }).catch(() => null);
    await mobile.waitForTimeout(1500);
    captured.push(await shot(mobile, "messaging/mobile-dashboard.png"));
    const chatBtn = mobile.getByRole("button", { name: /chat|message/i }).first();
    if (await chatBtn.count()) {
      await chatBtn.click().catch(() => null);
      await mobile.waitForTimeout(1000);
      captured.push(await shot(mobile, "messaging/mobile-chat.png"));
    }
    await mobile.close();
  } finally {
    await browser.close();
  }

  const md = [
    "# Connect Screenshot Index",
    "",
    `Generated: ${new Date().toISOString()}`,
    `Web: ${WEB}`,
    `Account: ${email} (dummy)`,
    "",
    "| File | Viewport |",
    "|------|----------|",
    ...captured.map((f) => `| \`${f}\` | auto |`),
    "",
    "All files under `Docs/communication-evidence/screenshots/`.",
    "",
  ].join("\n");
  fs.writeFileSync(INDEX, md);
  console.log("Index updated", INDEX);
  console.log("Captured", captured.length);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
