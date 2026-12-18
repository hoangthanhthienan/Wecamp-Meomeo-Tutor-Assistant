export type Slot = { date: string; start: string; end: string };
export type Participant = {
  id: string;
  student: string;
  name: string;
  linked: boolean;
  attendance: "PENDING" | "PRESENT" | "ABSENT" | "NO_SHOW";
  enrolled?: string;
  until?: string;
  makeUpForParticipantId?: string;
  billabilityOverride?: boolean;
};
export type Lesson = Slot & {
  id: string;
  title: string;
  status: "Scheduled" | "Completed" | "Canceled";
  series?: string;
  occurrence?: string;
  exception?: boolean;
  participants: Participant[];
  originalLessonId?: string;
  history: { kind: Change["action"]; text: string }[];
};
export type Change = Slot & {
  id: string;
  action: "Reschedule" | "Cancel" | "Make-up";
  following: boolean;
  absence: string;
  billing: "" | "Included" | "Charged separately";
  reason: string;
};
export type Result = { lessons: Lesson[]; recipients: string[]; message: string };
export type LessonService = { apply: (change: Change) => Promise<Result> };
