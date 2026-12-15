import { Button } from "../../components/ui/button";
import { TextField } from "../../components/ui/text-field";

export function SignInPage() {
  return (
    <form
      className="sign-in-form"
      onSubmit={(event) => event.preventDefault()}
      style={{ display: "grid", gap: "var(--space-4)" }}
    >
      <h1 className="heading">Sign in</h1>
      <TextField label="Email" type="email" autoComplete="email" />
      <TextField label="Password" type="password" autoComplete="current-password" />
      <Button type="submit">Sign in</Button>
    </form>
  );
}
