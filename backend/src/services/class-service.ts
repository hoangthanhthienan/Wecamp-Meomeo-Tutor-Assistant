import { ClassStatus, ClassType, TuitionPolicy } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import { ALLOWED_POLICIES } from "../constants/class-rules.js";

export class ClassError extends Error {
  constructor(public status: number, public code: string, message: string, public fields?: Record<string, string>) {
    super(message);
  }
}

export interface CreateClassInput {
  name: string;
  subject?: string | null;
  classType: ClassType;
  tuitionPolicy: TuitionPolicy;
  tuitionAmount: number;
  capacity?: number | null;
  totalSessions?: number | null;
}

export interface UpdateClassInput {
  name?: string;
  subject?: string | null;
  tuitionAmount?: number;
  capacity?: number | null;
  status?: ClassStatus;
}

function validatePolicyForType(classType: ClassType, policy: TuitionPolicy): void {
  const allowed = ALLOWED_POLICIES[classType];
  if (!allowed.includes(policy)) {
    throw new ClassError(400, "VALIDATION_ERROR", `Policy "${policy}" is not allowed for class type "${classType}".`, {
      tuitionPolicy: `Allowed policies: ${allowed.join(", ")}`,
    });
  }
}

function validateCreateInput(input: CreateClassInput): void {
  const fields: Record<string, string> = {};

  if (!input.name || !input.name.trim()) fields.name = "Name is required.";
  if (!Object.values(ClassType).includes(input.classType)) fields.classType = "Invalid class type.";
  if (!Object.values(TuitionPolicy).includes(input.tuitionPolicy)) fields.tuitionPolicy = "Invalid tuition policy.";
  if (typeof input.tuitionAmount !== "number" || input.tuitionAmount <= 0) fields.tuitionAmount = "Tuition amount must be greater than 0.";

  if (input.classType === ClassType.COURSE) {
    if (!input.totalSessions || input.totalSessions <= 0) fields.totalSessions = "Total sessions is required and must be greater than 0 for a Fixed Course.";
  }

  if (input.classType === ClassType.FIXED_PRIVATE && input.capacity != null && input.capacity !== 1) {
    fields.capacity = "Fixed Private class capacity must be 1 or unlimited (null).";
  }

  if (Object.keys(fields).length > 0) {
    throw new ClassError(400, "VALIDATION_ERROR", "Invalid input.", fields);
  }

  validatePolicyForType(input.classType, input.tuitionPolicy);
}

function resolveCapacity(classType: ClassType, capacity: number | null | undefined): number | null {
  if (classType === ClassType.FIXED_PRIVATE) return 1;
  if (classType === ClassType.FLEXIBLE_PRIVATE) return null;
  return capacity ?? null;
}

export async function createClass(tutorId: string, input: CreateClassInput) {
  validateCreateInput(input);

  return prisma.class.create({
    data: {
      tutorId,
      name: input.name.trim(),
      subject: input.subject?.trim() || null,
      classType: input.classType,
      tuitionPolicy: input.tuitionPolicy,
      tuitionAmount: BigInt(Math.round(input.tuitionAmount)),
      capacity: resolveCapacity(input.classType, input.capacity),
      plannedSessionCount: input.classType === ClassType.COURSE ? input.totalSessions! : null,
      status: ClassStatus.DRAFT,
    },
  });
}

async function hasHistory(classId: string): Promise<boolean> {
  const [enrollmentCount, lessonCount] = await Promise.all([
    prisma.enrollment.count({ where: { classId } }),
    prisma.lessonSession.count({ where: { classId } }),
  ]);
  return enrollmentCount > 0 || lessonCount > 0;
}

export async function updateClass(tutorId: string, classId: string, input: UpdateClassInput) {
  const existing = await prisma.class.findFirst({ where: { id: classId, tutorId } });
  if (!existing) throw new ClassError(404, "NOT_FOUND", "Class not found.");
  if (existing.status === ClassStatus.ARCHIVED) throw new ClassError(409, "INVALID_STATE", "Archived classes cannot be edited.");

  const fields: Record<string, string> = {};
  const data: Record<string, unknown> = {};

  if (input.name !== undefined) {
    if (!input.name.trim()) { fields.name = "Name is required."; }
    else { data.name = input.name.trim(); }
  }

  if (input.subject !== undefined) {
    data.subject = input.subject?.trim() || null;
  }

  if (input.tuitionAmount !== undefined) {
    if (typeof input.tuitionAmount !== "number" || input.tuitionAmount <= 0) {
      fields.tuitionAmount = "Tuition amount must be greater than 0.";
    } else {
      data.tuitionAmount = BigInt(Math.round(input.tuitionAmount));
    }
  }

  if (input.capacity !== undefined) {
    if (existing.classType === ClassType.FIXED_PRIVATE) {
      fields.capacity = "Fixed Private class capacity is always 1.";
    } else if (existing.classType === ClassType.FLEXIBLE_PRIVATE) {
      fields.capacity = "Flexible Private class has no class-level capacity.";
    } else if (input.capacity != null) {
      const activeEnrollments = await prisma.enrollment.count({
        where: { classId, endsOn: null },
      });
      if (input.capacity < activeEnrollments) {
        fields.capacity = `Capacity cannot be less than current active enrollment count (${activeEnrollments}).`;
      } else {
        data.capacity = input.capacity;
      }
    } else {
      data.capacity = null;
    }
  }

  if (input.status !== undefined) {
    validateStatusTransition(existing.status, input.status, data);
  }

  if (Object.keys(fields).length > 0) {
    throw new ClassError(400, "VALIDATION_ERROR", "Invalid input.", fields);
  }

  if (Object.keys(data).length === 0) {
    throw new ClassError(400, "VALIDATION_ERROR", "No changes provided.");
  }

  return prisma.class.update({ where: { id: classId }, data });
}

function validateStatusTransition(current: ClassStatus, target: ClassStatus, data: Record<string, unknown>): void {
  const allowed: Record<ClassStatus, ClassStatus[]> = {
    DRAFT: [ClassStatus.PUBLISHED],
    PUBLISHED: [ClassStatus.DRAFT, ClassStatus.ARCHIVED],
    COMPLETED: [ClassStatus.ARCHIVED],
    ARCHIVED: [],
  };

  if (!allowed[current].includes(target)) {
    throw new ClassError(409, "INVALID_STATE", `Cannot transition from ${current} to ${target}.`);
  }

  data.status = target;
  if (target === ClassStatus.PUBLISHED) data.publishedAt = new Date();
  if (target === ClassStatus.ARCHIVED) data.archivedAt = new Date();
}

export async function archiveClass(tutorId: string, classId: string) {
  const existing = await prisma.class.findFirst({ where: { id: classId, tutorId } });
  if (!existing) throw new ClassError(404, "NOT_FOUND", "Class not found.");
  if (existing.status === ClassStatus.ARCHIVED) return existing;

  if (existing.status !== ClassStatus.PUBLISHED && existing.status !== ClassStatus.COMPLETED) {
    throw new ClassError(409, "INVALID_STATE", `Cannot archive a class in ${existing.status} status. Publish it first or transition to a valid state.`);
  }

  return prisma.class.update({
    where: { id: classId },
    data: { status: ClassStatus.ARCHIVED, archivedAt: new Date() },
  });
}

export async function getClass(tutorId: string, classId: string) {
  const cls = await prisma.class.findFirst({ where: { id: classId, tutorId } });
  if (!cls) throw new ClassError(404, "NOT_FOUND", "Class not found.");
  return cls;
}

export async function listClasses(tutorId: string, status?: ClassStatus) {
  return prisma.class.findMany({
    where: { tutorId, ...(status ? { status } : {}) },
    orderBy: [{ updatedAt: "desc" }],
  });
}

export async function canEditField(tutorId: string, classId: string, field: string): Promise<boolean> {
  const existing = await prisma.class.findFirst({ where: { id: classId, tutorId } });
  if (!existing) return false;

  if (["classType", "tuitionPolicy"].includes(field)) {
    return !(await hasHistory(classId));
  }

  return true;
}

export function serializeClass(cls: {
  id: string; tutorId: string; name: string; subject: string | null;
  classType: ClassType; tuitionPolicy: TuitionPolicy; tuitionAmount: bigint;
  capacity: number | null; plannedSessionCount: number | null;
  status: ClassStatus; publishedAt: Date | null; archivedAt: Date | null;
  createdAt: Date; updatedAt: Date;
}) {
  return {
    id: cls.id,
    tutorId: cls.tutorId,
    name: cls.name,
    subject: cls.subject,
    classType: cls.classType,
    tuitionPolicy: cls.tuitionPolicy,
    tuitionAmount: Number(cls.tuitionAmount),
    capacity: cls.capacity,
    totalSessions: cls.plannedSessionCount,
    status: cls.status,
    publishedAt: cls.publishedAt,
    archivedAt: cls.archivedAt,
    createdAt: cls.createdAt,
    updatedAt: cls.updatedAt,
  };
}
