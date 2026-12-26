// Explicitly opt in on disposable, already provisioned local fixtures. Successful saves commit.
// No default DATABASE_URL, schema setup, fixture creation or automatic inclusion in npm test.
import assert from "node:assert/strict";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";
import { createAttendanceService } from "../../services/attendance-service.js";
import { uuid } from "../../services/attendance-rules.js";

assert.equal(process.env.ATTENDANCE_TEST_MODE, "disposable-local");
const url = new URL(process.env.ATTENDANCE_TEST_URL ?? "");
assert.equal(url.protocol, "postgresql:");
assert.equal(url.hostname, "127.0.0.1");
assert.equal(url.pathname, "/attendance_test");
assert.equal(url.search, "");
const tutor = uuid(process.env.ATTENDANCE_TEST_TUTOR);
const ids = [uuid(process.env.ATTENDANCE_TEST_FIRST), uuid(process.env.ATTENDANCE_TEST_SECOND)];
assert.notEqual(ids[0], ids[1]);
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.href }) });
const service = createAttendanceService(db);
try {
  const lessons = await Promise.all(ids.map(id => service.detail(tutor, id)));
  for (const lesson of lessons) {
    assert.equal(lesson.status, "SCHEDULED");
    assert.equal(lesson.classType, "FLEXIBLE_PRIVATE");
    assert.ok(["PER_BOOKED_SESSION", "HOURLY"].includes(lesson.tuitionPolicy));
    assert.ok(lesson.endsAt < new Date());
    assert.equal(lesson.participants.length, 1);
    const [row] = lesson.participants;
    assert.equal(row.enrollmentId, lessons[0].participants[0].enrollmentId);
    assert.equal(row.prepaidRemaining, 1);
    assert.equal(row.attendanceStatus, "PENDING");
    assert.equal(row.makeUpForParticipantId, null);
    assert.equal(row.billabilityOverride, null);
  }
  const save = (lesson: typeof lessons[number], note: string) => service.save(tutor, lesson.id, {
    revision: lesson.revision, delivered: true, participants: [
      { participantId: lesson.participants[0].participantId, attendanceStatus: "PRESENT", note },
    ],
  });
  const results = await Promise.all(lessons.map(l => save(l, "present")));
  assert.equal(results.filter(l => l.participants[0].prepaidCovered).length, 1);
  assert.equal(results.filter(l => l.participants[0].billable).length, 1);
  const fresh = await service.detail(tutor, ids[0]);
  assert.equal(fresh.participants[0].prepaidRemaining, 0);
  const race = await Promise.allSettled([save(fresh, "first"), save(fresh, "second")]);
  assert.equal(race.filter(r => r.status === "fulfilled").length, 1);
  const rejected = race.find(r => r.status === "rejected");
  assert.equal(rejected?.reason.code, "STALE_REVISION");
} finally {
  await db.$disconnect();
}
