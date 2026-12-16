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
  status: "pending" | "accepted" | "revoked";
  /** ISO timestamp */
  expiresAt: string;
};

/** What the person opening an invitation link should see. */
export type InvitationState = "valid" | "not-found" | "expired" | "revoked" | "accepted" | "already-linked";

const STORAGE_KEY = "meodesk.mock.invitations";
const VALID_DAYS = 7;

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

/** Whether the student is linked to an account, and the usable invitation for this class, if any. */
export async function getInvitationStatus(
  studentId: string,
  classId: string,
): Promise<{ linked: boolean; pending: Invitation | null }> {
  const forStudent = read().filter((i) => i.studentId === studentId);
  return {
    linked: forStudent.some((i) => i.status === "accepted"),
    pending:
      forStudent.find((i) => i.classId === classId && i.status === "pending" && !isExpired(i)) ?? null,
  };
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
    status: "pending",
    expiresAt: new Date(Date.now() + VALID_DAYS * 24 * 60 * 60 * 1000).toISOString(),
  };
  write([
    ...invitations.map((i) =>
      i.studentId === input.studentId && i.classId === input.classId && i.status === "pending"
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
