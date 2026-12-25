import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { formatVND } from "../src/lib/format";
import { TuitionPage } from "../src/pages/tutor/tuition";

afterEach(cleanup);

function renderTuition() {
  render(<MemoryRouter><TuitionPage /></MemoryRouter>);
}

describe("Tutor tuition preview", () => {
  it("requires an adjustment reason and issues an itemized demo bill", () => {
    renderTuition();
    fireEvent.click(screen.getByRole("button", { name: "Generate bills" }));
    let dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByLabelText("Class"), { target: { value: "workshop" } });
    fireEvent.click(dialog.getByRole("button", { name: "Preview charges" }));
    dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByLabelText(/Adjustment for/), { target: { value: "-50000" } });
    expect(dialog.getByRole<HTMLButtonElement>("button", { name: "Issue bill" }).disabled).toBe(true);
    fireEvent.change(dialog.getByLabelText("Adjustment description"), { target: { value: "Workshop discount" } });
    expect(dialog.getByText(formatVND(300000))).toBeTruthy();
    fireEvent.click(dialog.getByRole("button", { name: "Issue bill" }));
    expect(screen.getByText("1 demo bill issued.")).toBeTruthy();
  });

  it("shows full payment in history and prevents further changes to the bill", () => {
    renderTuition();
    fireEvent.click(screen.getByRole("button", { name: /View BILL-0034/ }));
    let dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: "Record payment" }));
    dialog = within(screen.getByRole("dialog", { name: "Record payment" }));
    expect(dialog.getByLabelText<HTMLInputElement>("Full payment amount").value).toBe(formatVND(750000));
    fireEvent.click(dialog.getByRole("button", { name: "Save payment" }));
    fireEvent.click(screen.getByRole("tab", { name: "Payment history" }));
    fireEvent.click(screen.getByRole("button", { name: /View BILL-0034/ }));
    dialog = within(screen.getByRole("dialog"));
    expect(dialog.queryByRole("button", { name: "Record payment" })).toBeNull();
    expect(dialog.queryByRole("button", { name: "Void bill" })).toBeNull();
  });

  it("requires a void reason and allows the same tuition charge to be previewed again", () => {
    renderTuition();
    fireEvent.click(screen.getByRole("button", { name: /View BILL-0034/ }));
    let dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: "Void bill" }));
    dialog = within(screen.getByRole("dialog", { name: "Void bill" }));
    expect(dialog.getByRole<HTMLButtonElement>("button", { name: "Confirm void" }).disabled).toBe(true);
    fireEvent.change(dialog.getByLabelText("Reason for voiding"), { target: { value: "Correct the amount" } });
    fireEvent.click(dialog.getByRole("button", { name: "Confirm void" }));
    fireEvent.click(screen.getByRole("button", { name: "Generate bills" }));
    fireEvent.change(within(screen.getByRole("dialog")).getByLabelText("Student"), { target: { value: "Nguyễn Minh An" } });
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Preview charges" }));
    expect(within(screen.getByRole("dialog")).getByText("Monthly tuition")).toBeTruthy();
  });

  it("explains excluded charges and preserves the bill list page after closing a drawer", () => {
    renderTuition();
    expect(screen.getByText("1–10 of 34")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Page 2" }));
    fireEvent.click(screen.getAllByRole("button", { name: /^View BILL-/ })[0]);
    const drawer = within(screen.getByRole("dialog"));
    fireEvent.click(drawer.getByRole("button", { name: "Close", exact: true }));
    expect(screen.getByText("11–20 of 34")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "BILL-0034" } });
    expect(screen.getByText("1–1 of 1")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Generate bills" }));
    const preview = within(screen.getByRole("dialog"));
    fireEvent.change(preview.getByLabelText("Class"), { target: { value: "english" } });
    fireEvent.click(preview.getByRole("button", { name: "Preview charges" }));
    expect(preview.getByText("Excused absences are excluded")).toBeTruthy();
    expect(preview.getByText("Covered by one prepaid session")).toBeTruthy();
    expect(preview.getByText("Included make-up lesson")).toBeTruthy();
  });

  it("filters by a month selected with the calendar's year navigation", () => {
    renderTuition();
    fireEvent.click(screen.getByLabelText("Billing month"));
    const picker = within(screen.getByRole("dialog", { name: "Choose month" }));
    fireEvent.click(picker.getByRole("button", { name: "Next year" }));
    fireEvent.click(picker.getByRole("button", { name: "Select month" }));
    expect(screen.getByText("No matching bills")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Clear month filter" }));
    expect(screen.getByText("1–10 of 34")).toBeTruthy();
  });

  it("blocks an adjustment that would make prepaid sessions negative", () => {
    renderTuition();
    fireEvent.click(screen.getByRole("tab", { name: "Prepaid sessions" }));
    fireEvent.click(screen.getByRole("button", { name: "Adjust balance" }));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.change(dialog.getByLabelText("Entry type"), { target: { value: "adjustment" } });
    fireEvent.change(dialog.getByLabelText("Sessions"), { target: { value: "-3" } });
    expect(dialog.getByText("The balance cannot go below zero.")).toBeTruthy();
    expect(dialog.getByRole<HTMLButtonElement>("button", { name: "Save entry" }).disabled).toBe(true);
  });
});
