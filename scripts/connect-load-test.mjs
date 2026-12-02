/**
 * Controlled LOCAL load probe — not a production flood.
 * Simulates many concurrent clients against localhost only, then exits.
 *
 *   node scripts/connect-load-test.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const API = (process.env.API_BASE || "http://127.0.0.1:3001").replace(/\/$/, "");
const WEB = (process.env.WEB_BASE || "http://127.0.0.1:3000").replace(/\/$/, "");
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(
  ROOT,
  "Docs/communication-evidence/performance/connect-load-local.json",
);
const MANIFEST = path.join(
  ROOT,
  "Docs/communication-evidence/reports/connect-test-users.local.json",
);

async function timed(fn) {
  const t0 = performance.now();
  try {
    const res = await fn();
    return { ok: res.ok, status: res.status, ms: performance.now() - t0 };
  } catch (e) {
    return { ok: false, status: 0, ms: performance.now() - t0, error: String(e.message || e) };
  }
}

function pct(sorted, p) {
  if (!sorted.length) return null;
  const i = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Math.round(sorted[i] * 100) / 100;
}

async function burst(name, n, worker) {
  const started = Date.now();
  const results = await Promise.all(Array.from({ length: n }, () => timed(worker)));
  const ms = results.map((r) => r.ms).sort((a, b) => a - b);
  const ok = results.filter((r) => r.ok).length;
  return {
    name,
    concurrency: n,
    ok,
    fail: n - ok,
    durationMs: Date.now() - started,
    p50: pct(ms, 50),
    p95: pct(ms, 95),
    p99: pct(ms, 99),
    max: ms[ms.length - 1] ? Math.round(ms[ms.length - 1] * 100) / 100 : null,
  };
}

async function main() {
  if (!API.includes("127.0.0.1") && !API.includes("localhost")) {
    console.error("Refusing load test against non-local API:", API);
    process.exit(1);
  }

  const scenarios = [];
  scenarios.push(
    await burst("health_x200", 200, () => fetch(`${API}/v1/health`)),
  );
  scenarios.push(
    await burst("web_home_x100", 100, () => fetch(`${WEB}/`)),
  );

  let authBurst = null;
  if (fs.existsSync(MANIFEST)) {
    const seed = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
    const login = await fetch(`${API}/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: seed.users[0].email,
        password: seed.password,
      }),
    });
    const loginJson = await login.json();
    const token = loginJson.accessToken;
    if (token) {
      authBurst = await burst("chat_list_x150", 150, () =>
        fetch(`${API}/v1/me/chat/conversations`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      );
      scenarios.push(authBurst);

      const conv = seed.conversationId;
      scenarios.push(
        await burst("chat_messages_x100", 100, () =>
          fetch(`${API}/v1/me/chat/conversations/${conv}/messages?take=20`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ),
      );
    }
  }

  const report = {
    target: { api: API, web: WEB },
    note: "Local controlled concurrency only. Not a 1M-user proof. Not run against production.",
    timestamp: new Date().toISOString(),
    scenarios,
    gaps: scenarios
      .filter((s) => s.fail > 0 || (s.p95 ?? 0) > 500)
      .map((s) => ({
        scenario: s.name,
        issue:
          s.fail > 0
            ? `${s.fail}/${s.concurrency} failed`
            : `p95 ${s.p95}ms > 500ms draft SLO`,
      })),
  };

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  console.log("Wrote", OUT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
