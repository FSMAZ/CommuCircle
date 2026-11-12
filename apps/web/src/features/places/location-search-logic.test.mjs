// Run with: pnpm --filter web test   (Node's built-in runner, strips TS types)
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  DebouncedAction,
  loadRecent,
  MIN_QUERY_LENGTH,
  nextActiveIndex,
  pushRecent,
  SearchGeneration,
  shouldSearch,
} from "./location-search-logic.ts";

test("DebouncedAction fires once, after the quiet period", async () => {
  const gate = new DebouncedAction(40);
  let fired = 0;
  gate.schedule(() => {
    fired += 1;
  });
  gate.schedule(() => {
    fired += 1;
  });
  await new Promise((resolve) => setTimeout(resolve, 15));
  assert.equal(fired, 0);
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(fired, 1);
});

test("DebouncedAction cancel drops the pending search", async () => {
  const gate = new DebouncedAction(30);
  let fired = 0;
  gate.schedule(() => {
    fired += 1;
  });
  gate.cancel();
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(fired, 0);
});

test("SearchGeneration aborts the previous search", () => {
  const generation = new SearchGeneration();
  const first = generation.next();
  let aborted = false;
  first.addEventListener("abort", () => {
    aborted = true;
  });
  const second = generation.next();
  assert.equal(aborted, true);
  assert.equal(first.aborted, true);
  assert.equal(second.aborted, false);
});

test("shouldSearch enforces the minimum query length (debounce gate)", () => {
  assert.equal(MIN_QUERY_LENGTH, 2);
  assert.equal(shouldSearch(""), false);
  assert.equal(shouldSearch(" a "), false);
  assert.equal(shouldSearch("ab"), true);
  assert.equal(shouldSearch("  ned  "), true);
});

test("nextActiveIndex: ArrowDown moves forward and wraps", () => {
  assert.equal(nextActiveIndex(-1, 3, "ArrowDown"), 0);
  assert.equal(nextActiveIndex(0, 3, "ArrowDown"), 1);
  assert.equal(nextActiveIndex(2, 3, "ArrowDown"), 0);
});

test("nextActiveIndex: ArrowUp moves backward and wraps", () => {
  assert.equal(nextActiveIndex(-1, 3, "ArrowUp"), 2);
  assert.equal(nextActiveIndex(1, 3, "ArrowUp"), 0);
  assert.equal(nextActiveIndex(0, 3, "ArrowUp"), 2);
});

test("nextActiveIndex: Home/End jump to the ends", () => {
  assert.equal(nextActiveIndex(1, 5, "Home"), 0);
  assert.equal(nextActiveIndex(1, 5, "End"), 4);
});

test("nextActiveIndex: an empty list always yields -1", () => {
  assert.equal(nextActiveIndex(-1, 0, "ArrowDown"), -1);
  assert.equal(nextActiveIndex(2, 0, "ArrowUp"), -1);
});

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
  };
}

test("pushRecent prepends, de-duplicates by id, and caps at max", () => {
  const storage = fakeStorage();
  const byId = (a, b) => a.id === b.id;

  let list = pushRecent(storage, "recent", { id: "a", name: "A" }, byId, 2);
  assert.deepEqual(list, [{ id: "a", name: "A" }]);

  list = pushRecent(storage, "recent", { id: "b", name: "B" }, byId, 2);
  assert.deepEqual(list, [{ id: "b", name: "B" }, { id: "a", name: "A" }]);

  // Re-selecting "a" moves it to the front instead of duplicating it.
  list = pushRecent(storage, "recent", { id: "a", name: "A again" }, byId, 2);
  assert.deepEqual(list, [{ id: "a", name: "A again" }, { id: "b", name: "B" }]);

  // A third distinct item evicts the oldest (max = 2).
  list = pushRecent(storage, "recent", { id: "c", name: "C" }, byId, 2);
  assert.deepEqual(list, [{ id: "c", name: "C" }, { id: "a", name: "A again" }]);
});

test("loadRecent returns [] for missing, malformed, or non-array storage", () => {
  const storage = fakeStorage();
  assert.deepEqual(loadRecent(storage, "missing"), []);

  storage.setItem("bad", "{not json");
  assert.deepEqual(loadRecent(storage, "bad"), []);

  storage.setItem("obj", JSON.stringify({ not: "an array" }));
  assert.deepEqual(loadRecent(storage, "obj"), []);
});

test("pushRecent never throws when storage.setItem fails (private mode / quota)", () => {
  const storage = {
    getItem: () => null,
    setItem: () => {
      throw new Error("QuotaExceededError");
    },
  };
  assert.doesNotThrow(() => pushRecent(storage, "recent", { id: "a" }, (a, b) => a.id === b.id));
});
