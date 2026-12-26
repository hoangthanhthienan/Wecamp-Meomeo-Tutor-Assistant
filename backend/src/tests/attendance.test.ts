import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { PrismaClient, AttendanceStatus } from "../generated/prisma/client.js";
import { billable, filters, submission, supportsPrepaid } from "../services/attendance-rules.js";
import { createAttendanceService } from "../services/attendance-service.js";

const tutorId = randomUUID(), classId = randomUUID(), id = randomUUID();
const day = new Date("2026-01-02"), now = new Date("2026-01-03");
function member(startsOn = day, endsOn: Date | null = null) {
  return { id: randomUUID(), classId, startsOn, endsOn,
    student: { id: randomUUID(), status: "ACTIVE", fullName: "Student", tutorId } };
}
function participant(enrollment = member()) {
  return { id: randomUUID(), enrollment, enrollmentId: enrollment.id, lessonSessionId: id,
    unitRateSnapshot: 9007199254740993n as bigint | null, billabilityOverride: null as boolean | null,
    makeUpForParticipantId: null as string | null, attendanceStatus: "PENDING", note: null as string | null,
    makeUps: [] as { id: string; lessonSessionId: string; lessonSession: { tutorId: string } }[],
    billItems: [] as { id: string }[], ledgerEntries: [] as { id: string; enrollmentId: string }[] };
}
type Entry = { reason: string; enrollmentId: string; lessonParticipantId: string;
  deltaSessions: number; reversalOfId: string | null; createdByUserId: string };

function fixture() {
  const p = participant();
  const lesson = { id, tutorId, classId, startsAt: new Date("2026-01-01T17:00Z"), endsAt: new Date("2026-01-01T18:00Z"),
    updatedAt: day, rosterMode: "SELECTED_PARTICIPANTS", status: "SCHEDULED", participants: [p],
    class: { tutorId, name: "Piano", classType: "FLEXIBLE_PRIVATE", tuitionPolicy: "HOURLY", status: "PUBLISHED",
      enrollments: [p.enrollment], pricingTerms: [{ amount: 500n, effectiveFrom: day, effectiveTo: null as Date | null,
        enrollmentId: null as string | null }] } };
  const entries: Entry[] = [];
  const state = { balance: 1, attempts: 0, fail: false, conflicts: 0, writes: 0, queries: [] as unknown[] };
  const tx = {
    lessonSession: {
      findMany(args: { where: { tutorId: string; id?: string; class: { tutorId: string }; classId?: string } }) {
        state.queries.push(args);
        const w = args.where;
        return w.tutorId === tutorId && w.class.tutorId === lesson.class.tutorId && (!w.id || w.id === id) &&
          (!w.classId || w.classId === classId) ? [lesson] : [];
      },
      update({ data }: { data: object }) { state.writes++; Object.assign(lesson, data); },
    },
    lessonParticipant: {
      update({ where, data }: { where: { id: string }; data: object }) {
        Object.assign(lesson.participants.find(row => row.id === where.id)!, data);
      },
      create({ data }: { data: { enrollmentId: string } }) {
        const row = Object.assign(participant(lesson.class.enrollments.find(e => e.id === data.enrollmentId)), data);
        lesson.participants.push(row);
        return row;
      },
    },
    prepaidSessionLedger: {
      groupBy: () => [{ enrollmentId: p.enrollmentId, _sum: { deltaSessions: state.balance } }],
      create({ data }: { data: Entry }) {
        if (state.fail) throw Error("ledger failure");
        entries.push(data);
        state.balance += data.deltaSessions;
        p.ledgerEntries = data.deltaSessions === 1 ? [] : [{ id: randomUUID(), enrollmentId: p.enrollmentId }];
      },
    },
  };
  const db = {
    async $transaction(run: (client: typeof tx) => Promise<unknown>, options: { isolationLevel: string }) {
      if (options.isolationLevel === "Serializable") {
        state.attempts++;
        if (state.conflicts-- > 0) {
          state.balance = 0; // another lesson won the final credit before retry
          throw { code: "P2034" };
        }
      }
      return run(tx);
    },
  };
  const service = createAttendanceService(db as unknown as PrismaClient, () => now);
  const detail = () => service.detail(tutorId, id);
  const save = async (attendanceStatus: AttendanceStatus, delivered = true, note?: string | null) =>
    service.save(tutorId, id, { revision: (await detail()).revision, delivered,
      participants: [{ participantId: p.id, attendanceStatus, note }] });
  return { service, detail, save, lesson, p, entries, state };
}

test("list scopes tutor, date, class, status and stable sort; returns pending and cancelled", async () => {
  const { service, lesson, p, state } = fixture();
  const query = { from: "2026-01-02", to: "2026-01-03", classId, status: "CANCELLED", studentId: p.enrollment.student.id };
  lesson.status = "CANCELLED";
  const { items } = await service.list(tutorId, query);
  assert.equal(items[0].participants[0].attendanceStatus, "PENDING");
  assert.deepEqual(items[0].progress, { marked: 0, total: 1 });
  assert.partialDeepStrictEqual(state.queries[0], { where: { classId, tutorId, status: "CANCELLED",
    startsAt: { gte: lesson.startsAt, lt: new Date("2026-01-02T17:00Z") } }, orderBy: [{ startsAt: "asc" }, { id: "asc" }] });
  for (const change of [{ classId: randomUUID() }, { studentId: randomUUID() }])
    assert.deepEqual(await service.list(tutorId, { ...query, ...change }), { items: [] });
  for (const from of ["bad", "2026-02-30", "2026-01-03", "2020-01-01"]) assert.throws(() => filters({ ...query, from }));
});

test("tenant boundaries and full roster membership", async () => {
  const { service, p, detail, state } = fixture();
  await assert.rejects(service.detail(randomUUID(), id), { status: 404 });
  await assert.rejects(service.detail(tutorId, randomUUID()), { status: 404 });
  const revision = (await detail()).revision;
  for (const participants of [[], [{ participantId: randomUUID(), attendanceStatus: "PRESENT" }],
    [{ enrollmentId: p.enrollmentId, attendanceStatus: "ABSENT" }]])
    await assert.rejects(service.save(tutorId, id, { revision, delivered: true, participants }), { status: 400 });
  p.enrollment.student.tutorId = randomUUID();
  await assert.rejects(detail(), { status: 404 });
  assert.equal(state.writes, 0);
});

test("strict payload rejects mass assignment, duplicate IDs, invalid marks and notes", () => {
  const mark = { participantId: id, attendanceStatus: "ABSENT" };
  const input = { revision: "a".repeat(64), delivered: true, participants: [mark] };
  for (const invalid of [null, [], { ...input, tutorId }, { ...input, delivered: 1 }, { ...input, revision: 1 },
    { ...input, participants: [mark, mark] }]) assert.throws(() => submission(invalid));
  for (const bad of [{ participantId: "x" }, { note: 4 }, { note: "a".repeat(2001) }, { attendanceStatus: "present" },
    { unitRateSnapshot: 1 }, { billabilityOverride: true }, { makeUpForParticipantId: id }, { ledgerEntries: [] }])
    assert.throws(() => submission({ ...input, participants: [{ ...mark, ...bad }] }));
});

test("class roster uses inclusive local dates, creates late members once, freezes effective rates and completed roster", async () => {
  const { lesson, p, detail, service } = fixture();
  lesson.rosterMode = "CLASS_ROSTER";
  lesson.class.classType = "FIXED_GROUP";
  lesson.class.tuitionPolicy = "PER_SCHEDULED_SESSION";
  const before = new Date("2026-01-01"), after = new Date("2026-01-03");
  const late = member(before, day), other = member();
  lesson.class.enrollments.push(member(after), member(before, before), late, other);
  lesson.class.pricingTerms.push({ amount: 100n, enrollmentId: late.id, effectiveFrom: before, effectiveTo: day },
    { amount: 800n, enrollmentId: other.id, effectiveFrom: after, effectiveTo: null });
  const first = await detail();
  assert.equal(first.progress.total, 3);
  assert.equal(lesson.participants.length, 1);
  const saved = await service.save(tutorId, id, { revision: first.revision, delivered: true, participants: [
    { participantId: p.id, attendanceStatus: "ABSENT" }, { enrollmentId: late.id, attendanceStatus: "PRESENT" },
    { enrollmentId: other.id, attendanceStatus: "PENDING" },
  ] });
  assert.deepEqual(saved.progress, { marked: 2, total: 3 });
  assert.deepEqual(saved.participants.map(x => x.unitRateSnapshot), ["9007199254740993", "100", "500"]);
  lesson.class.enrollments.push(member());
  p.enrollment.student.status = "ARCHIVED";
  assert.equal((await detail()).participants.length, 3);
  const all = saved.participants.map(({ participantId }) => ({ participantId, attendanceStatus: "PRESENT" }));
  await assert.rejects(service.save(tutorId, id, { revision: saved.revision, delivered: false, participants: all }), { code: "STALE_REVISION" });
  const corrected = await service.save(tutorId, id, { revision: (await detail()).revision, delivered: false, participants: all });
  assert.equal(corrected.progress.marked, 3);
  assert.equal(corrected.status, "COMPLETED");
});

test("selected roster, stale revision, missing price, future, cancelled and empty lessons", async () => {
  const { lesson, p, detail, save, service, state } = fixture();
  const initial = await detail();
  lesson.class.enrollments.push(member());
  assert.equal((await detail()).progress.total, 1);
  p.note = "external edit";
  await assert.rejects(service.save(tutorId, id, { revision: initial.revision, participants: [], delivered: true }), { code: "STALE_REVISION" });
  p.unitRateSnapshot = null;
  lesson.class.pricingTerms = [];
  await assert.rejects(save("PRESENT"), { code: "NO_PRICING" });
  lesson.startsAt = new Date(+now + 1);
  await assert.rejects(save("ABSENT"), { status: 409 });
  lesson.startsAt = day;
  lesson.status = "CANCELLED";
  await assert.rejects(save("ABSENT"), { status: 409 });
  lesson.status = "SCHEDULED";
  lesson.participants = [];
  await assert.rejects(save("ABSENT"), { code: "EMPTY_ROSTER" });
  assert.equal(state.writes, 0);
});

for (const correction of ["ABSENT", "NO_SHOW", "PENDING"] as const) {
  test("delivery, idempotency and reversible prepaid history: " + correction, async () => {
    const { save, entries, p, state } = fixture();
    assert.equal((await save("PRESENT", false, "note")).status, "SCHEDULED");
    assert.equal(entries.length, 0);
    const saved = await save("PRESENT");
    assert.equal(saved.participants[0].billable, false);
    assert.equal(saved.participants[0].note, "note");
    assert.equal((await save("PRESENT")).revision, saved.revision);
    assert.equal(entries[0].createdByUserId, tutorId);
    assert.equal(entries[0].lessonParticipantId, p.id);
    const original = p.ledgerEntries[0].id;
    assert.equal((await save(correction, false)).delivered, true);
    await save(correction);
    assert.equal(entries[1].reversalOfId, original);
    await save("PRESENT");
    assert.deepEqual(entries.map(e => e.deltaSessions), [-1, 1, -1]);
    assert.equal(state.balance, 0);
  });
}

test("unpaid history remains unpaid after later credit, note edit and repeated save", async () => {
  const { state, save, entries } = fixture();
  state.balance = 0;
  assert.equal((await save("PRESENT")).participants[0].billable, true);
  state.balance = 1;
  await save("PRESENT", true, "updated");
  await save("PRESENT", false, null);
  assert.equal(entries.length, 0);
});

test("active make-up and billed history prevent mark corrections; cancelled link releases absence", async () => {
  const { p, save } = fixture();
  assert.equal((await save("ABSENT")).participants[0].makeUpEligible, true);
  p.makeUps.push({ id: randomUUID(), lessonSessionId: randomUUID(), lessonSession: { tutorId } });
  await assert.rejects(save("PRESENT"), { code: "MAKEUP_CONFLICT" });
  p.makeUps = []; // cancelled links are excluded by the Prisma relation filter
  await save("PRESENT");
  p.billItems.push({ id: randomUUID() });
  await assert.rejects(save("ABSENT"), { code: "FINANCIAL_CONFLICT" });
});

test("included vs additional make-up keeps snapshot and explicit override", async () => {
  for (const additional of [false, true]) {
    const { p, save, entries } = fixture();
    p.makeUpForParticipantId = randomUUID();
    p.billabilityOverride = additional;
    p.unitRateSnapshot = additional ? 40n : 0n;
    const saved = await save("PRESENT");
    assert.equal(entries.length, Number(additional));
    assert.equal(saved.participants[0].unitRateSnapshot, additional ? "40" : "0");
    assert.equal(saved.participants[0].billable, false);
  }
});

test("serialization retry re-reads the last credit, retries are bounded, ledger errors propagate", async () => {
  const { state, save, entries } = fixture();
  state.conflicts = 1;
  assert.equal((await save("PRESENT")).participants[0].billable, true);
  assert.equal(state.attempts, 2);
  assert.equal(entries.length, 0);
  state.conflicts = 4;
  await assert.rejects(save("ABSENT"), { code: "STALE_REVISION" });
  assert.equal(state.attempts, 5);
  const failing = fixture();
  failing.state.fail = true;
  await assert.rejects(failing.save("PRESENT"), /ledger failure/);
});

test("all policies, marks, overrides, prepaid combinations", () => {
  for (const policy of ["FIXED_MONTHLY", "FIXED_COURSE_FEE", "ONE_TIME_WORKSHOP_FEE", "PER_SESSION",
    "PER_ATTENDED_SESSION", "HOURLY", "PER_BOOKED_SESSION", "PER_SCHEDULED_SESSION"] as const) {
    const fixed = ["FIXED_MONTHLY", "FIXED_COURSE_FEE", "ONE_TIME_WORKSHOP_FEE"].includes(policy);
    for (const mark of ["PRESENT", "ABSENT", "NO_SHOW", "PENDING"] as const) {
      const expected = !fixed && mark !== "PENDING" &&
        (policy === "PER_SESSION" ? mark !== "ABSENT" : policy !== "PER_ATTENDED_SESSION" || mark === "PRESENT");
      assert.equal(billable(policy, mark, true, null, false), expected);
      assert.equal(billable(policy, mark, false, null, false), false);
      assert.equal(billable(policy, mark, true, false, false), false);
    }
    assert.equal(supportsPrepaid("FIXED_PRIVATE", policy), ["PER_SESSION", "HOURLY", "PER_SCHEDULED_SESSION"].includes(policy));
    assert.equal(supportsPrepaid("FLEXIBLE_PRIVATE", policy), ["PER_SESSION", "HOURLY", "PER_BOOKED_SESSION"].includes(policy));
  }
});

test("new eligible enrollment invalidates a draft, even before participant creation", async () => {
  const { lesson, p, detail, service, state } = fixture();
  lesson.class.classType = "FIXED_GROUP";
  lesson.rosterMode = "CLASS_ROSTER";
  const { revision } = await detail();
  lesson.class.enrollments.push(member());
  await assert.rejects(service.save(tutorId, id, { revision, delivered: false,
    participants: [{ participantId: p.id, attendanceStatus: "PRESENT" }] }), { code: "STALE_REVISION" });
  assert.equal(state.writes, 0);
});

test("missing PER_SESSION snapshot cannot be silently replaced with zero", async () => {
  const { lesson, p, save, state } = fixture();
  lesson.class.tuitionPolicy = "PER_SESSION";
  p.unitRateSnapshot = null;
  await assert.rejects(save("PRESENT"), { code: "DATABASE_RULE_CONFLICT" });
  assert.equal(state.writes, 0);
});
