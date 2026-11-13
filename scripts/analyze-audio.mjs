// Offline-Analyse der Master-Dateien zu Audio-Maps für die Hero-Szene.
// Pro Stück mit "master" in content/tracks.json: Energie in drei Bändern je 40-ms-Frame
// (Bass 20–150 Hz, Mitten 150–2000 Hz, Höhen > 2000 Hz), pro Stück auf 0–255 normiert,
// dazu Kick-Onsets als Zeitstempel. Ausgabe: public/audio-maps/<slug>.json
//
//   npm run analyze-audio
//
// WAV wird direkt gelesen; andere Formate (MP3, FLAC, …) dekodiert ffmpeg (brew install ffmpeg).
import { spawnSync } from "node:child_process";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const CONTENT_DIR = process.env.CONTENT_DIR ?? "content";
const ROOT_DIR = process.env.MASTERS_ROOT ?? ".";
const OUT_DIR = process.env.AUDIO_MAPS_OUT_DIR ?? "public/audio-maps";
const FRAME_MS = 40;
const HOP_MS = 10; // feineres Raster für die Kick-Erkennung
const SAMPLE_RATE = 22050; // Ziel beim Dekodieren mit ffmpeg
const RANGE_DB = 36; // Dynamikumfang der Normierung unterhalb des 99,5-%-Pegels

const exists = (f) => access(f).then(() => true, () => false);

// --- Dekodieren ----------------------------------------------------------------------------
function readWav(buf) {
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") throw new Error("keine RIFF/WAVE-Datei");
  let fmt = null;
  let data = null;
  for (let o = 12; o + 8 <= buf.length; ) {
    const id = buf.toString("ascii", o, o + 4);
    const size = buf.readUInt32LE(o + 4);
    if (id === "fmt ") {
      let format = buf.readUInt16LE(o + 8);
      // WAVE_FORMAT_EXTENSIBLE: eigentliches Format steht am Anfang der SubFormat-GUID
      if (format === 0xfffe && size >= 40) format = buf.readUInt16LE(o + 8 + 24);
      fmt = { format, channels: buf.readUInt16LE(o + 10), rate: buf.readUInt32LE(o + 12), bits: buf.readUInt16LE(o + 22) };
    }
    if (id === "data") data = buf.subarray(o + 8, o + 8 + size);
    o += 8 + size + (size % 2);
  }
  if (!fmt || !data) throw new Error("WAV ohne fmt- oder data-Block");
  if (fmt.format !== 1 && fmt.format !== 3) throw new Error(`WAV-Format ${fmt.format} wird nicht unterstützt (nur PCM und Float)`);
  const isFloat = fmt.format === 3;
  const bytes = fmt.bits / 8;
  const frames = Math.floor(data.length / (bytes * fmt.channels));
  const read = isFloat
    ? (o) => (bytes === 8 ? data.readDoubleLE(o) : data.readFloatLE(o))
    : bytes === 2
      ? (o) => data.readInt16LE(o) / 32768
      : bytes === 3
        ? (o) => data.readIntLE(o, 3) / 8388608
        : bytes === 4
          ? (o) => data.readInt32LE(o) / 2147483648
          : (o) => (data.readUInt8(o) - 128) / 128;
  const mono = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let sum = 0;
    for (let c = 0; c < fmt.channels; c++) sum += read((i * fmt.channels + c) * bytes);
    mono[i] = sum / fmt.channels;
  }
  return { samples: mono, rate: fmt.rate };
}

function hasFfmpeg() {
  return !spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).error;
}

function decodeWithFfmpeg(file) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", String(SAMPLE_RATE), "-f", "f32le", "-"], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr.toString().trim()}`);
  return { samples: new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.byteLength / 4), rate: SAMPLE_RATE };
}

async function decode(file) {
  if (hasFfmpeg()) return decodeWithFfmpeg(file);
  if (/\.wav$/i.test(file)) return readWav(await readFile(file));
  throw new Error(`${file}: Für dieses Format wird ffmpeg gebraucht (brew install ffmpeg). WAV-Dateien gehen auch ohne.`);
}

// --- Filter (RBJ-Biquads, je zweifach kaskadiert = 24 dB/Oktave) ---------------------------
function biquad(type, f0, rate) {
  const w = (2 * Math.PI * f0) / rate;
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

function rmsFrames(signal, frameLen, hopLen = frameLen) {
  const n = Math.floor((signal.length - frameLen) / hopLen) + 1;
  const out = new Float64Array(Math.max(0, n));
  for (let f = 0; f < n; f++) {
    let sum = 0;
    const start = f * hopLen;
    for (let i = start; i < start + frameLen; i++) sum += signal[i] * signal[i];
    out[f] = Math.sqrt(sum / frameLen);
  }
  return out;
}

function percentile(values, p) {
  const sorted = Float64Array.from(values).sort();
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? 0;
}

/** Pegel in dB relativ zum 99,5-%-Pegel, linear auf 0–255 über RANGE_DB */
function normalize(rms) {
  const peakDb = 20 * Math.log10(percentile(rms, 0.995) + 1e-9);
  const out = new Uint8Array(rms.length);
  for (let i = 0; i < rms.length; i++) {
    const db = 20 * Math.log10(rms[i] + 1e-9);
    out[i] = Math.round(Math.min(1, Math.max(0, (db - (peakDb - RANGE_DB)) / RANGE_DB)) * 255);
  }
  return out;
}

/** Kick-Onsets: Anstieg der Bass-Hüllkurve über einem gleitenden Schwellwert, Mindestabstand 100 ms */
function detectKicks(bassHop) {
  const n = bassHop.length;
  const peak = percentile(bassHop, 0.995) || 1;
  const flux = new Float64Array(n);
  for (let i = 1; i < n; i++) flux[i] = Math.max(0, bassHop[i] - bassHop[i - 1]) / peak;
  const win = Math.round(500 / HOP_MS);
  const kicks = [];
  let last = -Infinity;
  for (let i = 2; i < n - 2; i++) {
    let mean = 0;
    let count = 0;
    for (let j = Math.max(0, i - win); j <= Math.min(n - 1, i + win); j++) { mean += flux[j]; count++; }
    mean /= count;
    const isPeak = flux[i] >= flux[i - 1] && flux[i] >= flux[i + 1] && flux[i] >= flux[i - 2] && flux[i] >= flux[i + 2];
    const loudEnough = bassHop[i + 2] > 0.25 * peak; // kurz nach dem Anstieg muss echte Bass-Energie da sein
    const t = i * HOP_MS;
    if (isPeak && loudEnough && flux[i] > 1.8 * mean + 0.02 && t - last >= 100) {
      kicks.push(t);
      last = t;
    }
  }
  return kicks;
}

// --- Ablauf ---------------------------------------------------------------------------------
const tracksFile = path.join(CONTENT_DIR, "tracks.json");
if (!(await exists(tracksFile))) {
  console.log("audio: keine content/tracks.json, nichts zu tun");
  process.exit(0);
}
const tracks = JSON.parse(await readFile(tracksFile, "utf8")).filter((t) => t.master);
if (!tracks.length) {
  console.log("audio: kein Stück mit \"master\" in tracks.json, nichts zu tun");
  process.exit(0);
}
await mkdir(OUT_DIR, { recursive: true });

for (const t of tracks) {
  const file = path.join(ROOT_DIR, t.master);
  if (!(await exists(file))) {
    console.warn(`audio: ${file} fehlt, ${t.slug} übersprungen`);
    continue;
  }
  const { samples, rate } = await decode(file);
  const lp = (f) => biquad("lp", f, rate);
  const hp = (f) => biquad("hp", f, rate);
  const bass = filter(samples, [hp(20), lp(150), lp(150)]);
  const mid = filter(samples, [hp(150), hp(150), lp(2000), lp(2000)]);
  const high = filter(samples, [hp(2000), hp(2000)]);
  const frameLen = Math.round((rate * FRAME_MS) / 1000);
  const hopLen = Math.round((rate * HOP_MS) / 1000);
  const map = {
    v: 1,
    slug: t.slug,
    frameMs: FRAME_MS,
    durationMs: Math.round((samples.length / rate) * 1000),
    bass: Buffer.from(normalize(rmsFrames(bass, frameLen))).toString("base64"),
    mid: Buffer.from(normalize(rmsFrames(mid, frameLen))).toString("base64"),
    high: Buffer.from(normalize(rmsFrames(high, frameLen))).toString("base64"),
    kicks: detectKicks(rmsFrames(bass, hopLen * 2, hopLen)),
  };
  const json = JSON.stringify(map);
  await writeFile(path.join(OUT_DIR, `${t.slug}.json`), json + "\n");
  const kb = (json.length / 1024).toFixed(1);
  console.log(`audio: ${t.slug} · ${(map.durationMs / 1000).toFixed(1)} s · ${map.kicks.length} Kicks · ${kb} KB${json.length > 60 * 1024 ? " (über dem Ziel von 60 KB)" : ""}`);
}
