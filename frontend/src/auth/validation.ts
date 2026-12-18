export const PASSWORD_REQUIREMENTS = "At least 8 characters, including an uppercase letter, a lowercase letter, a number, and a special character.";

export function validateEmail(email: string): string {
  const value = email.trim();
  return value.length <= 254 && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(value)
    ? "" : "Enter a complete email address, such as name@example.com.";
}

export function validatePassword(password: string): string {
  const missing: string[] = [];
  if (password.length < 8) missing.push("at least 8 characters");
  if (!/[A-Z]/.test(password)) missing.push("an uppercase letter");
  if (!/[a-z]/.test(password)) missing.push("a lowercase letter");
  if (!/[0-9]/.test(password)) missing.push("a number");
  if (!/[\p{P}\p{S}]/u.test(password)) missing.push("a special character (such as !, @, or #)");
  return missing.length ? `Password needs: ${missing.join(", ")}.` : "";
}

export function validateRegistration(fullName: string, password: string, confirmation: string): string {
  if (!fullName.trim() || fullName.trim().length > 100) return "Enter a full name of at most 100 characters.";
  const passwordError = validatePassword(password);
  if (passwordError) return passwordError;
  if (password !== confirmation) return "Passwords do not match.";
  return "";
}
