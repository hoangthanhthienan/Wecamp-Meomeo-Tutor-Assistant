// Mock invitations, kept in localStorage so a link still works when it is opened
// in another tab. When the backend is ready, replace the bodies of these functions
// with API calls. Token creation, hashing and expiry checks belong to the backend.

export type InvitationInput = {
  // Both ids are kept: the use case ties an invitation to a class, while the
  // schema design ties it to the student profile.
  studentId: string;
  classId: string;
  studentName: string;
  className: string;
  recipientEmail: string;
};

export type Invitation = InvitationInput & {
  token: string;
  /** Shown to the student so they can check who invited them. */
  tutorName: string;
  status: "pending" | "accepted" | "revoked" | "correction-requested";
  /** What the student says is wrong, set when status is "correction-requested". */
  correctionNote?: string;
  /** ISO timestamp */
  expiresAt: string;
};

/** What the person opening an invitation link should see. */
export type InvitationState =
  | "valid"
  | "not-found"
  | "expired"
  | "revoked"
  | "accepted"
  | "already-linked"
  | "correction-requested";

/** How the latest invitation for one class looks to the tutor. */
export type ClassInviteState = "none" | "pending" | "expired" | "correction-requested";

const STORAGE_KEY = "meodesk.mock.invitations";
const VALID_DAYS = 7;
// Stands in for the signed-in tutor until sign-in exists (WM-26).
const MOCK_TUTOR_NAME = "Gia sư Quinn";

function read(): Invitation[] {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as Invitation[];
}

function write(invitations: Invitation[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(invitations));
}

function isExpired(invitation: Invitation): boolean {
  return new Date(invitation.expiresAt).getTime() <= Date.now();
}

export function invitationUrl(invitation: Invitation): string {
  return `${window.location.origin}/invite/${invitation.token}`;
}

/**
 * Whether the student is linked to an account, the usable invitation for this class, if any,
 * and the latest invitation the student sent back for correction, if it is still unanswered.
 */
export async function getInvitationStatus(
  studentId: string,
  classId: string,
): Promise<{ linked: boolean; pending: Invitation | null; correction: Invitation | null }> {
  const forStudent = read().filter((i) => i.studentId === studentId);
  const forClass = forStudent.filter((i) => i.classId === classId);
  return {
    linked: forStudent.some((i) => i.status === "accepted"),
    pending: forClass.find((i) => i.status === "pending" && !isExpired(i)) ?? null,
    correction: forClass.findLast((i) => i.status === "correction-requested") ?? null,
  };
}

/** For the enrollment list: whether the student is linked, and the invite state of each class. */
export async function getInviteSummary(
  studentId: string,
): Promise<{ linked: boolean; byClass: Record<string, ClassInviteState> }> {
  const forStudent = read().filter((i) => i.studentId === studentId);
  const byClass: Record<string, ClassInviteState> = {};
  for (const i of forStudent) {
    if (i.status === "revoked" || i.status === "accepted") continue;
    // Later invitations replace earlier ones for the same class.
    byClass[i.classId] =
      i.status === "correction-requested" ? "correction-requested" : isExpired(i) ? "expired" : "pending";
  }
  return { linked: forStudent.some((i) => i.status === "accepted"), byClass };
}

/** Creates a new invitation. Older pending links for the same student and class stop working. */
export async function createInvitation(input: InvitationInput): Promise<Invitation> {
  const invitations = read();
  if (invitations.some((i) => i.studentId === input.studentId && i.status === "accepted")) {
    throw new Error("Student is already linked to an account.");
  }

  const invitation: Invitation = {
    ...input,
    token: crypto.randomUUID(),
    tutorName: MOCK_TUTOR_NAME,
    status: "pending",
    expiresAt: new Date(Date.now() + VALID_DAYS * 24 * 60 * 60 * 1000).toISOString(),
  };
  write([
    ...invitations.map((i) =>
      i.studentId === input.studentId &&
        i.classId === input.classId &&
        (i.status === "pending" || i.status === "correction-requested")
        ? { ...i, status: "revoked" as const }
        : i,
    ),
    invitation,
  ]);
  return invitation;
}

export async function openInvitation(
  token: string,
): Promise<{ state: InvitationState; invitation: Invitation | null }> {
  const invitations = read();
  const invitation = invitations.find((i) => i.token === token) ?? null;
  if (!invitation) return { state: "not-found", invitation };
  if (invitation.status !== "pending") return { state: invitation.status, invitation };
  if (invitations.some((i) => i.studentId === invitation.studentId && i.status === "accepted")) {
    return { state: "already-linked", invitation };
  }
  if (isExpired(invitation)) return { state: "expired", invitation };
  return { state: "valid", invitation };
}

/** Validity is checked again here: the link may have changed since the page was opened. */
export async function acceptInvitation(token: string): Promise<InvitationState> {
  const { state } = await openInvitation(token);
  if (state !== "valid") return state;
  write(read().map((i) => (i.token === token ? { ...i, status: "accepted" as const } : i)));
  return "accepted";
}

/** The student flags a problem (wrong class, wrong person) instead of accepting. */
export async function requestCorrection(token: string, note: string): Promise<InvitationState> {
  const { state } = await openInvitation(token);
  if (state !== "valid") return state;
  write(
    read().map((i) =>
      i.token === token ? { ...i, status: "correction-requested" as const, correctionNote: note } : i,
    ),
  );
  return "correction-requested";
}
