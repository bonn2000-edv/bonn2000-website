// Macht die Seite hörend: rechnet aus den Master-Dateien der Stücke „Audio-Karten“, nach denen sich Meer, Siegel und
// Figuren exakt zur Musik bewegen. Der Browser darf den Ton des SoundCloud-Players nicht abhören; diese Karten
// sind der einzige Weg zu echter Reaktion auf den Klang. Ohne Karte schlägt die Seite nach dem Tempo (bpm) oder wogt ruhig.
//
//   1. Master ablegen, z. B. ../masters/cicada.wav (der Ordner masters/ wird nie eingecheckt)
//   2. in ../content/tracks.json beim Stück eintragen:  "master": "masters/cicada.wav"
//   3. npm run audio   (braucht ffmpeg: brew install ffmpeg), danach node build.mjs
//
// Ergebnis je Stück: assets/audio/<slug>.json mit der Energie in drei Bändern je 40 ms (Bass bis 150 Hz, Mitten bis
// 2 kHz, Höhen darüber, je 0–255) und den Zeitpunkten der Kicks in ms.
import { spawnSync } from "node:child_process";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const SITE = path.resolve(import.meta.dirname, "..");
const ROOT = path.resolve(SITE, "..");
const OUT = path.join(SITE, "assets/audio");
const FRAME_MS = 40;
const HOP_MS = 10; // feineres Raster für die Kick-Erkennung
const RATE = 22050;
const RANGE_DB = 36; // Dynamikumfang unterhalb des 99,5-%-Pegels

function decode(file) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", String(RATE), "-f", "f32le", "-"], { maxBuffer: 1 << 30 });
  if (r.error) throw new Error("ffmpeg fehlt (brew install ffmpeg)");
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr.toString().trim()}`);
  return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.byteLength / 4);
}

// Filter: RBJ-Biquads, je zweifach hintereinander = 24 dB/Oktave
function biquad(type, f0) {
  const w = (2 * Math.PI * f0) / RATE;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * Math.SQRT1_2);
  const a0 = 1 + alpha;
  const b = type === "lp" ? [(1 - cos) / 2, 1 - cos, (1 - cos) / 2] : [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2];
  return { b0: b[0] / a0, b1: b[1] / a0, b2: b[2] / a0, a1: (-2 * cos) / a0, a2: (1 - alpha) / a0 };
}
function filter(samples, stages) {
  let x = samples;
  for (const { b0, b1, b2, a1, a2 } of stages) {
    const y = new Float32Array(x.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x[i]; y2 = y1; y1 = v;
      y[i] = v;
    }
    x = y;
  }
  return x;
}
function rms(signal, frameLen, hopLen = frameLen) {
  const out = new Float64Array(Math.max(0, Math.floor((signal.length - frameLen) / hopLen) + 1));
  for (let f = 0; f < out.length; f++) {
    let sum = 0;
    for (let i = f * hopLen; i < f * hopLen + frameLen; i++) sum += signal[i] * signal[i];
    out[f] = Math.sqrt(sum / frameLen);
  }
  return out;
}
const percentile = (values, p) => Float64Array.from(values).sort()[Math.min(values.length - 1, Math.floor(p * values.length))] ?? 0;

/** Pegel in dB relativ zum 99,5-%-Pegel, linear auf 0–255 über RANGE_DB, als base64 */
function band(levels) {
  const peakDb = 20 * Math.log10(percentile(levels, 0.995) + 1e-9);
  return Buffer.from(levels.map((v) => Math.round(Math.min(1, Math.max(0, (20 * Math.log10(v + 1e-9) - (peakDb - RANGE_DB)) / RANGE_DB)) * 255))).toString("base64");
}

/** Kicks: Anstieg der Bass-Hüllkurve über einem gleitenden Schwellwert, Mindestabstand 100 ms.
    hopMs: wahrer Abstand zweier Werte in ms (221 Abtastwerte sind 10,023 ms, nicht 10: sonst liefen die Kicks dem Stück davon) */
function kicks(bass, hopMs) {
  const n = bass.length;
  const peak = percentile(bass, 0.995) || 1;
  const flux = new Float64Array(n);
  for (let i = 1; i < n; i++) flux[i] = Math.max(0, bass[i] - bass[i - 1]) / peak;
  const win = Math.round(500 / hopMs);
  const out = [];
  let last = -Infinity;
  for (let i = 2; i < n - 2; i++) {
    let mean = 0;
    const from = Math.max(0, i - win);
    const to = Math.min(n - 1, i + win);
    for (let j = from; j <= to; j++) mean += flux[j];
    mean /= to - from + 1;
    const isPeak = flux[i] >= flux[i - 1] && flux[i] >= flux[i + 1] && flux[i] >= flux[i - 2] && flux[i] >= flux[i + 2];
    const loud = bass[i + 2] > 0.25 * peak; // kurz nach dem Anstieg muss echte Bass-Energie da sein
    if (isPeak && loud && flux[i] > 1.8 * mean + 0.02 && i * hopMs - last >= 100) out.push(Math.round((last = i * hopMs)));
  }
  return out;
}

const tracks = JSON.parse(await readFile(path.join(ROOT, "content/tracks.json"), "utf8")).filter((t) => t.master);
if (!tracks.length) {
  console.log('audio: kein Stück mit "master" in content/tracks.json, nichts zu tun');
  process.exit(0);
}
await mkdir(OUT, { recursive: true });
const lp = (f) => biquad("lp", f);
const hp = (f) => biquad("hp", f);
for (const t of tracks) {
  const file = path.resolve(ROOT, t.master);
  if (!(await access(file).then(() => true, () => false))) {
    console.warn(`audio: ${t.master} fehlt, ${t.slug} übersprungen`);
    continue;
  }
  const samples = decode(file);
  const frame = Math.round((RATE * FRAME_MS) / 1000);
  const hop = Math.round((RATE * HOP_MS) / 1000);
  const bass = filter(samples, [hp(20), lp(150), lp(150)]);
  const map = {
    frameMs: FRAME_MS,
    bass: band(rms(bass, frame)),
    mid: band(rms(filter(samples, [hp(150), hp(150), lp(2000), lp(2000)]), frame)),
    high: band(rms(filter(samples, [hp(2000), hp(2000)]), frame)),
    kicks: kicks(rms(bass, hop * 2, hop), (hop * 1000) / RATE),
  };
  const json = JSON.stringify(map);
  await writeFile(path.join(OUT, `${t.slug}.json`), `${json}\n`);
  console.log(`audio: ${t.slug} · ${(samples.length / RATE).toFixed(1)} s · ${map.kicks.length} Kicks · ${(json.length / 1024).toFixed(1)} KB`);
}
