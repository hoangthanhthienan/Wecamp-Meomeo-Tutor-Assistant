export type Theme = "light" | "dark";

/** Only an explicit choice from the theme switch is stored here. */
const STORAGE_KEY = "meodesk-theme-choice";
/** Older builds saved the system theme here on every load, so it is not a real choice. */
const LEGACY_KEY = "meodesk-theme";

/** Light by default, whatever the system or browser prefers; dark only if the user picked it. */
export function getStoredTheme(): Theme {
  try {
    localStorage.removeItem(LEGACY_KEY);
    return localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    // Storage can be unavailable (private mode).
    return "light";
  }
}

/** Shows a theme without remembering it. */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}

/** Remembers a theme the user picked with the theme switch. */
export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors; the theme still applies for this session.
  }
}
