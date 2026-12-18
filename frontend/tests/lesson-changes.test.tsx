import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LessonPreview from "../src/features/lesson-changes/preview";
afterEach(cleanup);
function button(name: string) {
  return screen.getByRole("button", { name });
}
function open() {
  render(<LessonPreview />);
  return userEvent.setup();
}
it("blocks conflicts, clears corrected errors and discards unconfirmed moves", async () => {
  const user = open();
  const lesson = screen.getAllByRole("button", { name: /Algebra.*Scheduled/ })[0];
  await user.click(lesson);
  await user.click(button("Reschedule lesson"));
  await user.click(screen.getByText("This and following lessons"));
  const end = within(screen.getByRole("group", { name: "End time" }));
  fireEvent.change(end.getByLabelText("Minute"), { target: { value: "15" } });
  expect(screen.getByText(/overlaps English/)).toBeTruthy();
  expect(button("Review changes").hasAttribute("disabled")).toBe(true);
  fireEvent.change(end.getByLabelText("Hour"), { target: { value: "09" } });
  expect(screen.queryByText(/overlaps English/)).toBeNull();
  await user.click(button("Review changes"));
  expect(screen.getByText(/Individual exception/, { selector: "div" })).toBeTruthy();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(lesson.getAttribute("aria-label")).toContain("09:00–10:00");
  expect(document.activeElement).toBe(lesson);
});
it("shows an empty state and prevents editing completed lessons", async () => {
  const user = open();
  await user.click(screen.getByRole("button", { name: /Art.*Completed/ }));
  expect(screen.getByText("No eligible absences")).toBeTruthy();
  expect(screen.queryByText("Cancel lesson")).toBeNull();
});
it("shows failure without success and retries a single cancellation", async () => {
  const user = open();
  await user.click(button("Simulate next save failure"));
  await user.click(screen.getByRole("button", { name: /Piano.*Scheduled/ }));
  await user.click(button("Cancel lesson"));
  expect(screen.queryByText("This lesson only")).toBeNull();
  expect(screen.getByText(/No new tuition/)).toBeTruthy();
  await user.click(button("Review changes"));
  await user.click(button("Confirm cancellation"));
  expect(await screen.findByText(/Simulated save failed/)).toBeTruthy();
  expect(screen.queryByText("1 lesson canceled")).toBeNull();
  await user.click(button("Confirm cancellation"));
  expect(await screen.findByText("1 lesson canceled")).toBeTruthy();
  expect(screen.getByRole("button", { name: /Piano.*Canceled/ })).toBeTruthy();
});

it("requires a specific absence and billing decision and limits the new lesson to that student", async () => {
  const user = open();
  await user.click(screen.getByRole("button", { name: /Algebra.*Completed/ }));
  await user.click(button("Schedule make-up"));
  const picker = screen.getByLabelText("Student absence");
  expect(within(picker).getAllByRole("option")).toHaveLength(3);
  await user.selectOptions(picker, "algebra-0-0");
  await user.click(screen.getByLabelText("New date"));
  const dates = screen
    .getByRole("dialog", { name: "Choose date" })
    .querySelectorAll(".pw-mini__day:enabled");
  await user.click(dates[1]);
  expect(button("Review changes").hasAttribute("disabled")).toBe(true);
  await user.click(screen.getByText("Included"));
  await user.click(button("Review changes"));
  expect(screen.getByText(/No extra prepaid/)).toBeTruthy();
  await user.click(button("Confirm make-up"));
  expect(await screen.findByText("Make-up scheduled")).toBeTruthy();
  await user.selectOptions(screen.getByLabelText("Calendar view"), "mia");
  expect(screen.getByText("Algebra · Make-up")).toBeTruthy();
  await user.selectOptions(screen.getByLabelText("Calendar view"), "leo");
  expect(screen.queryByText("Algebra · Make-up")).toBeNull();
});
