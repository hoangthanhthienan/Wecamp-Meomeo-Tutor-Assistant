import { test } from "node:test";
import assert from "node:assert/strict";
import { fixtures } from "../src/features/lesson-changes/fixtures.ts";
import { calendar, conflicts, eligible, plan, shift } from "../src/features/lesson-changes/rules.ts";
import { applyChange, mockService } from "../src/features/lesson-changes/mock-service.ts";
import type { Change } from "../src/features/lesson-changes/types.ts";

const lessons = fixtures();
const [completed, first, second, exception, last] = lessons;
const move: Change = {
  id: first.id,
  action: "Reschedule",
  date: first.date,
  start: "09:15",
  end: "10:15",
  following: false,
  absence: "",
  billing: "",
  reason: "",
};
const cancel: Change = { ...move, action: "Cancel", following: true };
const makeup: Change = {
  ...move,
  action: "Make-up",
  id: completed.id,
  absence: completed.participants[0].id,
  billing: "Included",
  start: "12:00",
  end: "13:00",
};

test("single move permits self-overlap and retains other occurrences and identities", () => {
  const result = applyChange(lessons, move);
  assert.equal(result.lessons[1].occurrence, first.occurrence);
  assert.equal(result.lessons[1].start, "09:15");
  assert.equal(first.start, "09:00");
  assert.equal(result.lessons[2], second);
  assert.equal(result.lessons[1].history.length, 1);
});
test("series shifts by calendar days, preserves exception and protects earlier lessons", () => {
  const result = applyChange(lessons, {
    ...move,
    id: second.id,
    date: shift(second.date, 1),
    following: true,
  });
  assert.equal(result.lessons[1], first);
  assert.equal(result.lessons[2].date, shift(second.date, 1));
  assert.equal(result.lessons[3], exception);
  assert.equal(result.lessons[4].date, shift(last.date, 1));
  assert.equal(result.lessons[4].occurrence, last.occurrence);
  assert.equal(plan(lessons, { ...cancel, id: exception.id }).targets[0], exception);
});
test("one conflict rejects the series atomically, adjacent slots are allowed", () => {
  const series = { ...move, following: true };
  assert.match(plan(lessons, series).issues.join(), /English/);
  assert.throws(() => applyChange(lessons, series));
  assert.equal(first.start, "09:00");
  assert.equal(plan(lessons, { ...series, start: "08:30", end: "10:00" }).valid, true);
  assert.equal(conflicts([move, move], []).length, 1);
  assert.deepEqual(conflicts([move], [{ ...first, status: "Canceled" }]), []);
});
test("reject invalid or past dates, inverted ranges and roster boundary crossings", () => {
  for (const patch of [
    { date: "" },
    { date: "2030-02-30" },
    { date: completed.date },
    { start: "" },
    { end: "09:15" },
    { end: "25:00" },
    { date: shift(first.date, -1) },
  ]) {
    assert.equal(plan(lessons, { ...move, ...patch }).valid, false);
  }
});
test("cancellation preserves records, scope, participants and distinct linked recipients", () => {
  const result = applyChange(lessons, cancel);
  assert.equal(result.lessons.length, lessons.length);
  assert.deepEqual(
    result.lessons.slice(0, 5).map((l) => l.status),
    ["Completed", "Canceled", "Canceled", "Scheduled", "Canceled"],
  );
  assert.equal(result.lessons[1].participants, first.participants);
  assert.deepEqual(result.recipients, ["mia", "leo", "ari"]);
  assert.equal(calendar(result.lessons, "leo").find((l) => l.id === first.id)?.status, "Canceled");
  for (const id of [completed.id, first.id])
    assert.throws(() => applyChange(result.lessons, { ...cancel, id }));
  assert.throws(() => applyChange([{ ...first, date: completed.date }], cancel));
});
test("only completed absences qualify and only the selected student sees the included make-up", () => {
  assert.equal(eligible(completed, lessons).length, 2);
  assert.equal(eligible(first, lessons).length, 0);
  assert.throws(() => applyChange(lessons, { ...makeup, billing: "" }));
  assert.throws(() => applyChange(lessons, { ...makeup, start: "09:00" }));
  const result = applyChange(lessons, makeup);
  const added = result.lessons.at(-1)!;
  assert.equal(added.originalLessonId, completed.id);
  assert.equal(added.participants.length, 1);
  assert.equal(added.participants[0].makeUpForParticipantId, makeup.absence);
  assert.equal(added.participants[0].billabilityOverride, false);
  assert.deepEqual(result.recipients, ["mia"]);
  assert.ok(calendar(result.lessons, "mia").includes(added));
  assert.ok(!calendar(result.lessons, "leo").includes(added));
  assert.throws(() => applyChange(result.lessons, makeup));
  const canceled = applyChange(result.lessons, { ...cancel, id: added.id }).lessons;
  assert.equal(
    applyChange(canceled, { ...makeup, billing: "Charged separately" }).lessons.at(-1)?.participants[0]
      .billabilityOverride,
    true,
  );
});
test("failure leaves initial state intact and concurrent saves are rejected", async () => {
  const service = mockService(lessons);
  service.failNext();
  await assert.rejects(service.apply(move), /failed/);
  const retry = service.apply(move);
  await assert.rejects(service.apply(move), /already/);
  assert.equal((await retry).lessons[1].history.length, 1);
});
