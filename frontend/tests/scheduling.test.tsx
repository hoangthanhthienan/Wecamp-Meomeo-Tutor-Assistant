import { formatDMY, parseISO } from "../src/lib/date";
import { DatePicker } from "../src/components/ui/date-picker";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ScheduleEditor } from "../src/features/scheduling/schedule-editor";
import { CalendarPage } from "../src/pages/tutor/calendar";
import { availableMakeupStudents, lessonStudents, affectedLessons, buildPreview, conflictsFor, initialDraft, sampleLessons } from "../src/features/scheduling/schedule-model";

afterEach(cleanup);
const lessons = sampleLessons(new Date(2026, 11, 14));

it("generates an exact recurrence count across months and an inclusive date range", () => {
  const draft = { ...initialDraft("2026-12-14"), repeat: true, weekdays: [0, 2], count: 12 };
  const result = buildPreview(draft, "create", []);
  expect(result.error).toBe("");
  expect(result.lessons).toHaveLength(12);
  expect(result.lessons[11].date).toBe("2027-01-20");
  const byDate = buildPreview({ ...draft, ending: "date", until: "2026-12-21" }, "create", []);
  expect(byDate.lessons.map((lesson) => lesson.date)).toEqual(["2026-12-14", "2026-12-16", "2026-12-21"]);
});

it("rejects invalid recurrence and time ranges", () => {
  expect(buildPreview({ ...initialDraft("2026-12-14"), repeat: true, weekdays: [] }, "create", []).error).toMatch(/weekday/);
  expect(buildPreview({ ...initialDraft("2026-12-14"), end: "15:00" }, "create", []).error).toMatch(/End time/);
  expect(buildPreview({ ...initialDraft("2026-12-14"), repeat: true, count: 0 }, "create", []).error).toMatch(/104/);
});

it("detects overlaps across classes, allows adjacent times and ignores cancelled lessons", () => {
  const draft = { ...initialDraft("2026-12-16"), classId: "english" };
  const proposed = buildPreview(draft, "create", lessons).lessons;
  expect(conflictsFor(proposed, lessons)).toHaveLength(1);
  const adjacent = buildPreview({ ...draft, start: "17:30", end: "18:00" }, "create", lessons).lessons;
  expect(conflictsFor(adjacent, lessons)).toHaveLength(0);
  expect(conflictsFor(proposed, lessons.map((lesson) => ({ ...lesson, status: "cancelled" })))).toHaveLength(0);
});

it("reschedules one occurrence or following occurrences without self-conflicts or changing history", () => {
  const original = lessons[1];
  const draft = initialDraft(original.date, original);
  expect(conflictsFor(buildPreview(draft, "reschedule", lessons, original).lessons, lessons)).toHaveLength(0);
  expect(buildPreview(draft, "reschedule", lessons, original).lessons).toHaveLength(1);
  const shifted = buildPreview({ ...draft, date: "2026-12-17", scope: "future" }, "reschedule", lessons, original);
  expect(shifted.lessons).toHaveLength(5);
  expect(shifted.lessons[0].date).toBe("2026-12-17");
  expect(shifted.lessons[0].history[0]).toContain("2026-12-16");
  expect(lessons[1].date).toBe("2026-12-16");
  expect(affectedLessons(lessons, original, "future").some((lesson) => lesson.id === lessons[0].id)).toBe(false);
});

it("links a make-up to a single recorded absence and requires confirmation of a valid extra fee", () => {
  const original = lessons[0];
  const draft = { ...initialDraft(original.date, original), date: "2026-12-15", fee: "additional" as const, amount: "0" };
  expect(buildPreview(draft, "makeup", lessons, original).error).toMatch(/fee/);
  const makeup = buildPreview({ ...draft, amount: "150000" }, "makeup", lessons, original).lessons[0];
  expect(makeup.student).toBe("An Nguyen");
  expect(makeup.originalId).toBe(original.id);
  expect(makeup.amount).toBe(150000);
  expect(buildPreview({ ...draft, students: ["Chi Le"] }, "makeup", lessons, original).error).toMatch(/absence/);
  expect(buildPreview({ ...draft, amount: "150000" }, "makeup", [...lessons, makeup], original).error).toMatch(/already/);
});

it("blocks confirmation of overlapping lessons and discards an unconfirmed draft", async () => {
  const onSave = vi.fn();
  const onClose = vi.fn();
  const user = userEvent.setup();
  render(<ScheduleEditor mode="create" date="2026-12-16" lessons={lessons} onSave={onSave} onClose={onClose} />);
  await user.click(screen.getByRole("button", { name: "Preview & check conflicts" }));
  expect(screen.getByText("Schedule conflicts found")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Confirm 1 lesson(s)" })).toHaveProperty("disabled", true);
  expect(onSave).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Back to edit" }));
  await user.click(screen.getByRole("button", { name: "Discard" }));
  expect(onClose).toHaveBeenCalledOnce();
});

it("previews and confirms a lesson using the existing form components", async () => {
  const onSave = vi.fn();
  const user = userEvent.setup();
  render(<ScheduleEditor mode="create" date="2026-12-20" lessons={lessons} onSave={onSave} onClose={vi.fn()} />);
  await user.click(screen.getByRole("button", { name: "Preview & check conflicts" }));
  expect(screen.getByText("No schedule conflicts")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Confirm 1 lesson(s)" }));
  expect(onSave).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ date: "2026-12-20" })]), "create");
});

it("cancels a lesson only after confirmation and keeps it in the agenda", async () => {
  const user = userEvent.setup();
  const target = sampleLessons().find((lesson) => lesson.classId === "english")!;
  render(<CalendarPage />);
  await user.click(screen.getByRole("button", { name: `Manage English 7 on ${target.date}` }));
  await user.click(screen.getByRole("button", { name: "Cancel lesson" }));
  await user.click(screen.getByRole("button", { name: "Keep lessons" }));
  expect(within(screen.getByRole("dialog")).getByText("Scheduled")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Cancel lesson" }));
  await user.click(screen.getByRole("button", { name: "Confirm cancellation" }));
  const manage = screen.getByRole("button", { name: `Manage English 7 on ${target.date}` });
  expect(within(manage.closest("tr")!).getByText("Cancelled")).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("requires a valid additional fee and previews the selected student's make-up", async () => {
  const onSave = vi.fn();
  const user = userEvent.setup();
  render(<ScheduleEditor mode="makeup" date="2026-12-14" original={lessons[0]} lessons={lessons} onSave={onSave} onClose={vi.fn()} />);
  await user.click(screen.getByRole("radio", { name: "Charge separately" }));
  await user.click(screen.getByRole("button", { name: "Preview & check conflicts" }));
  expect(screen.getByText("Enter an additional fee greater than zero.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Confirm 0 lesson(s)" })).toHaveProperty("disabled", true);
  await user.click(screen.getByRole("button", { name: "Back to edit" }));
  await user.type(screen.getByRole("spinbutton", { name: "Additional fee per student (VND)" }), "150000");
  await user.click(screen.getByRole("button", { name: "Preview & check conflicts" }));
  await user.click(screen.getByRole("button", { name: "Confirm 1 lesson(s)" }));
  expect(onSave).toHaveBeenCalledWith([expect.objectContaining({ student: "An Nguyen", originalId: "math-0", fee: "additional", amount: 150000 })], "makeup");
});

it("searches student names and combines agenda filters without filtering the calendar", async () => {
  const user = userEvent.setup();
  render(<CalendarPage />);
  const agenda = screen.getByRole("table", { name: "Lesson agenda" });
  const calendar = screen.getByRole("group", { name: "Week schedule" });
  await user.type(screen.getByRole("searchbox", { name: "Search lessons" }), "  an NGUYEN  ");
  expect(within(agenda).queryByText("English 7")).toBeNull();
  expect(within(agenda).getAllByText("Math 9").length).toBeGreaterThan(0);
  expect(within(calendar).getByRole("button", { name: /English 7/ })).toBeTruthy();
  await user.selectOptions(screen.getByRole("combobox", { name: "Filter by class" }), "english");
  expect(within(agenda).getByText("No matching lessons")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(within(agenda).getAllByText("English 7")).toHaveLength(2);
  await user.selectOptions(screen.getByRole("combobox", { name: "Filter by status" }), "cancelled");
  expect(within(agenda).getByText("No matching lessons")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(within(agenda).getAllByText("English 7")).toHaveLength(2);
});

it("switches calendar periods without changing the independent agenda", async () => {
  const user = userEvent.setup();
  render(<CalendarPage />);
  const originalAgenda = screen.getByRole("table", { name: "Lesson agenda" }).textContent;
  const mode = screen.getByRole("combobox", { name: "Calendar mode" });
  await user.selectOptions(mode, "month");
  expect(screen.getByRole("button", { name: "This Month" })).toBeTruthy();
  expect(screen.getByRole("table", { name: "Lesson agenda" })).toBeTruthy();
  await user.selectOptions(mode, "year");
  expect(screen.getByRole("button", { name: "This Year" })).toBeTruthy();
  const yearSchedule = screen.getByRole("group", { name: "Year schedule" });
  expect(within(yearSchedule).getAllByRole("heading", { level: 3 })).toHaveLength(12);
  const monthRows = yearSchedule.querySelectorAll("tr");
  expect(monthRows).toHaveLength(3);
  monthRows.forEach((row) => expect(row.children).toHaveLength(4));
  expect(screen.getByRole("table", { name: "Lesson agenda" })).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Next period" }));
  expect(screen.getByRole("heading", { name: String(new Date().getFullYear() + 1), exact: true })).toBeTruthy();
  expect(screen.getByRole("table", { name: "Lesson agenda" }).textContent).toBe(originalAgenda);
  await user.click(screen.getByRole("button", { name: "This Year" }));
  expect(screen.getByRole("heading", { name: String(new Date().getFullYear()), exact: true })).toBeTruthy();
  await user.selectOptions(mode, "week");
  expect(screen.getByRole("group", { name: "Week schedule" })).toBeTruthy();
  expect(screen.getByRole("table", { name: "Lesson agenda" })).toBeTruthy();
});

it("uses compact months for the year and opens the selected month", async () => {
  const user = userEvent.setup();
  render(<CalendarPage />);
  await user.selectOptions(screen.getByRole("combobox", { name: "Calendar mode" }), "year");
  const year = new Date().getFullYear();
  const january = screen.getByRole("group", { name: `January ${year}` });
  expect(within(january).getByRole("heading", { name: "January" })).toBeTruthy();
  expect(within(january).queryByRole("button", { name: "Previous month" })).toBeNull();
  expect(within(january).queryByText("Math 9")).toBeNull();
  await user.click(within(january).getByRole("button", { name: `15/01/${year}` }));
  expect(screen.getByRole("combobox", { name: "Calendar mode" })).toHaveProperty("value", "month");
  expect(screen.getByRole("heading", { name: `January ${year}` })).toBeTruthy();
});

it("keeps date picker navigation and date selection after sharing the mini calendar", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<DatePicker label="Lesson date" value="2026-12-14" onChange={onChange} />);
  await user.click(screen.getByRole("button", { name: "Lesson date" }));
  const picker = screen.getByRole("dialog", { name: "Choose date" });
  await user.click(within(picker).getByRole("button", { name: "Next month" }));
  expect(within(picker).getByRole("heading", { name: "January 2027" })).toBeTruthy();
  await user.click(within(picker).getByRole("button", { name: "Previous month" }));
  await user.click(within(picker).getByRole("button", { name: "16/12/2026" }));
  expect(onChange).toHaveBeenCalledWith("2026-12-16");
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("filters agenda by its own inclusive date range and clears dates independently of the calendar", async () => {
  const user = userEvent.setup();
  render(<CalendarPage />);
  const target = sampleLessons()[2];
  const targetDate = parseISO(target.date);
  async function pickDate(label: string) {
    await user.click(screen.getByRole("button", { name: label, exact: true }));
    const picker = screen.getByRole("dialog", { name: "Choose date" });
    const now = new Date();
    const monthDifference = (targetDate.getFullYear() - now.getFullYear()) * 12 + targetDate.getMonth() - now.getMonth();
    for (let step = 0; step < Math.abs(monthDifference); step += 1) {
      await user.click(within(picker).getByRole("button", { name: monthDifference > 0 ? "Next month" : "Previous month" }));
    }
    await user.click(within(picker).getByRole("button", { name: formatDMY(targetDate), exact: true }));
  }
  await pickDate("Start date");
  await pickDate("End date");
  const agenda = screen.getByRole("table", { name: "Lesson agenda" });
  expect(within(agenda).getAllByRole("row")).toHaveLength(2);
  expect(within(agenda).getByText(formatDMY(targetDate))).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Next period" }));
  expect(within(agenda).getAllByRole("row")).toHaveLength(2);
  await user.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(within(agenda).getAllByRole("row")).toHaveLength(6);
});

it("hides attendance summaries on the calendar, highlights absences neutrally, and opens full attendance", async () => {
  const user = userEvent.setup();
  render(<CalendarPage />);
  const calendar = screen.getByRole("group", { name: "Week schedule" });
  const lesson = within(calendar).getByRole("button", { name: /Math 9,.*has student absences/ });
  expect(lesson.classList.contains("pw-session--absent")).toBe(false);
  expect(lesson.classList.contains("pw-session--has-absences")).toBe(true);
  expect(within(calendar).queryByText("1/2 present")).toBeNull();
  expect(within(calendar).queryByText("Not recorded")).toBeNull();
  expect(within(calendar).queryByText("An Nguyen")).toBeNull();
  expect(within(calendar).queryByText("Chi Le")).toBeNull();
  await user.click(lesson);
  const dialog = screen.getByRole("dialog", { name: "Math 9" });
  const attendance = within(dialog).getByRole("table", { name: "Student attendance" });
  expect(within(within(attendance).getByText("An Nguyen").closest("tr")!).getByText("Absent")).toBeTruthy();
  expect(within(within(attendance).getByText("Chi Le").closest("tr")!).getByText("Present")).toBeTruthy();
  expect(within(dialog).getByText(/1h 30m/)).toBeTruthy();
  await user.click(within(dialog).getByText("Change history"));
  expect(within(dialog).getByText("No changes yet.")).toBeTruthy();
  await user.click(within(dialog).getByRole("button", { name: "Schedule make-up" }));
  expect(screen.getByRole("checkbox", { name: "An Nguyen" })).toHaveProperty("checked", true);
});

it("updates attendance counts per student without changing the lesson status", async () => {
  const user = userEvent.setup();
  render(<CalendarPage />);
  const target = sampleLessons()[0];
  await user.click(screen.getByRole("button", { name: `Manage Math 9 on ${target.date}` }));
  await user.click(screen.getByRole("button", { name: "Edit attendance" }));
  await user.selectOptions(screen.getByRole("combobox", { name: "Attendance for Chi Le" }), "absent");
  await user.click(screen.getByRole("button", { name: "Save attendance" }));
  const dialog = screen.getByRole("dialog", { name: "Math 9" });
  expect(within(dialog).getByText("0/2 students present")).toBeTruthy();
  expect(within(dialog).getByText("Scheduled")).toBeTruthy();
  await user.click(within(dialog).getByRole("button", { name: "Edit attendance" }));
  await user.selectOptions(screen.getByRole("combobox", { name: "Attendance for An Nguyen" }), "present");
  await user.selectOptions(screen.getByRole("combobox", { name: "Attendance for Chi Le" }), "present");
  await user.click(screen.getByRole("button", { name: "Save attendance" }));
  expect(within(dialog).getByText("2/2 students present")).toBeTruthy();
  expect(within(dialog).queryByRole("button", { name: "Schedule make-up" })).toBeNull();
  await user.click(within(dialog).getAllByRole("button", { name: "Close", exact: true })[0]);
});

it("paginates lessons with numbered pages and previous/next controls, resetting when filters change", async () => {
  const user = userEvent.setup();
  render(<CalendarPage />);
  const agenda = screen.getByRole("table", { name: "Lesson agenda" });
  const pager = screen.getByRole("navigation", { name: "Lesson pages" });
  expect(within(agenda).getAllByRole("row")).toHaveLength(6);
  expect(screen.getByText("Showing 1–5 of 9 lessons")).toBeTruthy();
  expect(within(pager).getByRole("button", { name: "Previous page" })).toHaveProperty("disabled", true);
  await user.click(within(pager).getByRole("button", { name: "Next page" }));
  expect(within(agenda).getAllByRole("row")).toHaveLength(5);
  expect(screen.getByText("Showing 6–9 of 9 lessons")).toBeTruthy();
  expect(within(pager).getByRole("button", { name: "Next page" })).toHaveProperty("disabled", true);
  await user.click(within(pager).getByRole("button", { name: "Previous page" }));
  expect(screen.getByText("Showing 1–5 of 9 lessons")).toBeTruthy();
  await user.click(within(pager).getByRole("button", { name: "Page 2" }));
  expect(within(pager).getByRole("button", { name: "Page 2" }).getAttribute("aria-current")).toBe("page");
  await user.type(screen.getByRole("searchbox", { name: "Search lessons" }), "Math");
  expect(within(agenda).getAllByRole("row")).toHaveLength(6);
  expect(screen.getByText("Showing 1–5 of 6 lessons")).toBeTruthy();
  await user.click(within(pager).getByRole("button", { name: "Page 2" }));
  expect(within(agenda).getAllByRole("row")).toHaveLength(2);
  await user.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(within(pager).getByRole("button", { name: "Page 1" }).getAttribute("aria-current")).toBe("page");
  expect(within(agenda).getAllByRole("row")).toHaveLength(6);
});
it("creates one shared make-up with the selected roster and per-student fees", () => {
  const original = { ...lessons[0], absentStudents: ["An Nguyen", "Chi Le"], presentStudents: [] };
  const draft = { ...initialDraft(original.date, original), date: "2026-12-15", students: ["An Nguyen", "Chi Le"],
    fee: "additional" as const, amount: "150000" };
  const preview = buildPreview(draft, "makeup", lessons, original);
  expect(preview.error).toBe("");
  expect(preview.lessons).toHaveLength(1);
  const makeup = preview.lessons[0];
  expect(lessonStudents(makeup)).toEqual(["An Nguyen", "Chi Le"]);
  expect(makeup.originalId).toBe(original.id);
  expect(makeup.feePerStudent).toBe(150000);
  expect(makeup.amount).toBe(300000);
  expect(conflictsFor(preview.lessons, lessons)).toHaveLength(0);
  expect(availableMakeupStudents(original, [...lessons, makeup])).toEqual([]);
  expect(buildPreview(draft, "makeup", [...lessons, makeup], original).error).toMatch(/already/);
  expect(buildPreview(draft, "makeup", [...lessons, { ...makeup, status: "cancelled" }], original).error).toBe("");
  expect(buildPreview({ ...draft, students: [] }, "makeup", lessons, original).error).toMatch(/at least one/);
  const single = buildPreview({ ...draft, students: ["An Nguyen"], fee: "included" }, "makeup", lessons, original).lessons[0];
  expect(lessonStudents(single)).toEqual(["An Nguyen"]);
  expect(single.amount).toBe(0);
  expect(availableMakeupStudents(original, [...lessons, single])).toEqual(["Chi Le"]);
});

it("selects multiple absent students with checkboxes and reviews one shared lesson", async () => {
  const original = { ...lessons[0], absentStudents: ["An Nguyen", "Chi Le"], presentStudents: [] };
  const user = userEvent.setup();
  const onSave = vi.fn();
  render(<ScheduleEditor mode="makeup" date={original.date} original={original} lessons={lessons} onSave={onSave} onClose={vi.fn()} />);
  expect(screen.getByRole("checkbox", { name: "An Nguyen" })).toHaveProperty("checked", true);
  await user.click(screen.getByRole("checkbox", { name: "Chi Le" }));
  expect(screen.getByText(/2 selected/)).toBeTruthy();
  await user.click(screen.getByRole("radio", { name: "Charge separately" }));
  await user.type(screen.getByRole("spinbutton", { name: "Additional fee per student (VND)" }), "150000");
  await user.click(screen.getByRole("button", { name: "Preview & check conflicts" }));
  expect(screen.getByText("An Nguyen")).toBeTruthy();
  expect(screen.getByText("Chi Le")).toBeTruthy();
  expect(screen.getByText(/per student × 2 students/)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Confirm 1 lesson(s)" }));
  expect(onSave).toHaveBeenCalledWith([expect.objectContaining({ makeupStudents: ["An Nguyen", "Chi Le"], amount: 300000 })], "makeup");
});

it("prevents empty make-up selection and excludes students who already have a make-up", async () => {
  const original = { ...lessons[0], absentStudents: ["An Nguyen", "Chi Le"], presentStudents: [] };
  const existing = buildPreview({ ...initialDraft(original.date, original), date: "2026-12-15" }, "makeup", lessons, original).lessons[0];
  const user = userEvent.setup();
  const onSave = vi.fn();
  render(<ScheduleEditor mode="makeup" date={original.date} original={original} lessons={[...lessons, existing]} onSave={onSave} onClose={vi.fn()} />);
  expect(screen.queryByRole("checkbox", { name: "An Nguyen" })).toBeNull();
  expect(screen.getByRole("checkbox", { name: "Chi Le" })).toHaveProperty("checked", true);
  await user.click(screen.getByRole("checkbox", { name: "Chi Le" }));
  await user.click(screen.getByRole("button", { name: "Preview & check conflicts" }));
  expect(screen.getByText("Select at least one student with a recorded absence.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Confirm 0 lesson(s)" })).toHaveProperty("disabled", true);
  expect(onSave).not.toHaveBeenCalled();
});
