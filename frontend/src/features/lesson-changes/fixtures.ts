import { localDay, shift } from "./rules.ts";
import type { Lesson, Participant } from "./types.ts";

export function fixtures(today = localDay()): Lesson[] {
  const day = (offset: number) => shift(today, offset);
  const students = { mia: "Mia Tran", leo: "Leo Do", sam: "Sam Vo", ari: "Ari Nguyen" };
  type Student = keyof typeof students;
  function lesson(
    id: string,
    title: string,
    offset: number,
    start: string,
    end: string,
    ids: Student[],
    status: Lesson["status"] = "Scheduled",
  ): Lesson {
    const participants = ids.map((student, i): Participant => ({
      id: id + "-" + i,
      student,
      name: students[student],
      linked: student !== "sam",
      attendance: status === "Completed" ? "PRESENT" : "PENDING",
    }));
    return { id, title, date: day(offset), start, end, status, participants, history: [] };
  }
  const group: Student[] = ["mia", "leo", "sam", "ari"];
  const series = [-5, 2, 9, 16, 23].map((offset, i) => {
    const item = lesson(
      "algebra-" + i,
      "Algebra · Group",
      offset,
      "09:00",
      "10:00",
      group,
      i ? "Scheduled" : "Completed",
    );
    item.series = "weekly";
    item.occurrence = item.date + "T09:00";
    if (!i) {
      item.participants[0].attendance = "ABSENT";
      item.participants[1].attendance = "ABSENT";
      item.participants[2].attendance = "NO_SHOW";
      item.participants.pop(); // Ari enrolls after this occurrence.
    } else item.participants[3].enrolled = day(2);
    if (i === 3) {
      item.exception = true;
      item.history.push({ kind: "Reschedule", text: "Moved from " + item.date + " · 09:00–10:00" });
      item.date = day(17);
    }
    return item;
  });
  return [
    ...series,
    lesson("piano", "Piano · Private", 1, "14:00", "15:00", ["mia"]),
    lesson("english", "English · Private", 9, "10:00", "11:00", ["leo"]),
    lesson("art", "Art · Private", -2, "13:00", "14:00", ["ari"], "Completed"),
    lesson("science", "Science · Group", 3, "11:00", "12:00", group, "Canceled"),
  ];
}
