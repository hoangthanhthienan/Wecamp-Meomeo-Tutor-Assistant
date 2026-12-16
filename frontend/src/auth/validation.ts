export function validateRegistration(fullName: string, password: string, confirmation: string): string {
  if (!fullName.trim() || fullName.trim().length > 100) return "Enter a full name of at most 100 characters.";
  if (password.length < 8) return "Use a password with at least 8 characters.";
  if (password !== confirmation) return "Passwords do not match.";
  return "";
}
