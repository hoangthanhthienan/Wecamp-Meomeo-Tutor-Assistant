// Mock invitations, kept in localStorage so a link still works when it is opened
// in another tab. When the backend is ready, replace the bodies of these functions
// with API calls. Token creation, hashing and expiry checks belong to the backend.

export type InvitationInput = {
  // The invitation belongs to the student profile (as in the schema design), so accepting
  // it links every class the student is enrolled in with this tutor.
  studentId: string;
  studentName: string;
  /** Names of the classes the link covers, shown to the student so they can check them. */
  classNames: string[];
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
  /** ISO timestamp, set once the link has been emailed to the student. */
  emailedAt?: string;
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

/** How the latest invitation for a student looks to the tutor. */
export type InviteState = "none" | "pending" | "expired" | "correction-requested";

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
 * Whether the student is linked to an account, the usable invitation, if any,
 * and the latest invitation the student sent back for correction, if it is still unanswered.
 */
export async function getInvitationStatus(
  studentId: string,
): Promise<{ linked: boolean; pending: Invitation | null; correction: Invitation | null }> {
  const forStudent = read().filter((i) => i.studentId === studentId);
  return {
    linked: forStudent.some((i) => i.status === "accepted"),
    pending: forStudent.find((i) => i.status === "pending" && !isExpired(i)) ?? null,
    correction: forStudent.findLast((i) => i.status === "correction-requested") ?? null,
  };
}

/** For the enrollment list: whether the student is linked, and the state of the latest invite. */
export async function getInviteSummary(
  studentId: string,
): Promise<{ linked: boolean; state: InviteState }> {
  const forStudent = read().filter((i) => i.studentId === studentId);
  let state: InviteState = "none";
  for (const i of forStudent) {
    if (i.status === "revoked" || i.status === "accepted") continue;
    // Later invitations replace earlier ones.
    state = i.status === "correction-requested" ? "correction-requested" : isExpired(i) ? "expired" : "pending";
  }
  return { linked: forStudent.some((i) => i.status === "accepted"), state };
}

/** Creates a new invitation. Older pending links for the same student stop working. */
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

/**
 * Emails the invite link to the recipient. Mock: the backend has no mail endpoint yet.
 * Replace the body with the API call that sends the invitation email.
 */
export async function sendInvitationEmail(token: string): Promise<Invitation> {
  const invitations = read();
  const invitation = invitations.find((i) => i.token === token);
  if (!invitation) throw new Error("Invitation not found.");
  const sent = { ...invitation, emailedAt: new Date().toISOString() };
  write(invitations.map((i) => (i.token === token ? sent : i)));
  return sent;
}
