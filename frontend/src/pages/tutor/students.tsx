import { useEffect, useState } from "react";

import { EmptyState } from "../../components/common/empty-state";
import { PageHeader } from "../../components/common/page-header";
import {
  Avatar,
  Banner,
  Button,
  Table,
  TextField,
  ToastRegion,
  type TableColumn,
  type ToastItem,
} from "../../components/ui";
import { EnrollmentsDialog } from "../../features/students/enrollments-dialog";
import { StudentFormDialog } from "../../features/students/student-form-dialog";
import { normalizeText } from "../../features/students/validate-student";
import {
  createStudent,
  listStudents,
  updateStudent,
  type Student,
  type StudentInput,
} from "../../features/students/student-service";

function matches(student: Student, query: string): boolean {
  const fields = [student.fullName, student.phone, student.parentName, student.parentPhone];
  const needle = normalizeText(query.trim());
  return fields.some((field) => field && normalizeText(field).includes(needle));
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

  const visible = students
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

      {enrolling && (
        <EnrollmentsDialog student={enrolling} onClose={() => setEnrolling(null)} />
      )}

      <ToastRegion
        toasts={toasts}
        onDismiss={(id) => setToasts((current) => current.filter((t) => t.id !== id))}
      />
    </>
  );
}
