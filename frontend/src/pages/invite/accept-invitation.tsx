import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { Banner, Button, TextField } from "../../components/ui";
import {
  acceptInvitation,
  openInvitation,
  requestCorrection,
  type Invitation,
  type InvitationState,
} from "../../features/students/invitation-service";

const PROBLEMS: Record<
  Exclude<InvitationState, "valid" | "accepted" | "correction-requested">,
  { title: string; body: string }
> = {
  "not-found": {
    title: "Invitation not found",
    body: "Check that you opened the full link, or ask your tutor to send it again.",
  },
  expired: {
    title: "This invitation has expired",
    body: "Ask your tutor to send you a new link.",
  },
  revoked: {
    title: "This link was replaced",
    body: "Your tutor created a newer invitation. Use the latest link they sent you.",
  },
  "already-linked": {
    title: "This profile is already linked",
    body: "An account is already connected to this student profile. Contact your tutor if that wasn't you.",
  },
};

const MAX_NOTE = 500;

export function AcceptInvitationPage() {
  const { token = "" } = useParams();
  const [state, setState] = useState<InvitationState | "loading" | "error">("loading");
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string>();

  useEffect(() => {
    openInvitation(token)
      .then((result) => {
        setInvitation(result.invitation);
        setState(result.state);
      })
      .catch(() => setState("error"));
  }, [token]);

  // TODO(WM-26): require sign-in first and link the invitation to the signed-in account.
  async function accept() {
    setSaving(true);
    setSaveFailed(false);
    try {
      setState(await acceptInvitation(token));
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  }

  async function sendCorrection() {
    const text = note.trim();
    if (!text) {
      setNoteError("Tell your tutor what needs fixing.");
      return;
    }
    if (text.length > MAX_NOTE) {
      setNoteError(`Use ${MAX_NOTE} characters or fewer.`);
      return;
    }
    setSaving(true);
    setSaveFailed(false);
    try {
      setState(await requestCorrection(token, text));
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  }

  if (state === "loading") return <p>Loading invitation…</p>;

  if (state === "error") {
    return (
      <Banner tone="danger" title="Could not load the invitation">
        Refresh the page to try again.
      </Banner>
    );
  }

  if (state === "accepted") {
    return (
      <Banner tone="success" title="You're in">
        This invitation has been accepted. You are linked to {invitation?.classNames.join(", ")}.
      </Banner>
    );
  }

  if (state === "correction-requested") {
    return (
      <Banner tone="success" title="Your tutor has been asked to fix this">
        Your tutor will update the details and send you a new link. This link no longer works.
      </Banner>
    );
  }

  if (state !== "valid") {
    return (
      <Banner tone="warning" title={PROBLEMS[state].title}>
        {PROBLEMS[state].body}
      </Banner>
    );
  }

  return (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      <h1 className="heading">Connect to {invitation?.tutorName}</h1>
      <p>
        Your tutor invited you to connect to the student profile of{" "}
        <strong>{invitation?.studentName}</strong>. Accept only if this is you and these are the
        classes you expect.
      </p>
      <dl style={{ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "var(--space-2) var(--space-4)", margin: 0 }}>
        <dt>{invitation && invitation.classNames.length === 1 ? "Class" : "Classes"}</dt>
        <dd style={{ margin: 0 }}>{invitation?.classNames.join(", ")}</dd>
        <dt>Tutor</dt>
        <dd style={{ margin: 0 }}>{invitation?.tutorName}</dd>
        <dt>Student profile</dt>
        <dd style={{ margin: 0 }}>{invitation?.studentName}</dd>
      </dl>
      {saveFailed && (
        <Banner tone="danger" title={correcting ? "Could not send" : "Could not accept"}>
          Check your connection and try again.
        </Banner>
      )}
      {correcting ? (
        <>
          <TextField
            label="What needs to be fixed? *"
            hint="For example: a class is missing, or this is not my profile."
            multiline
            value={note}
            error={noteError}
            onChange={(event) => {
              setNote(event.target.value);
              setNoteError(undefined);
            }}
          />
          <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
            <Button loading={saving} onClick={sendCorrection}>
              Send to tutor
            </Button>
            <Button variant="secondary" onClick={() => setCorrecting(false)}>
              Back
            </Button>
          </div>
        </>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
          <Button loading={saving} onClick={accept}>
            Accept invitation
          </Button>
          <Button variant="secondary" onClick={() => setCorrecting(true)}>
            Request correction
          </Button>
        </div>
      )}
    </div>
  );
}
