import type { Change, Lesson, Participant, Slot } from "./types.ts";

// Provisional policies for a single tutor's local schedule.
export const policy = {
  following: (source: Lesson, other: Lesson) =>
    !!source.series && source.series === other.series && other.occurrence! > source.occurrence!,
  eligible: (participant: Participant) => participant.attendance === "ABSENT",
};

export function localDay(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export function shift(day: string, days: number) {
  const date = new Date(day + "T00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export function when(s: Slot) {
  return `${s.date} · ${s.start}–${s.end}`;
}
export function upcoming(s: Slot, now = new Date()) {
  return new Date(s.date + "T" + s.start) > now;
}
export function editable(l: Lesson, now = new Date()) {
  return l.status === "Scheduled" && upcoming(l, now);
}
export function eligible(source: Lesson, lessons: Lesson[]) {
  return source.status !== "Completed"
    ? []
    : source.participants.filter(
        (p) =>
          policy.eligible(p) &&
          !lessons.some(
            (l) =>
              l.status !== "Canceled" && l.participants.some((x) => x.makeUpForParticipantId === p.id),
          ),
      );
}
export function overlaps(a: Slot, b: Slot) {
  return a.date === b.date && a.start < b.end && b.start < a.end;
}
export function conflicts(proposals: Slot[], existing: Lesson[]) {
  const issues: string[] = [];
  proposals.forEach((slot, i) => {
    for (const other of existing) {
      if (other.status !== "Canceled" && overlaps(slot, other))
        issues.push(`${when(slot)} overlaps ${other.title} (${when(other)}).`);
    }
    if (proposals.slice(0, i).some((other) => overlaps(slot, other)))
      issues.push(`${when(slot)} overlaps another proposed lesson.`);
  });
  return issues;
}
export function plan(lessons: Lesson[], change: Change, now = new Date()) {
  const source = lessons.find((l) => l.id === change.id)!;
  const makeup = change.action === "Make-up";
  const moving = change.action === "Reschedule";
  const unchanged = moving && when(change) === when(source);
  const errors: Partial<Record<"date" | "start" | "end" | "absence" | "billing" | "scope", string>> = {};
  const absence = eligible(source, lessons).find((p) => p.id === change.absence);
  if (makeup) {
    if (!absence) errors.absence = "Choose an eligible absence.";
    if (!change.billing) errors.billing = "Select how this lesson will be billed.";
  } else if (!editable(source, now)) errors.scope = "This lesson can no longer be changed.";
  const following =
    !makeup && change.following ? lessons.filter((l) => policy.following(source, l)) : [];
  const excluded = following.filter((l) => l.exception || !editable(l, now));
  const targets = [source, ...following.filter((l) => !excluded.includes(l))];
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (moving || makeup) {
    if (
      !/^\d{4}-\d\d-\d\d$/.test(change.date) ||
      !Number.isFinite(Date.parse(change.date)) ||
      shift(change.date, 0) !== change.date
    )
      errors.date = "Choose a valid date.";
    if (!time.test(change.start)) errors.start = "Choose a start time.";
    if (!time.test(change.end) || change.end <= change.start)
      errors.end = "Choose an end time after the start.";
    if (!errors.date && !errors.start && !upcoming(change, now))
      errors.start = "Choose a future date and start time.";
  }
  const issues: string[] = [];
  const proposals: Slot[] = [];
  if ((moving || makeup) && !errors.date && !errors.start && !errors.end) {
    const offset = (Date.parse(change.date) - Date.parse(source.date)) / 86400000;
    for (const target of targets) {
      const slot = { date: shift(target.date, offset), start: change.start, end: change.end };
      proposals.push(slot);
      if (!upcoming(slot, now)) issues.push(`${when(slot)} is in the past.`);
      if (moving)
        for (const p of target.participants) {
          if ((p.enrolled && slot.date < p.enrolled) || (p.until && slot.date > p.until))
            issues.push(`${slot.date} falls outside ${p.name}’s enrollment. Choose another date.`);
        }
    }
    issues.push(
      ...conflicts(
        proposals,
        lessons.filter((l) => makeup || !targets.includes(l)),
      ),
    );
  }
  const participants = makeup ? (absence ? [absence] : []) : targets.flatMap((l) => l.participants);
  const people = [...new Map(participants.map((p) => [p.student, p])).values()];
  return {
    source,
    absence,
    targets,
    excluded,
    proposals,
    people,
    errors,
    issues,
    unchanged,
    valid: !unchanged && !issues.length && !Object.keys(errors).length,
  };
}
export function calendar(lessons: Lesson[], student: string) {
  return lessons
    .filter((l) => !student || l.participants.some((p) => p.student === student))
    .sort((a, b) => when(a).localeCompare(when(b)));
}
