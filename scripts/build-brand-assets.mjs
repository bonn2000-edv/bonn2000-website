// Erzeugt Favicon, App-Icons und Open-Graph-Bild aus content/brand/logo.png (Farben aus den Tokens).
// Die Dateien liegen danach in src/app/ (Next.js-Metadaten-Konvention) und werden committet.
//   npm run brand-assets
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const LOGO = "content/brand/logo.png";
const OUT = "src/app";
const NIGHT = "#0b0a08"; // --night
const BRONZE = "#7a6744"; // --bronze

const logoAt = (size) => sharp(LOGO).resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
const compact = (buf) => sharp(buf).png({ palette: true, quality: 90, compressionLevel: 9 }).toBuffer();

// App-Icons: Medaille auf transparentem Grund (Apple-Icon auf Nachtgrund, da iOS Transparenz schwarz füllt)
await writeFile(`${OUT}/icon.png`, await compact(await logoAt(256)));
await writeFile(
  `${OUT}/apple-icon.png`,
  await sharp({ create: { width: 180, height: 180, channels: 4, background: NIGHT } })
    .composite([{ input: await logoAt(164), gravity: "center" }])
    .png({ palette: true, quality: 90, compressionLevel: 9 })
    .toBuffer(),
);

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
await writeFile(`${OUT}/favicon.ico`, Buffer.concat([header, ...pngs]));

// Open-Graph-Bild 1200×630: Nachtgrund, Doppelrahmen wie auf den Covern, Vermessungszeichen, Medaille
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
  .toFile(`${OUT}/opengraph-image.png`);

// Logo als Rasterbild für die Seite: Die SVG mit ihren Weichzeichnern ist teuer zu zeichnen (LCP)
export const LOGO_WIDTHS = [192, 320, 480, 640, 960];
await mkdir("public/brand", { recursive: true });
for (const w of LOGO_WIDTHS) {
  const base = sharp(LOGO).resize(w, w);
  await base.clone().webp({ quality: 86, alphaQuality: 90 }).toFile(`public/brand/logo-${w}.webp`);
  await base.clone().avif({ quality: 60 }).toFile(`public/brand/logo-${w}.avif`);
}

console.log("brand-assets: icon.png, apple-icon.png, favicon.ico, opengraph-image.png → src/app/; logo-*.webp/avif → public/brand/");
