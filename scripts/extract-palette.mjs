// Extrahiert die dominanten Farben aus Logo und Profilbild (k-means im CIELAB-Raum)
// und gleicht sie mit der Cover-Palette ab. Ausgabe: design/palette-extraction.json
//
//   node scripts/extract-palette.mjs
import { createHash } from "node:crypto";
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const BRAND_DIR = "content/brand";
const OUT_FILE = "design/palette-extraction.json";

const COVER_PALETTE = {
  bone: "#E5DDCB",
  oxide: "#1A1714",
  bronze: "#926E3E",
  terra: "#9E4630",
  verdigris: "#3E7C6F",
  acid: "#78A000",
  acid_hot: "#B2FF00",
};

// --- Farbraum ---------------------------------------------------------------
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const fLab = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
const fLabInv = (t) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));
const WHITE = [0.95047, 1, 1.08883];

function rgbToLab([r, g, b]) {
  const [R, G, B] = [r, g, b].map((v) => toLinear(v / 255));
  const x = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / WHITE[0];
  const y = (0.2126729 * R + 0.7151522 * G + 0.072175 * B) / WHITE[1];
  const z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / WHITE[2];
  const [fx, fy, fz] = [fLab(x), fLab(y), fLab(z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function labToRgb([L, a, b]) {
  const fy = (L + 16) / 116;
  const [x, y, z] = [fLabInv(fy + a / 500) * WHITE[0], fLabInv(fy) * WHITE[1], fLabInv(fy - b / 200) * WHITE[2]];
  const R = 3.2404542 * x - 1.5371385 * y - 0.4985314 * z;
  const G = -0.969266 * x + 1.8760108 * y + 0.041556 * z;
  const B = 0.0556434 * x - 0.2040259 * y + 1.0572252 * z;
  return [R, G, B].map((v) => Math.round(Math.min(1, Math.max(0, fromLinear(v))) * 255));
}

const hex = (rgb) => "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const dist2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
const chroma = ([, a, b]) => Math.hypot(a, b);

// --- k-means++ mit festem Seed (reproduzierbar) -----------------------------
function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function kmeans(points, k, iterations = 40) {
  const rand = mulberry32(2000);
  const centers = [points[Math.floor(rand() * points.length)]];
  while (centers.length < k) {
    const d = points.map((p) => Math.min(...centers.map((c) => dist2(p, c))));
    let r = rand() * d.reduce((s, v) => s + v, 0);
    let i = 0;
    while ((r -= d[i]) > 0 && i < points.length - 1) i++;
    centers.push(points[i]);
  }
  let assign = new Int32Array(points.length);
  for (let it = 0; it < iterations; it++) {
    assign = Int32Array.from(points, (p) => {
      let best = 0;
      for (let c = 1; c < k; c++) if (dist2(p, centers[c]) < dist2(p, centers[best])) best = c;
      return best;
    });
    for (let c = 0; c < k; c++) {
      const members = points.filter((_, i) => assign[i] === c);
      if (members.length) centers[c] = [0, 1, 2].map((j) => members.reduce((s, m) => s + m[j], 0) / members.length);
    }
  }
  const counts = new Array(k).fill(0);
  for (const a of assign) counts[a]++;
  return centers
    .map((c, i) => ({ lab: c.map((v) => +v.toFixed(1)), hex: hex(labToRgb(c)), share: counts[i] / points.length }))
    .filter((c) => c.share > 0)
    .sort((a, b) => b.share - a.share);
}

function nearestCover(lab) {
  return Object.entries(COVER_PALETTE)
    .map(([name, h]) => ({ name, hex: h, deltaE76: +Math.sqrt(dist2(lab, rgbToLab(hexToRgb(h)))).toFixed(1) }))
    .sort((a, b) => a.deltaE76 - b.deltaE76)[0];
}

// --- Eingaben ---------------------------------------------------------------
const files = (await readdir(BRAND_DIR))
  .filter((f) => /^(logo|profilbild)\.(png|jpe?g|webp)$/i.test(f))
  .sort();
if (!files.length) throw new Error(`Keine Rasterdatei logo.* oder profilbild.* in ${BRAND_DIR}`);

const seen = new Map();
const points = [];
for (const f of files) {
  const buf = await readFile(path.join(BRAND_DIR, f));
  const digest = createHash("sha256").update(buf).digest("hex");
  if (seen.has(digest)) {
    console.log(`${f}: identisch mit ${seen.get(digest)}, nur einmal gezählt`);
    continue;
  }
  seen.set(digest, f);
  // Auf 256 px verkleinert reicht für die Farbverteilung; transparente Pixel zählen nicht
  const { data, info } = await sharp(buf).resize(256, 256, { fit: "inside" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < info.width * info.height; i++) {
    if (data[i * 4 + 3] < 250) continue;
    points.push(rgbToLab([data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]));
  }
}

// Durchgang 1: alle Pixel. Durchgang 2: nur farbige Pixel (Chroma ≥ 20), damit kleine
// Akzente wie das Säuregrün nicht neben dem dominanten Schwarz untergehen.
const CHROMA_MIN = 20;
const colourful = points.filter((p) => chroma(p) >= CHROMA_MIN);
const describe = (clusters) => clusters.map((c) => ({ ...c, share: +(c.share * 100).toFixed(2), chroma: +chroma(c.lab).toFixed(1), nearestCover: nearestCover(c.lab) }));
const result = {
  sources: [...seen.values()],
  pixels: points.length,
  dominant: describe(kmeans(points, 8)),
  colourful: { chromaMin: CHROMA_MIN, pixelShare: +((colourful.length / points.length) * 100).toFixed(2), clusters: describe(kmeans(colourful, 6)) },
};

await mkdir(path.dirname(OUT_FILE), { recursive: true });
await writeFile(OUT_FILE, JSON.stringify(result, null, 2) + "\n");

const row = (c) => `${c.hex}  ${String(c.share).padStart(6)} %  C*=${String(c.chroma).padStart(5)}  nächste Cover-Farbe: ${c.nearestCover.name} (ΔE76 ${c.nearestCover.deltaE76})`;
console.log(`\nQuellen: ${result.sources.join(", ")} · ${result.pixels} Pixel`);
console.log("\nDominante Farben (alle Pixel, k=8):");
result.dominant.forEach((c) => console.log("  " + row(c)));
console.log(`\nFarbige Pixel (Chroma ≥ ${CHROMA_MIN}, ${result.colourful.pixelShare} % der Fläche, k=6):`);
result.colourful.clusters.forEach((c) => console.log("  " + row(c)));
console.log(`\n→ ${OUT_FILE}`);
