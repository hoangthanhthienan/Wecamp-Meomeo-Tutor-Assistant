import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSchedule, overlaps, SchedulingError } from "../services/scheduling-plan.js";

const single = { date: "2027-01-04", start: "09:00", end: "10:30" };

test("UC07 single lesson uses Vietnam local time and Monday=1", () => {
  const rows = buildSchedule(single);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].startsAt.toISOString(), "2027-01-04T02:00:00.000Z");
  assert.equal(rows[0].endsAt.toISOString(), "2027-01-04T03:30:00.000Z");
  assert.equal(rows[0].weekday, 1);
});

test("AC-07.02 recurring course produces exactly twelve chronological occurrences", () => {
  const rows = buildSchedule({ ...single, weekdays: [1, 3], count: 12 });
  assert.equal(rows.length, 12);
  assert.ok(rows.every((row) => row.weekday === 1 || row.weekday === 3));
  assert.equal(rows[1].startsAt.toISOString(), "2027-01-06T02:00:00.000Z");
  assert.equal(rows[11].startsAt.toISOString(), "2027-02-10T02:00:00.000Z");
});

test("UC07 end date includes its matching final weekday", () => {
  const rows = buildSchedule({ ...single, weekdays: [1, 3], until: "2027-01-11" });
  assert.deepEqual(rows.map((row) => row.startsAt.toISOString().slice(0, 10)), ["2027-01-04", "2027-01-06", "2027-01-11"]);
});

test("recurrence starts at the next selected weekday and supports Sunday", () => {
  const rows = buildSchedule({ ...single, weekdays: [7], count: 2 });
  assert.equal(rows[0].startsAt.toISOString(), "2027-01-10T02:00:00.000Z");
  assert.equal(rows[0].weekday, 7);
  assert.equal(rows[1].startsAt.toISOString(), "2027-01-17T02:00:00.000Z");
});

for (const input of [
  { ...single, date: "2027-02-29" },
  { ...single, date: "2027-13-01" },
  { ...single, start: "24:00" },
  { ...single, start: "9:00" },
  { ...single, end: "09:00" },
  { ...single, end: "08:00" },
  { ...single, weekdays: [0], count: 2 },
  { ...single, weekdays: [8], count: 2 },
  { ...single, weekdays: [1], count: 0 },
  { ...single, weekdays: [1], count: 1.5 },
  { ...single, weekdays: [1], count: 105 },
  { ...single, weekdays: [1], until: "2027-01-03" },
  { ...single, weekdays: [1], until: "2030-01-04" },
]) {
  test(`UC07 rejects invalid schedule ${JSON.stringify(input)}`, () => {
    assert.throws(() => buildSchedule(input), SchedulingError);
  });
}

test("AC-07.05 conflicts use half-open intervals, including containment", () => {
  const a = { startsAt: new Date("2027-01-04T02:00Z"), endsAt: new Date("2027-01-04T03:00Z") };
  assert.equal(overlaps(a, { startsAt: new Date("2027-01-04T03:00Z"), endsAt: new Date("2027-01-04T04:00Z") }), false);
  assert.equal(overlaps(a, { startsAt: new Date("2027-01-04T02:30Z"), endsAt: new Date("2027-01-04T04:00Z") }), true);
  assert.equal(overlaps(a, { startsAt: new Date("2027-01-04T01:00Z"), endsAt: new Date("2027-01-04T04:00Z") }), true);
  assert.equal(overlaps(a, a), true);
});

test("UC07 recurrence rejects empty, duplicate or ambiguous options", () => {
  for (const input of [
    { ...single, weekdays: [], count: 2 },
    { ...single, weekdays: [1, 1], count: 2 },
    { ...single, weekdays: [1] },
    { ...single, weekdays: [1], count: 2, until: "2027-02-01" },
    { ...single, count: 2 },
    { ...single, weekdays: [2], until: single.date },
    { ...single, weekdays: [1, 2, 3, 4, 5, 6, 7], until: "2028-01-01" },
  ]) assert.throws(() => buildSchedule(input), SchedulingError);
});
