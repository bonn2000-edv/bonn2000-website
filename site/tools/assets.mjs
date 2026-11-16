// Erzeugt alles, was build.mjs in die index.html einbettet: Maskenschnitte, Vektor-Sprite, Cover, Fotos.
// Einmalig bzw. nach Änderungen an content/ ausführen:  npm run assets
// Die Ergebnisse in assets/ werden committet; der eigentliche Build braucht danach keine Abhängigkeit.
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SITE = path.resolve(import.meta.dirname, "..");
const CONTENT = path.resolve(SITE, "../content");
const OUT = path.join(SITE, "assets");
const VB = 1012.34; // viewBox-Kante von content/brand/logo.svg
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

/** Koordinaten auf eine Nachkommastelle: spart rund 15 % im eingebetteten Sprite, unsichtbar bei 1012er viewBox */
const round = (d) => d.replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n) * 10) / 10));

async function brand() {
  const svg = await readFile(path.join(CONTENT, "brand/logo.svg"), "utf8");
  const pick = (re, what) => {
    const m = svg.match(re);
    if (!m) throw new Error(`logo.svg: ${what} nicht gefunden – Aufbau der Datei hat sich geändert`);
    return m[1];
  };
  const defs = pick(/<defs>([\s\S]*?)<\/defs>/, "defs");
  const transform = pick(/<g transform="(matrix\([^"]+\))">\s*<g clip-path/, "Masken-Transformation");
  const halfL = pick(/(<g clip-path="url\(#clipL\)">[\s\S]*?)<g clip-path="url\(#clipR\)">/, "linke Maske");
  const halfR = pick(/(<g clip-path="url\(#clipR\)">[\s\S]*?)<g fill="#0d0c0b"/, "rechte Maske");
  const eyes = pick(/<g fill="#0d0c0b" fill-rule="evenodd">([\s\S]*?)<\/g>/, "Augen");
  const lines = pick(/<g fill="#20180e" fill-rule="evenodd">([\s\S]*?)<\/g>/, "Nase und Mund");
  const lettering = pick(/<path fill="#ac996e" fill-rule="evenodd" d="([^"]+)"/, "Schriftzug");
  const bar = svg.match(/<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)" height="[\d.]+" fill="#0b0a08"\/>/);
  if (!bar) throw new Error("logo.svg: Mittelsteg nicht gefunden");
  const barLeft = Number(bar[1]);
  const barRight = barLeft + Number(bar[2]);

  // --- Rasterschnitte: beide Hälften mit Schattierung, ohne Ring und Mittelsteg. Die Augen sind dunkel gefüllt:
  //     wandern die Hälften im Hero über das Meer, scheint es nicht durch die Schlitze ---
  const PX = 1700;
  const k = PX / VB;
  const maskOnly = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB} ${VB}" width="${PX}" height="${PX}">
<defs>${defs}</defs>
<g transform="${transform}">${halfL}${halfR}<g fill="#20180e" fill-rule="evenodd">${lines}</g><g fill="#0b0a08" fill-rule="evenodd">${eyes}</g></g></svg>`;
  const full = await sharp(Buffer.from(maskOnly)).png().toBuffer();
  const { info } = await sharp(full).trim().toBuffer({ resolveWithObject: true });
  const top = -info.trimOffsetTop;
  const left = -info.trimOffsetLeft;
  const cuts = {
    aurum: { left, width: Math.floor(barLeft * k) - left },
    argentum: { left: Math.ceil(barRight * k), width: left + info.width - Math.ceil(barRight * k) },
  };
  await mkdir(path.join(OUT, "brand"), { recursive: true });
  for (const [name, c] of Object.entries(cuts)) {
    const file = path.join(OUT, "brand", `mask-${name}.avif`);
    const out = await sharp(full).extract({ left: c.left, top, width: c.width, height: info.height }).avif({ quality: 58, effort: 7 }).toFile(file);
    console.log(`brand/mask-${name}.avif  ${out.width}×${out.height}  ${kb(out.size)}`);
    // kleine Fassung für das Schlusssiegel (dort höchstens 215 px hoch)
    await sharp(file).resize({ height: 430 }).avif({ quality: 55, effort: 7 }).toFile(path.join(OUT, "brand", `mask-${name}-s.avif`));
    // und winzig für die Leiste oben (dort 30 px hoch): die Wortmarke steht zwischen den beiden Hälften
    await sharp(file).resize({ height: 96 }).avif({ quality: 60, effort: 7 }).toFile(path.join(OUT, "brand", `mask-${name}-xs.avif`));
  }

  // --- Foto der echten Maske (freigestellt in content/brand/maske-foto.png): die linke Gesichtshälfte, leicht aufgehellt ---
  const photo = sharp(path.join(CONTENT, "brand/maske-foto.png"));
  const { width: pw, height: ph } = await photo.metadata();
  // der Schnitt läuft durch die Nasenmitte: sie liegt bei 49 % der Bildbreite (zwischen den Nasenlöchern gemessen)
  const half = Math.round(pw * 0.49);
  // Das Foto ist von oben auf die liegende, gewölbte Maske gemacht: die Wangen laufen nach hinten weg und das Gesicht
  // wirkt schmaler als getragen. Deshalb wird es in der Breite gestreckt (Wunsch der Band: rund ein Viertel).
  const STRETCH = 1.25;
  const veraH = 1300;
  const vera = await photo
    .extract({ left: 0, top: 0, width: half, height: ph })
    .resize({ width: Math.round((half * veraH * STRETCH) / ph), height: veraH, fit: "fill" })
    .modulate({ brightness: 1.18, saturation: 1.15 })
    .linear(1.12, -8)
    .avif({ quality: 52, effort: 7 })
    .toFile(path.join(OUT, "brand", "persona-vera.avif"));
  console.log(`brand/persona-vera.avif  ${vera.width}×${vera.height}  ${kb(vera.size)}`);

  // --- Vektor-Sprite: der Siegelring ohne Masken (Ring, Punkte, Schriftzug). Farben setzt styles.css über die Klassen ---
  const ring = [...svg.matchAll(/<circle cx="506\.17" cy="506\.17" r="([\d.]+)" fill="none"/g)].map((m) => Number(m[1]));
  if (ring.length !== 2) throw new Error("logo.svg: Ringe nicht gefunden");
  const dots = (fill) => round(pick(new RegExp(`<g fill="${fill}">((?:<circle[^>]+/>)+)</g>`), `Punkte ${fill}`));
  const sprite = `<svg xmlns="http://www.w3.org/2000/svg" class="sprite" width="0" height="0" aria-hidden="true"><symbol id="sigillum" viewBox="0 0 ${VB} ${VB}"><circle class="s-ring" cx="506.2" cy="506.2" r="${ring[0]}"/><circle class="s-fine" cx="506.2" cy="506.2" r="${ring[1]}"/><g class="s-small">${dots("#7a7366")}</g><g class="s-dot">${dots("#a5b142")}</g><path class="s-text" fill-rule="evenodd" d="${round(lettering)}"/></symbol></svg>`;
  await writeFile(path.join(OUT, "brand", "sprite.svg"), sprite);
  console.log(`brand/sprite.svg  ${kb(Buffer.byteLength(sprite))}`);
}

/** Cover: Originale aus content/covers/ (JPEG oder PNG, Dateiname = Slug) → quadratische AVIFs */
async function covers() {
  const dir = path.join(CONTENT, "covers");
  const files = (await readdir(dir)).filter((f) => /\.(jpe?g|png)$/i.test(f));
  if (!files.length) throw new Error("content/covers/ ist leer");
  await mkdir(path.join(OUT, "covers"), { recursive: true });
  let total = 0;
  for (const f of files) {
    const out = await sharp(path.join(dir, f))
      .resize(720, 720, { fit: "cover", withoutEnlargement: true })
      .avif({ quality: 46, effort: 7 })
      .toFile(path.join(OUT, "covers", `${path.parse(f).name}.avif`));
    total += out.size;
  }
  console.log(`covers/  ${files.length} Dateien, zusammen ${kb(total)}`);
}

/** Fotos der Heimat: Originale aus content/photos/, Auswahl und Quellen in photos.json. Eine Behandlung für alle: grau, warm getönt, abgedunkelt */
async function photos() {
  const list = JSON.parse(await readFile(path.join(SITE, "photos.json"), "utf8"));
  await mkdir(path.join(OUT, "photos"), { recursive: true });
  for (const p of list) {
    const out = await sharp(path.join(CONTENT, "photos", p.source))
      .resize(1400, 1200, { fit: "cover", position: p.crop ?? "centre" })
      .modulate({ saturation: 0 })
      .tint("#d3c9b3")
      .linear((p.contrast ?? 1) * (p.tone ?? 0.6), -128 * ((p.contrast ?? 1) - 1) * (p.tone ?? 0.6))
      .avif({ quality: 46, effort: 7 })
      .toFile(path.join(OUT, "photos", p.file));
    console.log(`photos/${p.file}  ${kb(out.size)}`);
  }
}

/** Favicon, Homescreen-Symbol und Vorschaubild beim Teilen, aus content/brand/logo.png. build.mjs kopiert sie nach dist/. */
async function icons() {
  const LOGO = path.join(CONTENT, "brand/logo.png");
  const NIGHT = "#0b0a08"; // --night
  const BRONZE = "#7a6744"; // --bronze
  const dir = path.join(OUT, "static");
  await mkdir(dir, { recursive: true });
  const logoAt = (size) => sharp(LOGO).resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();

  // Homescreen-Symbol auf Nachtgrund (iOS füllt Transparenz schwarz)
  await sharp({ create: { width: 180, height: 180, channels: 4, background: NIGHT } })
    .composite([{ input: await logoAt(164), gravity: "center" }])
    .png({ palette: true, quality: 90, compressionLevel: 9 })
    .toFile(path.join(dir, "apple-touch-icon.png"));

  // favicon.ico mit eingebetteten PNGs (16, 32, 48 px)
  const sizes = [16, 32, 48];
  const pngs = await Promise.all(sizes.map(logoAt));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // Typ: Icon
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  sizes.forEach((s, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(s, e);
    header.writeUInt8(s, e + 1);
    header.writeUInt16LE(1, e + 4); // Farbebenen
    header.writeUInt16LE(32, e + 6); // Bit pro Pixel
    header.writeUInt32LE(pngs[i].length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += pngs[i].length;
  });
  await writeFile(path.join(dir, "favicon.ico"), Buffer.concat([header, ...pngs]));

  // Vorschaubild 1200×630: Nachtgrund, Doppelrahmen wie auf den Covern, Vermessungszeichen, das Siegel
  const W = 1200;
  const H = 630;
  const mark = (x, y) => `<g transform="translate(${x} ${y})" stroke="${BRONZE}" fill="none" stroke-width="1.5" opacity="0.7"><circle r="9"/><path d="M0 -22v13M0 9v13M-22 0h13M9 0h13"/></g>`;
  const frame = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect x="28" y="28" width="${W - 56}" height="${H - 56}" fill="none" stroke="${BRONZE}" stroke-width="3"/>
  <rect x="40" y="40" width="${W - 80}" height="${H - 80}" fill="none" stroke="${BRONZE}" stroke-width="1"/>
  ${mark(84, 84)}${mark(W - 84, 84)}${mark(84, H - 84)}${mark(W - 84, H - 84)}
</svg>`;
  await sharp({ create: { width: W, height: H, channels: 4, background: NIGHT } })
    .composite([
      { input: Buffer.from(frame), top: 0, left: 0 },
      { input: await logoAt(470), gravity: "center" },
    ])
    .png({ compressionLevel: 9 })
    .toFile(path.join(dir, "og.png"));
  console.log("static/  favicon.ico, apple-touch-icon.png, og.png");
}

const jobs = { brand, covers, photos, icons };
const wanted = process.argv.slice(2);
for (const name of wanted.length ? wanted : Object.keys(jobs)) {
  if (!jobs[name]) throw new Error(`Unbekannter Schritt „${name}“. Möglich: ${Object.keys(jobs).join(", ")}`);
  await jobs[name]();
}
