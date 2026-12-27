import { createHash } from "node:crypto";
import type { Prisma, PrismaClient } from "../generated/prisma/client.js";
import { toDbDate } from "./enrollment-rules.js";
import { activePriceOn, requirePrice, resolvePrice } from "./pricing-service.js";
import { localDay } from "./scheduling-plan.js";
import { ServiceError } from "./service-error.js";

type Tx = Prisma.TransactionClient;
type Scope = { tutorId: string; lessonId: string };
type Input = { text: string; revision: string; enrollmentId: string; participantId: string | null };

function invalid(): never {
  throw new ServiceError(400, "VALIDATION_ERROR", "Provide valid identifiers, revision and 1–2,000 characters of text.");
}
function missing(): never {
  throw new ServiceError(404, "NOT_FOUND", "Lesson or enrollment unavailable.");
}
function conflict(): never {
  throw new ServiceError(409, "NOTE_CONFLICT", "Reload the current note before saving.");
}
function identifier(value: unknown) {
  if (typeof value !== "string" || !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(value)) invalid();
  return value.toLowerCase();
}
function parse(body: unknown): Input {
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).sort().join(",") !== "enrollmentId,participantId,revision,text") invalid();
  const { text, enrollmentId, participantId, revision } = body as Record<string, unknown>;
  if (typeof text !== "string" || !text.trim() || text.includes("\0") || [...text.trim()].length > 2000 ||
      typeof revision !== "string" || !/^[a-f0-9]{64}$/.test(revision)) invalid();
  return { participantId: participantId === null ? null : identifier(participantId), text: text.trim(), enrollmentId: identifier(enrollmentId), revision };
}

async function context(tx: Tx, { tutorId, lessonId }: Scope) {
  const lesson = await tx.lessonSession.findFirst({
    where: { id: lessonId, tutorId, class: { tutorId } },
    select: {
      id: true, classId: true, availabilitySlotId: true, startsAt: true, endsAt: true, topic: true, rosterMode: true, status: true,
      tutor: { select: { fullName: true } },
      class: { select: {
        name: true, classType: true, tuitionPolicy: true,
        enrollments: {
          where: { student: { tutorId } }, orderBy: { id: "asc" },
          select: { id: true, startsOn: true, endsOn: true, createdAt: true,
            student: { select: { id: true, fullName: true, status: true } } },
        },
      } },
      participants: { select: {
        id: true, enrollmentId: true, attendanceStatus: true, note: true, noteUpdatedAt: true, updatedAt: true, makeUpForParticipantId: true,
        _count: { select: { billItems: true, ledgerEntries: true } },
      } },
    },
  });
  if (!lesson) missing();

  // WM-32 freezes expansion after delivery or activity on a started lesson.
  const { startsAt, endsAt, topic, participants, class: cls } = lesson;
  const day = toDbDate(localDay(startsAt));
  const existing = new Map(participants.map(p => [p.enrollmentId, p]));
  // A participant from another class or tutor cannot match this scoped query.
  // Reject inconsistent data before considering automatic roster expansion.
  const owned = new Set(cls.enrollments.map(e => e.id));
  if (existing.size !== participants.length || participants.some(p => !owned.has(p.enrollmentId))) missing();
  const expand = lesson.rosterMode === "CLASS_ROSTER" && cls.classType !== "FLEXIBLE_PRIVATE" &&
    !lesson.availabilitySlotId && !participants.some(p => p.makeUpForParticipantId) &&
    lesson.status === "SCHEDULED" && (startsAt > new Date() || !participants.some(p =>
      p.attendanceStatus !== "PENDING" || p._count.billItems || p._count.ledgerEntries));
  const seen = new Set<string>();
  const students = cls.enrollments.flatMap(e => {
    // Retention of attendance history alone cannot authorize feedback.
    if (e.startsOn > day || (e.endsOn && e.endsOn < day)) return [];
    const participant = existing.get(e.id);
    if (!participant && (!expand || e.student.status !== "ACTIVE" ||
        (cls.classType === "WORKSHOP" && e.createdAt >= startsAt))) return [];
    if (seen.has(e.student.id)) conflict();
    seen.add(e.student.id);
    return [{ studentId: e.student.id, studentName: e.student.fullName, enrollmentId: e.id, participant,
      eligibility: [lesson.classId, startsAt, e.startsOn, e.endsOn, cls.tuitionPolicy] }];
  });
  return { pricing: { classId: lesson.classId, policy: cls.tuitionPolicy, day }, lessonId, tutorName: lesson.tutor.fullName, className: cls.name, startsAt, endsAt, topic, students };
}

type Row = Awaited<ReturnType<typeof context>>["students"][number];
type Member = Omit<Row, "participant"> & {
  participant?: Omit<NonNullable<Row["participant"]>, "_count" | "makeUpForParticipantId">;
};
const participantFields = { id: true, enrollmentId: true, attendanceStatus: true, note: true, noteUpdatedAt: true, updatedAt: true } as const;

function present(lessonId: string, member: Member) {
  const { participant: p, eligibility, ...student } = member;
  // Include the persisted value even when two writes share a millisecond.
  const revision = createHash("sha256").update(JSON.stringify([
    lessonId, student.studentId, student.enrollmentId, eligibility, p?.id, p?.updatedAt, p?.noteUpdatedAt, p?.attendanceStatus, p?.note,
  ])).digest("hex");
  return { ...student, participantId: p?.id ?? null, revision, noteUpdatedAt: p?.noteUpdatedAt?.toISOString() ?? null, note: p?.note == null ? null : { text: p.note } };
}

type Pricing = Awaited<ReturnType<typeof context>>["pricing"];

async function materialize(tx: Tx, scope: Scope, member: Member, input: Input, pricing: Pricing) {
  if (input.participantId !== null) missing();
  if (input.revision !== present(scope.lessonId, member).revision) conflict();
  const { policy, classId, day } = pricing;
  const enrollmentId = member.enrollmentId;
  let unitRateSnapshot: bigint | null = null;
  // Match WM-54 needsRate. Never calculate or overwrite an existing snapshot.
  if (!["FIXED_MONTHLY", "FIXED_COURSE_FEE", "ONE_TIME_WORKSHOP_FEE"].includes(policy)) {
    const terms = await tx.pricingTerm.findMany({
      where: { classId, ...activePriceOn(day), AND: { OR: [{ enrollmentId }, { enrollmentId: null }] } },
      select: { enrollmentId: true, effectiveFrom: true, effectiveTo: true, amount: true },
    });
    unitRateSnapshot = requirePrice(resolvePrice(terms, day, enrollmentId));
  }
  const created = await tx.lessonParticipant.create({
    data: { lessonSessionId: scope.lessonId, enrollmentId, attendanceStatus: "PENDING", note: input.text, noteUpdatedAt: new Date(), unitRateSnapshot },
    select: participantFields,
  });
  return present(scope.lessonId, { ...member, participant: created });
}

async function update(tx: Tx, scope: Scope, member: Member, input: Input, pricing: Pricing) {
  if (member.enrollmentId !== input.enrollmentId) missing();
  const p = member.participant;
  if (!p) return materialize(tx, scope, member, input, pricing);
  if (input.participantId !== null && input.participantId !== p.id) missing();
  if (input.text === p.note?.trim()) return present(scope.lessonId, member);
  // Another operation materialized the row. Never apply a provisional draft blindly.
  if (input.participantId === null) conflict();
  if (present(scope.lessonId, member).revision !== input.revision) conflict();

  // Serializable isolation protects the eligibility read. Also compare the old note
  // in the write predicate. Database timestamptz may have finer precision than JS.
  const [saved] = await tx.lessonParticipant.updateManyAndReturn({
    where: {
      id: p.id, lessonSessionId: scope.lessonId, enrollmentId: member.enrollmentId, note: p.note,
      lessonSession: { tutorId: scope.tutorId, class: { tutorId: scope.tutorId } },
      enrollment: { studentId: member.studentId, student: { tutorId: scope.tutorId } },
    },
    data: { note: input.text, noteUpdatedAt: new Date() },
    select: participantFields,
  });
  if (!saved || saved.id !== p.id || saved.enrollmentId !== member.enrollmentId || saved.note !== input.text) conflict();
  return present(scope.lessonId, { ...member, participant: { ...p, ...saved } });
}

export function createLessonNoteService(db: PrismaClient) {
  type Result = Omit<Awaited<ReturnType<typeof context>>, "students" | "pricing"> & {
    students: ReturnType<typeof present>[];
  };
  async function run(scope: Scope, studentId?: string, input?: Input): Promise<Result> {
    try {
      return await db.$transaction(async tx => {
        const { students, pricing, ...lesson } = await context(tx, scope);
        const selected = students.filter(s => !studentId || s.studentId === studentId);
        if (studentId && selected.length !== 1) missing();
        return { ...lesson, students: input
          ? [await update(tx, scope, selected[0], input, pricing)]
          : selected.map(member => present(scope.lessonId, member)) };
      }, { isolationLevel: "Serializable" });
    } catch (error) {
      if (error instanceof ServiceError) throw error;
      if (error && typeof error === "object" && "code" in error &&
          (error.code === "P2034" || error.code === "P2002")) {
        // Re-read after rollback with the full ownership and eligibility predicates.
        // Only acknowledge an identical result. Never replay a write over a winner.
        if (input && studentId) {
          const latest = await run(scope, studentId);
          const row = latest.students[0];
          if (row.enrollmentId === input.enrollmentId && row.note?.text === input.text &&
              (input.participantId === null || input.participantId === row.participantId)) return latest;
        }
        conflict();
      }
      throw new ServiceError(503, "NOTE_UNAVAILABLE", "Unable to access feedback.");
    }
  }

  async function studentFeedback(userId: string, lesson: string) {
    const lessonSessionId = identifier(lesson);
    const rows = await db.lessonParticipant.findMany({
      where: { lessonSessionId, enrollment: { student: { access: { some: { userId, accessType: "SELF" } } } } },
      take: 2,
      select: {
        note: true, noteUpdatedAt: true,
        enrollment: { select: { startsOn: true, endsOn: true, classId: true, student: { select: { tutorId: true } } } },
        lessonSession: { select: { classId: true, tutorId: true, startsAt: true, endsAt: true, topic: true,
          class: { select: { name: true, tutorId: true } }, tutor: { select: { fullName: true } } } },
      },
    });
    if (rows.length !== 1) missing();
    const { lessonSession: session, enrollment, note, noteUpdatedAt } = rows[0];
    const day = toDbDate(localDay(session.startsAt));
    if (session.classId !== enrollment.classId || session.tutorId !== enrollment.student.tutorId ||
        session.class.tutorId !== session.tutorId || enrollment.startsOn > day ||
        (enrollment.endsOn && enrollment.endsOn < day)) missing();
    return { id: lessonSessionId, className: session.class.name, tutorName: session.tutor.fullName,
      topic: session.topic, startsAt: session.startsAt, endsAt: session.endsAt, tutorNote: note, noteUpdatedAt: noteUpdatedAt?.toISOString() ?? null };
  }

  return {
    studentFeedback,
    read: (tutorId: string, lesson: string, student?: string) =>
      run({ tutorId, lessonId: identifier(lesson) }, student === undefined ? undefined : identifier(student)),
    save: (tutorId: string, lesson: string, student: string, body: unknown) =>
      run({ tutorId, lessonId: identifier(lesson) }, identifier(student), parse(body)),
  };
}
