import { readFileSync } from "node:fs";

// Read the app's light-theme tokens at build time. Emails need literal inline
// colors because email clients do not consistently support CSS variables.
const css = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");
function color(name: string) {
  const value = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]+)\\s*;`).exec(css)?.[1];
  if (!value) throw new Error(`Missing email color token: ${name}`);
  return value;
}
export const theme = {
  paper: color("paper"), surface: color("surface"), ink: color("ink"),
  muted: color("ink-muted"), line: color("line"), accent: color("accent-strong"),
  soft: color("accent-soft"), yellow: color("pop-yellow"),
};
