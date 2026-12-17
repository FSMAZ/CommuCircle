import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  defaultWeeklySchedule,
  setTravelDays,
  weekdayIds,
  withSharedTravelTime,
} from "./weekly-schedule.types";

describe("weekly schedule bulk edit", () => {
  it("writes one leave and return time onto every day", () => {
    const next = withSharedTravelTime(
      defaultWeeklySchedule().days,
      "07:15",
      "16:45",
    );
    assert.equal(next.length, 7);
    for (const day of next) {
      assert.equal(day.departureTime, "07:15");
      assert.equal(day.returnTime, "16:45");
    }
    assert.deepEqual(
      next.filter((day) => day.enabled).map((day) => day.day),
      ["Mon", "Tue", "Wed", "Thu", "Fri"],
    );
  });

  it("turns all 7 days on together with the same times", () => {
    const next = setTravelDays(
      defaultWeeklySchedule().days,
      weekdayIds().concat("Sat", "Sun"),
      {
        departureTime: "09:00",
        returnTime: "17:30",
      },
    );
    assert.equal(
      next.every((day) => day.enabled),
      true,
    );
    assert.equal(
      next.every((day) => day.departureTime === "09:00"),
      true,
    );
    assert.equal(
      next.every((day) => day.returnTime === "17:30"),
      true,
    );
  });

  it("can switch the whole week to weekdays in one action", () => {
    const all = setTravelDays(
      defaultWeeklySchedule().days,
      ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      {
        departureTime: "08:00",
        returnTime: "18:00",
      },
    );
    const weekdays = setTravelDays(all, weekdayIds(), {
      departureTime: "06:30",
      returnTime: null,
    });
    assert.deepEqual(
      weekdays.filter((day) => day.enabled).map((day) => day.day),
      ["Mon", "Tue", "Wed", "Thu", "Fri"],
    );
    assert.equal(weekdays.find((day) => day.day === "Sat")?.enabled, false);
    assert.equal(
      weekdays.find((day) => day.day === "Mon")?.departureTime,
      "06:30",
    );
    assert.equal(weekdays.find((day) => day.day === "Mon")?.returnTime, null);
  });
});
