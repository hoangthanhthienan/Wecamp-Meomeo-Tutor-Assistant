import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { Banner, Button } from "../../components/ui";
import {
  acceptInvitation,
  openInvitation,
  type Invitation,
  type InvitationState,
} from "../../features/students/invitation-service";

const PROBLEMS: Record<
  Exclude<InvitationState, "valid" | "accepted">,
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

export function AcceptInvitationPage() {
  const { token = "" } = useParams();
  const [state, setState] = useState<InvitationState | "loading" | "error">("loading");
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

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
        This invitation for {invitation?.className} has been accepted.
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
      <h1 className="heading">Join {invitation?.className}</h1>
      <p>
        Your tutor invited you to connect to the student profile of{" "}
        <strong>{invitation?.studentName}</strong>. Accept only if this is you and this is the class
        you expect.
      </p>
      {saveFailed && (
        <Banner tone="danger" title="Could not accept">
          Check your connection and try again.
        </Banner>
      )}
      <Button loading={saving} onClick={accept}>
        Accept invitation
      </Button>
    </div>
  );
}
