import { useCallback, useEffect, useState } from "react";

import { EmptyState } from "../../components/common/empty-state";
import { PageHeader } from "../../components/common/page-header";
import {
  Avatar,
  Badge,
  Banner,
  Button,
  Dialog,
  Table,
  TextField,
  ToastRegion,
  type TableColumn,
  type ToastItem,
} from "../../components/ui";
import { EnrollmentsDialog } from "../../features/students/enrollments-dialog";
import { StudentFormDialog } from "../../features/students/student-form-dialog";
import { normalizeText, phoneDigits } from "../../features/students/validate-student";
import {
  createStudent,
  deleteStudent,
  listStudents,
  setStudentStatus,
  updateStudent,
  type Student,
  type StudentInput,
} from "../../features/students/student-service";

function matches(student: Student, query: string): boolean {
  const fields = [student.fullName, student.phone, student.parentName, student.parentPhone];
  const needle = normalizeText(query.trim());
  // A number typed with or without spaces finds the same student.
  const digits = phoneDigits(query);
  return fields.some(
    (field) =>
      field && (normalizeText(field).includes(needle) || (digits.length > 0 && phoneDigits(field).includes(digits))),
  );
}

const columns: TableColumn<Student>[] = [
  {
    key: "fullName",
    header: "Student",
    strong: true,
    render: (student) => (
      <span style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
        <Avatar name={student.fullName} size="sm" />
        {student.fullName}
        {student.status === "ARCHIVED" && <Badge tone="neutral">Archived</Badge>}
      </span>
    ),
  },
  { key: "phone", header: "Phone", render: (student) => student.phone ?? "—" },
  { key: "parentName", header: "Parent", render: (student) => student.parentName ?? "—" },
  { key: "parentPhone", header: "Parent phone", render: (student) => student.parentPhone ?? "—" },
];

/** True on phone-width screens, where the table has no room for every column. */
function useNarrowScreen(): boolean {
  const query = "(max-width: 640px)";
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setNarrow(list.matches);
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, []);
  return narrow;
}

export function StudentsPage() {
  const narrow = useNarrowScreen();
  const [students, setStudents] = useState<Student[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [query, setQuery] = useState("");
  // null: dialog closed. "new": adding. A Student: editing that student.
  const [editing, setEditing] = useState<Student | "new" | null>(null);
  const [enrolling, setEnrolling] = useState<Student | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const dismissToast = useCallback(
    (id: string | number) => setToasts((current) => current.filter((t) => t.id !== id)),
    [],
  );
  const [showArchived, setShowArchived] = useState(false);
  const [deleting, setDeleting] = useState<Student | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    listStudents()
      .then((data) => {
        setStudents(data);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  async function handleSave(input: StudentInput) {
    if (editing === "new") {
      const created = await createStudent(input);
      setStudents((current) => [...current, created]);
    } else if (editing) {
      const updated = await updateStudent(editing.id, input);
      setStudents((current) => current.map((s) => (s.id === updated.id ? updated : s)));
    }
    setToasts((current) => [
      ...current,
      { id: Date.now(), tone: "success", title: editing === "new" ? "Student added" : "Changes saved" },
    ]);
    setEditing(null);
  }

  async function toggleArchived(student: Student) {
    setActionError("");
    try {
      const updated = await setStudentStatus(student.id, student.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE");
      setStudents((current) => current.map((s) => (s.id === updated.id ? updated : s)));
      setToasts((current) => [
        ...current,
        { id: Date.now(), tone: "success", title: updated.status === "ARCHIVED" ? "Student archived" : "Student restored" },
      ]);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not update the student.");
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteError("");
    try {
      await deleteStudent(deleting.id);
      setStudents((current) => current.filter((s) => s.id !== deleting.id));
      setDeleting(null);
      setToasts((current) => [...current, { id: Date.now(), tone: "success", title: "Student deleted" }]);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Could not delete the student.");
    }
  }

  const visible = students
    .filter((student) => showArchived || student.status === "ACTIVE")
    .filter((student) => matches(student, query))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "vi"));

  const addButton = (
    <Button icon="plus" onClick={() => setEditing("new")}>
      Add student
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Students"
        description="Student and parent profiles."
        actions={status === "ready" ? addButton : undefined}
      />

      {status === "loading" && <p>Loading students…</p>}

      {status === "error" && (
        <Banner tone="danger" title="Could not load students">
          Refresh the page to try again.
        </Banner>
      )}

      {status === "ready" && students.length === 0 && (
        <EmptyState
          title="No students yet"
          body="Add your first student to get started."
          action={addButton}
        />
      )}

      {status === "ready" && students.length > 0 && (
        <div style={{ display: "grid", gap: "var(--space-4)" }}>
          <TextField
            type="search"
            icon="search"
            aria-label="Search students"
            placeholder="Search by name or phone"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <label style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(event) => setShowArchived(event.target.checked)}
            />
            Show archived students
          </label>
          {actionError && (
            <Banner tone="danger" title="Could not update the student">
              {actionError}
            </Banner>
          )}
          <Table<Student>
            caption="Students"
            rowKey="id"
            columns={narrow ? columns.slice(0, 2) : columns}
            rows={visible}
            empty={`No students match "${query.trim()}".`}
            rowActions={(student) => (
              <span style={{ display: "inline-flex", gap: "var(--space-2)" }}>
                <Button variant="secondary" size="sm" onClick={() => setEnrolling(student)}>
                  Classes
                </Button>
                <Button variant="secondary" size="sm" onClick={() => toggleArchived(student)}>
                  {student.status === "ACTIVE" ? "Archive" : "Restore"}
                </Button>
                {student.status === "ARCHIVED" && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      setDeleteError("");
                      setDeleting(student);
                    }}
                  >
                    Delete
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  iconOnly
                  icon="edit"
                  aria-label={`Edit ${student.fullName}`}
                  onClick={() => setEditing(student)}
                />
              </span>
            )}
          />
        </div>
      )}

      {editing && (
        <StudentFormDialog
          student={editing === "new" ? null : editing}
          existing={students}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}

      {deleting && (
        <Dialog
          open
          title={`Delete ${deleting.fullName}?`}
          description="This can't be undone. A student with classes, invitations or a linked account can only be archived."
          onClose={() => setDeleting(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setDeleting(null)}>
                Cancel
              </Button>
              <Button variant="danger-solid" onClick={confirmDelete}>
                Delete
              </Button>
            </>
          }
        >
          {deleteError && (
            <Banner tone="danger" title="Could not delete">
              {deleteError}
            </Banner>
          )}
        </Dialog>
      )}

      {enrolling && (
        <EnrollmentsDialog student={enrolling} onClose={() => setEnrolling(null)} />
      )}

      <ToastRegion
        toasts={toasts}
        autoDismissMs={5000}
        onDismiss={dismissToast}
      />
    </>
  );
}
