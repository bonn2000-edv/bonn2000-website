// Erzeugt aus den Cover-Originalen in content/ die Web-Varianten in public/covers/
// (WebP und AVIF in 320/640/960 px). Die Originale bleiben unverändert.
//   npm run covers   (läuft automatisch vor dev und build)
import { access, mkdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const CONTENT_DIR = process.env.CONTENT_DIR ?? "content";
const OUT_DIR = process.env.COVERS_OUT_DIR ?? "public/covers";
const WIDTHS = [320, 640, 960]; // wie COVER_WIDTHS in src/lib/content.ts
const MIN_SOURCE = 1500;

const exists = (f) => access(f).then(() => true, () => false);
const tracksFile = path.join(CONTENT_DIR, "tracks.json");
if (!(await exists(tracksFile))) {
  console.log("covers: keine content/tracks.json, nichts zu tun");
  process.exit(0);
}

const tracks = JSON.parse(await readFile(tracksFile, "utf8"));
await mkdir(OUT_DIR, { recursive: true });
let written = 0;

for (const t of tracks) {
  if (!t.cover) {
    console.warn(`covers: ${t.slug} hat kein cover, die Seite zeigt einen Platzhalter`);
    continue;
  }
  const src = path.join(CONTENT_DIR, t.cover);
  if (!(await exists(src))) {
    console.warn(`covers: ${src} fehlt, die Seite zeigt einen Platzhalter`);
    continue;
  }
  const srcTime = (await stat(src)).mtimeMs;
  const meta = await sharp(src).metadata();
  if (Math.min(meta.width, meta.height) < MIN_SOURCE) {
    console.warn(`covers: ${src} ist ${meta.width}×${meta.height} px, gewünscht sind mindestens ${MIN_SOURCE} px`);
  }
  for (const w of WIDTHS) {
    for (const [ext, encode] of [["webp", (s) => s.webp({ quality: 82 })], ["avif", (s) => s.avif({ quality: 55 })]]) {
      const out = path.join(OUT_DIR, `${t.slug}-${w}.${ext}`);
      if ((await exists(out)) && (await stat(out)).mtimeMs >= srcTime) continue;
      await encode(sharp(src).resize(w, w, { fit: "cover" })).toFile(out);
      written++;
    }
  }
}
console.log(`covers: ${written} Datei(en) geschrieben nach ${OUT_DIR}`);
