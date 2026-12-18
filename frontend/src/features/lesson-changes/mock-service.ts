import { plan, when } from "./rules.ts";
import type { Lesson, LessonService, Change, Result } from "./types.ts";

export function applyChange(lessons: Lesson[], change: Change): Result {
  const { source, targets, absence, proposals, people, valid } = plan(lessons, change);
  if (!valid) throw new Error("Review your selection. The schedule may have changed.");
  const entry = (text: string) => ({ kind: change.action, text });
  const recipients = people.filter((p) => p.linked).map((p) => p.student);
  if (change.action === "Make-up" && absence) {
    const id = crypto.randomUUID();
    const makeup: Lesson = {
      id,
      title: source.title.split(" · ")[0] + " · Make-up",
      ...proposals[0],
      status: "Scheduled",
      originalLessonId: source.id,
      participants: [
        {
          ...absence,
          id: id + "-0",
          attendance: "PENDING",
          makeUpForParticipantId: absence.id,
          billabilityOverride: change.billing === "Charged separately",
        },
      ],
      history: [entry(`For ${absence.name}’s absence on ${when(source)} · ${change.billing}`)],
    };
    return {
      lessons: [
        ...lessons.map((l) =>
          l === source
            ? {
                ...l,
                history: [
                  ...l.history,
                  entry(`Make-up scheduled for ${absence.name} · ${when(makeup)}`),
                ],
              }
            : l,
        ),
        makeup,
      ],
      recipients,
      message: "Make-up scheduled",
    };
  }
  const cancel = change.action === "Cancel";
  const updated = lessons.map((lesson): Lesson => {
    const index = targets.indexOf(lesson);
    if (index === -1) return lesson;
    const reason = change.reason.trim();
    if (cancel)
      return {
        ...lesson,
        status: "Canceled",
        history: [...lesson.history, entry(`Canceled · ${when(lesson)}${reason ? " · " + reason : ""}`)],
      };
    return {
      ...lesson,
      ...proposals[index],
      exception: lesson.exception || (!!lesson.series && !change.following),
      history: [...lesson.history, entry(`Moved from ${when(lesson)} to ${when(proposals[index])}`)],
    };
  });
  return {
    lessons: updated,
    recipients,
    message: `${targets.length} lesson${targets.length === 1 ? "" : "s"} ${cancel ? "canceled" : "rescheduled"}`,
  };
}

// Preview-only store. Validate against the latest snapshot before one atomic write.
export function mockService(initial: Lesson[]): LessonService & { failNext: () => void } {
  let current = initial;
  let busy = false;
  let fail = false;
  return {
    failNext() {
      fail = true;
    },
    async apply(change) {
      if (busy) throw new Error("A change is already in progress.");
      busy = true;
      try {
        await new Promise((resolve) => setTimeout(resolve, 300));
        if (fail) {
          fail = false;
          throw new Error("Simulated save failed. Nothing changed. Try again.");
        }
        const result = applyChange(current, change);
        current = result.lessons;
        return result;
      } finally {
        busy = false;
      }
    },
  };
}
