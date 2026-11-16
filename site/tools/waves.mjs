// Holt zu jedem Stück die Wellenform, die SoundCloud für seinen eigenen Player bereithält: 1800 Pegelwerte über die
// Länge des Stücks. Die Seite zeichnet daraus die Wellenform der Player-Leiste und liest an ihr ab, wie laut das Stück
// an der laufenden Stelle ist. Einmalig je Stück, beim Bauen: Besucher laden dafür nichts von SoundCloud.
//   npm run waves            holt, was noch fehlt
//   npm run waves -- --neu   holt alles neu (z. B. nach einem neuen Upload desselben Stücks)
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const SITE = path.resolve(import.meta.dirname, "..");
const OUT = path.join(SITE, "assets/waves");
const fresh = process.argv.includes("--neu");
const tracks = JSON.parse(await readFile(path.resolve(SITE, "../content/tracks.json"), "utf8"));
await mkdir(OUT, { recursive: true });

const get = async (url) => {
  const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (site build)" } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
};

let failed = 0;
for (const t of tracks) {
  const file = path.join(OUT, `${t.slug}.json`);
  if (!fresh && (await stat(file).catch(() => null))) continue;
  try {
    // Die Adresse der Wellenform steht in den Daten der öffentlichen Seite des Stücks
    const page = await get(t.soundcloudUrl);
    const url = /"waveform_url":"(https:\/\/wave\.sndcdn\.com\/[\w-]+\.json)"/.exec(page)?.[1];
    if (!url) throw new Error("keine Wellenform auf der Seite des Stücks gefunden");
    const { samples } = JSON.parse(await get(url));
    if (!Array.isArray(samples) || samples.length < 100) throw new Error("Wellenform leer oder in unbekanntem Format");
    const top = Math.max(...samples) || 1;
    // ein Byte je Wert, das lauteste ist 255
    const pegel = Buffer.from(samples.map((s) => Math.round((Math.max(0, s) / top) * 255))).toString("base64");
    await writeFile(file, `${JSON.stringify({ quelle: url, werte: samples.length, pegel })}\n`);
    console.log(`${t.slug}: ${samples.length} Werte`);
  } catch (error) {
    failed++;
    console.error(`${t.slug}: ${error.message}`);
  }
}
if (failed) {
  console.error(`\n${failed} Stück(e) ohne Wellenform. Die Seite zeigt dort eine schlichte Linie.`);
  process.exitCode = 1;
}
