// Mock data for the students feature. When the backend is ready, replace the
// bodies of these functions with API calls; the UI only depends on the signatures.

export type StudentInput = {
  fullName: string;
  phone: string | null;
  parentName: string | null;
  parentPhone: string | null;
  parentEmail: string | null;
  notes: string | null;
};

export type Student = StudentInput & { id: string };

let students: Student[] = [
  {
    id: "mock-1",
    fullName: "Nguyễn Thiên Ân",
    phone: "0901 234 567",
    parentName: "Nguyễn Văn Bình",
    parentPhone: "0912 345 678",
    parentEmail: "binh@example.com",
    notes: "Ôn thi vào lớp 10",
  },
  {
    id: "mock-2",
    fullName: "Trần Ngọc Mai",
    phone: null,
    parentName: "Lê Thị Hoa",
    parentPhone: "0987 654 321",
    parentEmail: null,
    notes: null,
  },
  {
    id: "mock-3",
    fullName: "Phạm Minh Đức",
    phone: "0933 111 222",
    parentName: null,
    parentPhone: null,
    parentEmail: null,
    notes: "IELTS speaking",
  },
];

export async function listStudents(): Promise<Student[]> {
  return [...students];
}

export async function createStudent(input: StudentInput): Promise<Student> {
  const student = { ...input, id: crypto.randomUUID() };
  students = [...students, student];
  return student;
}

export async function updateStudent(id: string, input: StudentInput): Promise<Student> {
  if (!students.some((student) => student.id === id)) {
    throw new Error(`Student ${id} not found.`);
  }
  const updated = { ...input, id };
  students = students.map((student) => (student.id === id ? updated : student));
  return updated;
}
