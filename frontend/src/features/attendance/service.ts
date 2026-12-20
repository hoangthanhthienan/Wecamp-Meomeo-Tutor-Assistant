import { CLASS_NAMES, fixtures } from "./fixtures";
import { apply, consumes, type Lesson, type Draft } from "./rules";
import type { ClassItem } from "../../services/class-service";
export type ClassOption = Pick<ClassItem, "id" | "name">;
export interface AttendanceService {
  classes: ClassOption[];
  list(): Promise<Lesson[]>;
  save(lesson: Lesson, draft: Draft): Promise<Lesson[]>;
}
export function mockService(
  initial: Lesson[],
  failOnce = "",
  delay = 250,
  classes: ClassOption[] = Array.from(
    new Map(initial.map((l) => [l.classId, l.name])),
    ([id, name]) => ({ id, name }),
  ),
) {
  const history = [initial];
  const wait = () => new Promise((resolve) => setTimeout(resolve, delay));
  return {
    classes,
    async list() {
      await wait();
      return history[history.length - 1];
    },
    async save(lesson: Lesson, draft: Draft) {
      await wait();
      const current = history[history.length - 1];
      const saved = current.find((l) => l.id === lesson.id);
      if (!saved || saved.revision !== lesson.revision)
        throw Error("Attendance changed. Reopen this lesson.");
      if (saved.id === failOnce) {
        failOnce = "";
        throw Error("Could not save attendance. Your changes are still here.");
      }
      const updated = apply(saved, draft, new Date());
      // Adjust the remaining credits on other open occurrences only. Never
      // re-price saved history or consume a credit twice on a repeated save.
      const changes = new Map<string, number>();
      saved.roster.forEach((p, i) => {
        const delta = Number(consumes(saved, p)) - Number(consumes(updated, updated.roster[i]));
        if (delta) changes.set(p.enrollmentId, delta);
      });
      const next = current.map((l) => {
        if (l === saved) return updated;
        if (
          l.status === "Canceled" ||
          l.includedFor ||
          !l.roster.some((p) => changes.has(p.enrollmentId))
        )
          return l;
        return {
          ...l,
          roster: l.roster.map((p) =>
            p.prepaid === undefined ||
            (l.status === "Completed" && p.mark === "Present" && !consumes(l, p))
              ? p
              : {
                  ...p,
                  prepaid: Math.max(
                    Number(consumes(l, p)),
                    p.prepaid + (changes.get(p.enrollmentId) ?? 0),
                  ),
                },
          ),
        };
      });
      history.push(next);
      return next;
    },
  };
}
const sessions = new Map<string, AttendanceService>();
export function attendanceFor(user: string) {
  let service = sessions.get(user);
  if (!service) {
    service = mockService(
      fixtures(new Date()),
      import.meta.env.DEV ? "piano" : "",
      250,
      Object.entries(CLASS_NAMES).map(([id, name]) => ({ id, name })),
    );
    sessions.set(user, service);
  }
  return service;
}
