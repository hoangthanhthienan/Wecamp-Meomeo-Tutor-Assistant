import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import { useAuth } from "../src/auth/auth-context";
import {
  createInitialClasses,
  resetStudentPortalMockStore,
  type StudentClassItem,
} from "../src/features/student-portal/student-portal-service";
import { StudentBalancePage } from "../src/pages/student/balance";
import { StudentClassesPage } from "../src/pages/student/classes";
import { StudentSchedulePage } from "../src/pages/student/schedule";

vi.mock("../src/auth/auth-context", () => ({
  useAuth: vi.fn(),
}));

// In-memory stand-in for the backend: same rules the server enforces on enrollment.
let classes: StudentClassItem[] = [];
vi.mock("../src/features/student-portal/student-class-api", () => ({
  fetchStudentClasses: async () => classes.map((c) => ({ ...c })),
  fetchClassByCode: async (code: string) =>
    classes.find((c) => c.publicCode?.toUpperCase() === code.trim().toUpperCase()) ?? null,
  postEnrollment: async (classId: string) => {
    const target = classes.find((c) => c.id === classId);
    if (!target) throw new Error("Class not found.");
    if (target.enrollment) throw new Error("You are already enrolled in this class.");
    if (!target.selfEnrollmentEnabled) throw new Error("Self-enrollment is not open for this class.");
    if (target.capacity != null && target.enrollmentCount >= target.capacity) {
      throw new Error("This class is full and cannot accept new enrollments.");
    }
    const updated = {
      ...target,
      enrollmentCount: target.enrollmentCount + 1,
      enrollment: { id: "enr-new", startsOn: "2026-12-19", endsOn: null },
    };
    classes = classes.map((c) => (c.id === classId ? updated : c));
    return { ...updated };
  },
}));

beforeEach(() => {
  resetStudentPortalMockStore();
  classes = createInitialClasses();
  vi.mocked(useAuth).mockReturnValue({
    profile: { id: "stu-1", fullName: "Minh Anh", role: "STUDENT" },
    session: null,
    loading: false,
    error: "",
    initialized: true,
    needsOnboarding: false,
    recovering: false,
    callbackFailure: "",
    retry: vi.fn(),
    signOut: vi.fn(),
  });
});

afterEach(cleanup);

describe("StudentClassesPage", () => {
  it("lists enrolled classes with cover, tutor name, and supports accent-insensitive search", async () => {
    render(
      <MemoryRouter>
        <StudentClassesPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText("MeomeoCamp Full-Stack")).toBeTruthy();
    expect(screen.getByText("Advanced CS 1-on-1")).toBeTruthy();
    expect(screen.getAllByText("Giang Nguyễn").length).toBeGreaterThan(0);

    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Search classes"), "giang nguyen");
    expect(screen.getByText("MeomeoCamp Full-Stack")).toBeTruthy();

    await user.clear(screen.getByLabelText("Search classes"));
    await user.type(screen.getByLabelText("Search classes"), "nonexistent");
    expect(screen.getByText(/No classes match/)).toBeTruthy();
  });

  it("allows enrolling in an open class and disables enroll on a full class", async () => {
    render(
      <MemoryRouter>
        <StudentClassesPage />
      </MemoryRouter>,
    );

    await screen.findByText("MeomeoCamp Full-Stack");
    const user = userEvent.setup();

    await user.click(screen.getByRole("tab", { name: /Open classes/ }));
    expect(screen.getByText("IELTS Speaking Group A")).toBeTruthy();
    expect(screen.getByText("Design Systems Workshop")).toBeTruthy();

    // Full class cannot be enrolled
    await user.click(screen.getByText("Design Systems Workshop"));
    expect(screen.getByText("This class is full")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Class full" })).toHaveProperty("disabled", true);
    await user.click(screen.getAllByRole("button", { name: "Close" })[0]);

    // Open class with space can be enrolled
    await user.click(screen.getByText("IELTS Speaking Group A"));
    await user.click(screen.getByRole("button", { name: "Enroll" }));

    await waitFor(() => {
      expect(screen.getByText("Enrolled in IELTS Speaking Group A")).toBeTruthy();
    });
    expect(screen.getByRole("button", { name: "View schedule" })).toBeTruthy();
  });

  it("finds a class using Join by code dialog", async () => {
    render(
      <MemoryRouter>
        <StudentClassesPage />
      </MemoryRouter>,
    );

    await screen.findByText("MeomeoCamp Full-Stack");
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Join by code" }));
    await user.type(screen.getByLabelText("Class code *"), "ielts-2026");
    await user.click(screen.getByRole("button", { name: "Find class" }));

    expect(await screen.findByRole("heading", { name: "IELTS Speaking Group A" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Enroll" })).toBeTruthy();
  });

  it("adds a class joined by code to My classes even when it was not listed before", async () => {
    const all = classes;
    classes = [];
    render(
      <MemoryRouter>
        <StudentClassesPage />
      </MemoryRouter>,
    );
    const user = userEvent.setup();
    await screen.findByText("No classes yet");
    classes = all;

    await user.click(screen.getAllByRole("button", { name: "Join by code" })[0]);
    await user.type(screen.getByLabelText("Class code *"), "IELTS-2026");
    await user.click(screen.getByRole("button", { name: "Find class" }));
    await user.click(await screen.findByRole("button", { name: "Enroll" }));

    await waitFor(() => expect(screen.getByRole("tab", { name: /My classes/ }).textContent).toContain("1"));
  });
});

describe("StudentSchedulePage", () => {
  it("switches between week and month views and books a flexible 1-on-1 slot", async () => {
    render(
      <MemoryRouter>
        <StudentSchedulePage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("group", { name: "Week schedule" })).toBeTruthy();

    const user = userEvent.setup();
    await user.click(screen.getByRole("radio", { name: "Month" }));
    expect(screen.getByText(/Sessions on/)).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Book slot" }));
    const slotRadio = screen.getByRole("radio", { name: "14:00 – 15:30" });
    await user.click(slotRadio);
    await user.click(screen.getByRole("button", { name: "Request slot" }));

    await waitFor(() => {
      expect(screen.getByText("Slot requested")).toBeTruthy();
    });
  });
});

describe("StudentBalancePage", () => {
  it("displays summary stat cards, monthly fee breakdown, and payment history", async () => {
    render(
      <MemoryRouter>
        <StudentBalancePage />
      </MemoryRouter>,
    );

    expect((await screen.findAllByText("Balance due")).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Minh Anh")).toBeTruthy();
    expect(screen.getByText("4 left")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Payment history" })).toBeTruthy();

    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText("Select billing month"), "2026-11");
    expect(screen.getByText("All settled for this month")).toBeTruthy();
  });
});
