// Prüft alle Text-/Hintergrund-Paare der Tokens gegen WCAG AA.
//   npm run check:contrast
import { readFile } from "node:fs/promises";
import { checkContrast, parseRootTokens } from "../src/lib/tokens.ts";

const css = await readFile(new URL("../src/app/globals.css", import.meta.url), "utf8");
const results = checkContrast(parseRootTokens(css));

for (const r of results) {
  const pair = `--${r.fg} auf --${r.bg}`.padEnd(30);
  const ratio = `${r.ratio.toFixed(2)}:1`.padStart(8);
  console.log(`${r.pass ? "ok  " : "FEHL"} ${pair} ${r.fgHex} / ${r.bgHex} ${ratio}  (min ${r.min}:1, ${r.use})`);
}
const failed = results.filter((r) => !r.pass);
console.log(failed.length ? `\n${failed.length} Paar(e) unter WCAG AA` : `\nAlle ${results.length} Paare erfüllen WCAG AA`);
process.exit(failed.length ? 1 : 0);
