/**
 * Connect API feature matrix against local API using seeded dummy accounts.
 *   node scripts/connect-e2e-api.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const API = (process.env.API_BASE || "http://127.0.0.1:3001").replace(/\/$/, "");
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = path.join(
  ROOT,
  "Docs/communication-evidence/reports/connect-test-users.local.json",
);
const OUT = path.join(
  ROOT,
  "Docs/communication-evidence/reports/connect-e2e-api.json",
);

const results = [];
function record(id, status, detail = {}) {
  // Keep test status authoritative — never let detail.status overwrite PASS/FAIL.
  const { status: httpStatus, id: entityId, ...rest } = detail;
  results.push({
    id,
    status,
    ...(httpStatus !== undefined ? { httpStatus } : {}),
    ...(entityId !== undefined ? { entityId } : {}),
    ...rest,
    at: new Date().toISOString(),
  });
  console.log(`${status.padEnd(10)} ${id}`, detail.error || detail.note || "");
}

async function api(token, method, urlPath, body) {
  const res = await fetch(`${API}${urlPath}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text.slice(0, 200) };
  }
  return { ok: res.ok, status: res.status, json };
}

async function login(email, password) {
  const r = await api(null, "POST", "/v1/auth/login", { email, password });
  if (!r.ok || !r.json?.accessToken) {
    throw new Error(`login failed ${email}: ${r.status} ${JSON.stringify(r.json)}`);
  }
  return r.json.accessToken;
}

async function main() {
  if (!fs.existsSync(MANIFEST)) {
    console.error("Missing seed manifest. Run: node services/api/prisma/seed-connect-test-users.js");
    process.exit(1);
  }
  const seed = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  const password = seed.password;
  const conversationId = seed.conversationId;
  const captain = seed.users.find((u) => u.email.includes("captain1"));
  const circler = seed.users.find((u) => u.email.includes("circler1"));

  let captainTok;
  let circlerTok;
  try {
    captainTok = await login(captain.email, password);
    circlerTok = await login(circler.email, password);
    record("AUTH_LOGIN", "PASS");
  } catch (e) {
    record("AUTH_LOGIN", "FAIL", { error: String(e.message || e) });
    fs.writeFileSync(OUT, JSON.stringify({ results }, null, 2));
    process.exit(1);
  }

  // Unauthorized access
  {
    const r = await api(null, "GET", `/v1/me/chat/conversations/${conversationId}/messages`);
    record("AUTHZ_UNAUTH", r.status === 401 || r.status === 403 ? "PASS" : "FAIL", {
      status: r.status,
    });
  }

  // List + send + idempotent
  const clientMessageId = `e2e-${Date.now()}`;
  {
    const list = await api(circlerTok, "GET", `/v1/me/chat/conversations/${conversationId}/messages`);
    record("MSG_LIST", list.ok ? "PASS" : "FAIL", { status: list.status });

    const send1 = await api(circlerTok, "POST", `/v1/me/chat/conversations/${conversationId}/messages`, {
      body: "E2E text from circler",
      clientMessageId,
    });
    record("MSG_SEND", send1.ok ? "PASS" : "FAIL", { status: send1.status, id: send1.json?.id });

    const send2 = await api(circlerTok, "POST", `/v1/me/chat/conversations/${conversationId}/messages`, {
      body: "E2E text from circler",
      clientMessageId,
    });
    record(
      "MSG_IDEMPOTENT",
      send2.ok && send2.json?.deduped === true && send2.json?.id === send1.json?.id
        ? "PASS"
        : send2.ok && send2.json?.id === send1.json?.id
          ? "PASS"
          : "FAIL",
      { deduped: send2.json?.deduped, id1: send1.json?.id, id2: send2.json?.id },
    );

    const msgId = send1.json?.id;
    if (msgId) {
      const reply = await api(captainTok, "POST", `/v1/me/chat/conversations/${conversationId}/messages`, {
        body: "E2E reply",
        clientMessageId: `e2e-reply-${Date.now()}`,
        replyToId: msgId,
      });
      record("MSG_REPLY", reply.ok && reply.json?.replyToId === msgId ? "PASS" : "FAIL", {
        status: reply.status,
      });

      const edit = await api(circlerTok, "PATCH", `/v1/me/chat/conversations/${conversationId}/messages/${msgId}`, {
        body: "E2E text edited",
      });
      record("MSG_EDIT", edit.ok ? "PASS" : "FAIL", { status: edit.status });

      const react = await api(captainTok, "POST", `/v1/me/chat/conversations/${conversationId}/messages/${msgId}/reactions`, {
        emoji: "👍",
      });
      record("MSG_REACT", react.ok ? "PASS" : "FAIL", { status: react.status });
    } else {
      record("MSG_REPLY", "BLOCKED", { error: "no message id" });
      record("MSG_EDIT", "BLOCKED", { error: "no message id" });
      record("MSG_REACT", "BLOCKED", { error: "no message id" });
    }
  }

  // Schedule
  {
    const starts = new Date(Date.now() + 3600_000).toISOString();
    const ends = new Date(Date.now() + 7200_000).toISOString();
    const created = await api(captainTok, "POST", "/v1/me/connect/schedules", {
      title: "E2E commute window",
      startsAt: starts,
      endsAt: ends,
      kind: "commute",
      locationLabel: "Korangi → Clifton",
    });
    record("SCHED_CREATE", created.ok ? "PASS" : "FAIL", { status: created.status });
    if (created.ok && created.json?.id) {
      const shared = await api(captainTok, "POST", `/v1/me/connect/schedules/${created.json.id}/share`, {
        conversationId,
      });
      record("SCHED_SHARE", shared.ok ? "PASS" : "FAIL", { status: shared.status });
      const cal = await api(captainTok, "GET", "/v1/me/connect/schedules/calendar");
      record("SCHED_CALENDAR", cal.ok ? "PASS" : "FAIL", { status: cal.status });
    } else {
      record("SCHED_SHARE", "BLOCKED");
      record("SCHED_CALENDAR", "BLOCKED");
    }
  }

  // Poll + vote
  {
    const poll = await api(captainTok, "POST", `/v1/me/connect/conversations/${conversationId}/polls`, {
      question: "Pickup time?",
      options: ["7:00", "7:30", "8:00"],
    });
    record("POLL_CREATE", poll.ok ? "PASS" : "FAIL", { status: poll.status });
    if (poll.ok && poll.json?.id) {
      const optionId = poll.json.options?.[0]?.id;
      const vote = await api(circlerTok, "POST", `/v1/me/connect/polls/${poll.json.id}/votes`, {
        optionIds: [optionId],
      });
      record("POLL_VOTE", vote.ok && (vote.json?.options?.[0]?.votes ?? 0) >= 1 ? "PASS" : "FAIL", {
        status: vote.status,
      });
    } else {
      record("POLL_VOTE", "BLOCKED");
    }
  }

  // Task
  {
    const task = await api(captainTok, "POST", `/v1/me/connect/conversations/${conversationId}/tasks`, {
      title: "Confirm pickup point",
      assigneeAccountId: circler.accountId,
      priority: "high",
    });
    record("TASK_CREATE", task.ok ? "PASS" : "FAIL", { status: task.status });
    if (task.ok && task.json?.id) {
      const done = await api(circlerTok, "PATCH", `/v1/me/connect/tasks/${task.json.id}`, {
        status: "completed",
      });
      record("TASK_COMPLETE", done.ok && done.json?.status === "completed" ? "PASS" : "FAIL");
    } else {
      record("TASK_COMPLETE", "BLOCKED");
    }
  }

  // Location
  {
    const loc = await api(circlerTok, "POST", `/v1/me/connect/conversations/${conversationId}/location`, {
      lat: 24.86,
      lng: 67.01,
      durationSec: 300,
    });
    record("LOC_SHARE", loc.ok && loc.json?.active ? "PASS" : "FAIL", { status: loc.status });
    if (loc.ok && loc.json?.id) {
      const upd = await api(circlerTok, "PATCH", `/v1/me/connect/location/${loc.json.id}`, {
        lat: 24.861,
        lng: 67.011,
      });
      record("LOC_UPDATE", upd.ok ? "PASS" : "FAIL");
      const stop = await api(circlerTok, "POST", `/v1/me/connect/location/${loc.json.id}/stop`, {});
      record("LOC_STOP", stop.ok ? "PASS" : "FAIL");
    } else {
      record("LOC_UPDATE", "BLOCKED");
      record("LOC_STOP", "BLOCKED");
    }
  }

  // Call signaling (media expected blocked)
  {
    const call = await api(captainTok, "POST", `/v1/me/connect/calls/conversations/${conversationId}`, {
      kind: "voice",
    });
    record("CALL_START", call.ok ? "PASS" : "FAIL", { status: call.status });
    if (call.ok && call.json?.callId) {
      record(
        "CALL_MEDIA",
        call.json?.livekit?.blocked ? "BLOCKED" : "PASS",
        { reason: call.json?.livekit?.reason },
      );
      const hang = await api(captainTok, "POST", `/v1/me/connect/calls/${call.json.callId}/hangup`, {});
      record("CALL_HANGUP", hang.ok ? "PASS" : "FAIL");
    } else {
      record("CALL_MEDIA", "BLOCKED");
      record("CALL_HANGUP", "BLOCKED");
    }
  }

  // Crypto device register (public keys only)
  {
    const reg = await api(captainTok, "POST", "/v1/me/connect/crypto/devices", {
      deviceId: `e2e-device-${Date.now()}`,
      label: "E2E browser",
      identityKeyPub: "b".repeat(32),
      signedPrekeyPub: "c".repeat(32),
      signedPrekeyId: 1,
      signedPrekeySig: "d".repeat(32),
    });
    record("CRYPTO_DEVICE", reg.ok ? "PASS" : "FAIL", { status: reg.status });
  }

  const summary = {
    pass: results.filter((r) => r.status === "PASS").length,
    fail: results.filter((r) => r.status === "FAIL").length,
    blocked: results.filter((r) => r.status === "BLOCKED").length,
  };
  fs.writeFileSync(OUT, JSON.stringify({ api: API, summary, results }, null, 2));
  console.log("\nSummary", summary);
  console.log("Wrote", OUT);
  if (summary.fail > 0) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
