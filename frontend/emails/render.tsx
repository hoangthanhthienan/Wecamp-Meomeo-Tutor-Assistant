import { mkdir, writeFile } from "node:fs/promises";
import { renderToStaticMarkup } from "react-dom/server";
import { ConfirmationEmail, RecoveryEmail } from "./auth-email";

const output = new URL("./generated/", import.meta.url);
await mkdir(output, { recursive: true });
for (const [name, element] of [
  ["confirmation", <ConfirmationEmail />],
  ["recovery", <RecoveryEmail />],
] as const) {
  await writeFile(new URL(`${name}.html`, output), `<!doctype html>\n${renderToStaticMarkup(element)}\n`, "utf8");
}
