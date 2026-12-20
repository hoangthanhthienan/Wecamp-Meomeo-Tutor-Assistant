import type { TuitionPolicy } from "../../services/class-service";

export const statuses = ["Pending", "Present", "Absent", "No-show"] as const;
export type Mark = (typeof statuses)[number];
export type Participant = {
  id: string;
  studentId: string;
  enrollmentId: string;
  name: string;
  start: string;
  end?: string;
  confirmed?: boolean;
  mark: Mark;
  linkedMakeUp?: string;
  prepaid?: number; // Sessions available to this participant, including any already used here.
};
export type Lesson = {
  id: string;
  classId: string;
  name: string;
  date: string;
  time: string;
  kind: "Fixed Group" | "Fixed Private" | "Flexible Private" | "Fixed Course" | "Workshop";
  policy: TuitionPolicy;
  status: "Scheduled" | "Completed" | "Canceled";
  includedFor?: string;
  roster: Participant[];
  revision: number;
};
export type Draft = { marks: Record<string, Mark>; delivered: boolean };
export function draftFor(l: Lesson): Draft {
  return {
    marks: Object.fromEntries(l.roster.map((p) => [p.id, p.mark])),
    delivered: l.status === "Completed",
  };
}
export function eligible(l: Lesson, p: Participant) {
  return l.kind === "Flexible Private"
    ? p.confirmed === true
    : p.start <= l.date && (!p.end || l.date <= p.end);
}
export function upcoming(l: Lesson, now: Date) {
  return new Date(l.date + "T" + l.time) > now;
}
export function readOnly(l: Lesson, now: Date) {
  if (l.status === "Canceled") return "Canceled lessons cannot be marked.";
  if (upcoming(l, now)) return "Attendance opens when the lesson starts.";
  if (!l.roster.length) return "No eligible students for this lesson.";
}
function privateLesson(l: Lesson) {
  return l.kind === "Fixed Private" || l.kind === "Flexible Private";
}

export function supportsPrepaid(l: Lesson) {
  if (!privateLesson(l)) return false;
  return (
    l.policy === "PER_SESSION" ||
    l.policy === "HOURLY" ||
    (l.kind === "Fixed Private"
      ? l.policy === "PER_SCHEDULED_SESSION"
      : l.policy === "PER_BOOKED_SESSION")
  );
}

export function consumes(l: Lesson, p: Participant) {
  return (
    supportsPrepaid(l) &&
    (p.prepaid ?? 0) > 0 &&
    !l.includedFor &&
    l.status === "Completed" &&
    p.mark === "Present"
  );
}
// Mock per-lesson eligibility only. Fixed fees are assessed separately.
export function billable(l: Lesson, p: Participant) {
  if (l.status !== "Completed" || l.includedFor || p.mark === "Pending" || consumes(l, p)) return false;
  switch (l.policy) {
    case "FIXED_MONTHLY":
    case "FIXED_COURSE_FEE":
    case "ONE_TIME_WORKSHOP_FEE":
      return false;
    case "PER_ATTENDED_SESSION":
      return p.mark === "Present";
    case "PER_SESSION":
      return p.mark === "Present" || p.mark === "No-show";
    default:
      return true;
  }
}

export const noShowPolicy: Record<Lesson["policy"], string> = {
  PER_SESSION: "Billable if delivered",
  HOURLY: "Billable if delivered",
  PER_BOOKED_SESSION: "Billable if delivered",
  PER_SCHEDULED_SESSION: "Billable if delivered",
  PER_ATTENDED_SESSION: "No attendance charge",
  FIXED_MONTHLY: "Fee unchanged",
  FIXED_COURSE_FEE: "Fee unchanged",
  ONE_TIME_WORKSHOP_FEE: "Fee unchanged",
};
export function handoff(l: Lesson, p: Participant) {
  if (!privateLesson(l) || l.status !== "Completed" || p.mark !== "Absent" || p.linkedMakeUp) return;
  return {
    lessonId: l.id,
    classId: l.classId,
    participantId: p.id,
    studentId: p.studentId,
    enrollmentId: p.enrollmentId,
  };
}
export function apply(l: Lesson, d: Draft, now: Date): Lesson {
  const reason = readOnly(l, now);
  if (reason) throw Error(reason);
  const roster = l.roster.map((p) => {
    const mark = d.marks[p.id];
    if (!statuses.includes(mark)) throw Error("Select a status for each student.");
    if (p.linkedMakeUp && mark !== p.mark) throw Error("This absence already has a make-up.");
    return { ...p, mark };
  });
  return { ...l, roster, status: d.delivered ? "Completed" : l.status, revision: l.revision + 1 };
}
