// Baut dist/index.html: eine einzige Datei mit eingebettetem CSS, Skript, Schriften und Bildern.
// Keine Abhängigkeiten.  Aufruf:  node build.mjs            (Platzhalter [[FEHLT: …]] werden gemeldet)
//                                 node build.mjs --strict   (bricht bei Platzhaltern ab: vor dem Livegang)
import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const SITE = import.meta.dirname;
const CONTENT = path.resolve(SITE, "../content");
const DIST = path.join(SITE, "dist");
const read = (...p) => readFile(path.join(...p), "utf8");

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fail = (msg) => {
  throw new Error(msg);
};

/** Text im Stil der Cover-Inschriften: Versalien, U→V, J→I, Interpunkte zwischen Wörtern und an Wort-Zahl-Grenzen */
const toInscription = (text) =>
  text
    .trim()
    .toLocaleUpperCase("de-DE")
    .replace(/U/g, "V")
    .replace(/J/g, "I")
    .replace(/\s*·\s*|\s+/g, "·")
    .replace(/(\p{L})(?=\p{N})|(\p{N})(?=\p{L})/gu, "$1$2·");
/** Jahreszahl in römischen Ziffern (ANNO-Zeile) */
const toRoman = (n) => {
  let out = "";
  for (const [value, glyph] of [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]) {
    out += glyph.repeat(Math.floor(n / value));
    n %= value;
  }
  return out;
};
// Selbsttest: bricht den Build ab, falls die Inschrift-Regeln je kaputtgehen
if (toInscription("Puer Cum Fistula") !== "PVER·CVM·FISTVLA" || toInscription("Bonn 2000") !== "BONN·2000" || toRoman(2026) !== "MMXXVI") fail("Inschrift-Selbsttest fehlgeschlagen");

// ---------- Inhalte ----------------------------------------------------------------------------
const config = JSON.parse(await read(SITE, "site.config.json"));
if (!/^https:\/\/[^/]+$/.test(config.url)) fail("site.config.json: url muss https://domain ohne Schrägstrich am Ende sein");
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(config.email)) fail("site.config.json: email ist keine E-Mail-Adresse");

const MONTHS = {
  de: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

/** content/tracks.json, geprüft: ein falscher Eintrag bricht den Build ab, statt eine kaputte Seite zu liefern */
const allTracks = JSON.parse(await read(CONTENT, "tracks.json")).map((t, i) => {
  const where = `content/tracks.json, Eintrag ${i + 1}`;
  if (typeof t.slug !== "string" || !/^[a-z0-9-]+$/.test(t.slug)) fail(`${where}: slug fehlt oder enthält andere Zeichen als a–z, 0–9, -`);
  if (typeof t.titel !== "string" || !t.titel.trim()) fail(`${where}: titel fehlt`);
  if (typeof t.soundcloudUrl !== "string" || !t.soundcloudUrl.startsWith("https://soundcloud.com/")) fail(`${where}: soundcloudUrl muss mit https://soundcloud.com/ beginnen`);
  if (typeof t.datum !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(t.datum)) fail(`${where}: datum fehlt (JJJJ-MM-TT)`);
  if (!Number.isInteger(t.dauer) || t.dauer <= 0) fail(`${where}: dauer fehlt (Sekunden)`);
  if (t.bpm !== undefined && !Number.isFinite(t.bpm)) fail(`${where}: bpm muss eine Zahl sein`);
  if (t.soundcloudId !== undefined && !Number.isInteger(t.soundcloudId)) fail(`${where}: soundcloudId muss eine ganze Zahl sein`);
  if (t.drop !== undefined && !(Number.isFinite(t.drop) && t.drop > 0 && t.drop < t.dauer)) fail(`${where}: drop muss eine Stelle im Stück sein (Sekunden)`);
  const month = Number(t.datum.slice(5, 7)) - 1;
  if (!(month in MONTHS.de)) fail(`${where}: datum hat keinen gültigen Monat`);
  return { ...t, titel: t.titel.trim(), month, year: Number(t.datum.slice(0, 4)), length: `${Math.floor(t.dauer / 60)}:${String(t.dauer % 60).padStart(2, "0")}` };
});
// "versteckt": true nimmt ein Stück von der Seite, ohne seine Angaben zu verlieren
const tracks = allTracks.filter((t) => !t.versteckt);
if (!tracks.length) fail("content/tracks.json: kein sichtbares Stück");

/** Wellenform eines Stücks (npm run waves holt sie einmalig von SoundCloud): daraus die Form für die Player-Leiste
    (600 Werte, 0–255) und die Stellen, an denen das Stück nach einer leisen Strecke wieder einsetzt („von-bis“ in
    Sekunden: von dort an baut die Seite Spannung auf, an der zweiten Stelle entlädt sie sich). */
async function waveOf(t) {
  let peaks;
  try {
    peaks = [...Buffer.from(JSON.parse(await read(SITE, "assets/waves", `${t.slug}.json`)).pegel, "base64")];
  } catch {
    return null; // keine Wellenform geholt: die Leiste zeigt gleich hohe Striche, die Seite kennt keine leisen Strecken
  }
  // Techno ist dicht gemastert: fast alles liegt nahe am Höchstwert. Gemessen wird deshalb zwischen dem leisen Rand
  // (5 %) und dem lauten (95 %) des Stücks selbst; so treten Breaks und Einsätze hervor.
  if (peaks.length < 100) return null; // leer oder verstümmelt: wie ohne Wellenform
  const sorted = [...peaks].sort((a, b) => a - b);
  const hi = sorted[Math.floor(0.95 * (peaks.length - 1))];
  // Ein Stück ohne leisen Rand (durchgehend gleich laut) wird von null an gemessen: sonst gälte alles als leise
  const edge = sorted[Math.floor(0.05 * (peaks.length - 1))];
  const lo = hi - edge < 8 ? 0 : edge;
  const rel = peaks.map((v) => Math.min(1, Math.max(0, (v - lo) / Math.max(1, hi - lo))));
  const mean = (list) => list.reduce((a, b) => a + b, 0) / (list.length || 1);
  // Die Form für die Leiste reicht bis zum lautesten Wert: so erreichen nur die Spitzen die volle Höhe
  const POINTS = 600;
  const top = sorted.at(-1);
  const shape = Array.from({ length: POINTS }, (_, i) => {
    const from = Math.floor((i * peaks.length) / POINTS);
    const part = peaks.slice(from, Math.max(from + 1, Math.floor(((i + 1) * peaks.length) / POINTS))); // nie leer, auch bei wenigen Werten
    return Math.round(255 * Math.min(1, Math.max(0, (mean(part) - lo) / Math.max(1, top - lo))));
  });
  const perSec = rel.length / t.dauer;
  const smooth = rel.map((_, i) => mean(rel.slice(Math.max(0, i - 2), i + 3)));
  const rises = [];
  let quiet = true; // der Anfang zählt als leise Strecke: der erste Einsatz ist auch einer
  let quietFrom = 0;
  smooth.forEach((v, i) => {
    if (v < 0.6 && !quiet) {
      quiet = true;
      quietFrom = i;
    } else if (v > 0.85 && quiet && mean(smooth.slice(i, i + Math.round(2 * perSec))) > 0.8) {
      quiet = false;
      if ((i - quietFrom) / perSec < 9) return; // zu kurz für einen Break: nur große Einsätze bekommen ihren Auftritt
      let at = i;
      while (at > i - 4 && at > 0 && rel[at - 1] > 0.85) at--; // die Glättung hinkt nach: zurück zum ersten lauten Wert
      rises.push(`${Math.max(0, quietFrom / perSec - 2, at / perSec - 13).toFixed(1)}-${(at / perSec).toFixed(1)}`);
    }
  });
  return { shape: Buffer.from(shape).toString("base64"), rises: rises.join(",") };
}
const waves = new Map(await Promise.all(tracks.map(async (t) => [t.slug, await waveOf(t)])));
// Audio-Karten (npm run audio): nur wo eine liegt, lädt die Seite sie beim Abspielen nach
const audioMaps = new Set((await readdir(path.join(SITE, "assets/audio")).catch(() => [])).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)));

/** Sehr kleiner Markdown-Umfang für content/texte: Absätze, Zeilenumbrüche, „## “-Überschriften */
const prose = (md, heading = "h3") =>
  md
    .trim()
    .split(/\n{2,}/)
    .map((block) => (block.startsWith("## ") ? `<${heading}>${esc(block.slice(3))}</${heading}>` : `<p>${esc(block).replace(/\n/g, "<br>")}</p>`))
    .join("\n")
    .replace(/\[\[FEHLT: ([^\]]+)\]\]/g, '<mark class="fehlt">[[FEHLT: $1]]</mark>');

// ---------- Einbetten --------------------------------------------------------------------------
const MIME = { ".avif": "image/avif", ".woff2": "font/woff2", ".png": "image/png", ".svg": "image/svg+xml" };
const dataUri = async (rel) => {
  const type = MIME[path.extname(rel)] ?? fail(`@asset/${rel}: Dateityp nicht vorgesehen`);
  return `data:${type};base64,${(await readFile(path.join(SITE, "assets", rel))).toString("base64")}`;
};
/** Ersetzt jedes @asset/pfad durch eine data:-URI (Schriften im CSS, Bilder im HTML) */
async function embedAssets(text) {
  const refs = [...new Set(text.match(/@asset\/[\w./-]+/g) ?? [])];
  const uris = new Map(await Promise.all(refs.map(async (ref) => [ref, await dataUri(ref.slice(7))])));
  return text.replace(/@asset\/[\w./-]+/g, (ref) => uris.get(ref));
}
const sha256 = (s) => `'sha256-${createHash("sha256").update(s).digest("base64")}'`;

// ---------- Bausteine --------------------------------------------------------------------------
const insc = (text) => `<span aria-hidden="true">${esc(toInscription(text))}</span><span class="sr">${esc(text)}</span>`;

const allBpm = tracks.every((t) => t.bpm !== undefined);

// Der Satz unter dem Verzeichnis spricht über ein bestimmtes Stück. Er trägt in data-about, worauf er sich stützt;
// ändert sich das Stück (ausgeblendet, anderes Tempo, anderer Drop), bricht der Build ab, statt Falsches zu veröffentlichen.
for (const [, about] of (await read(SITE, "src/index.html")).matchAll(/data-about="([^"]+)"/g)) {
  const newest = tracks[0];
  const is = `${newest.slug} · ${newest.bpm} BPM · ${newest.drop ? `${Math.floor(newest.drop / 60)}:${String(newest.drop % 60).padStart(2, "0")}` : "–"}`;
  if (about !== is) fail(`src/index.html: Der Satz mit data-about="${about}" passt nicht mehr zum neuesten Stück (${is}). Satz und data-about anpassen.`);
}
const trackRows = tracks
  .map((t, i) => {
    const isNew = i === 0;
    const nb = "\u00a0"; // geschütztes Leerzeichen: „152 BPM“ und „November 2026“ brechen nicht um
    // Das Tempo steht nur in der Zeile, wenn es für alle Stücke bekannt ist: sonst sähen die Zeilen lückenhaft aus
    const when = (months) => `${isNew ? (months === MONTHS.de ? "Neu · " : "New · ") : ""}${months[t.month]}${nb}${t.year} · ${t.length}${allBpm ? ` · ${t.bpm}${nb}BPM` : ""}`;
    return `<li class="opus${isNew ? " is-active" : ""}" data-title="${esc(t.titel)}"${t.soundcloudId ? ` data-sc="${t.soundcloudId}"` : ""}${t.bpm ? ` data-bpm="${t.bpm}"` : ""}${t.drop ? ` data-drop="${t.drop}"` : ""}${audioMaps.has(t.slug) ? ` data-map="${t.slug}"` : ""} data-len="${t.dauer}"${waves.get(t.slug) ? ` data-wave="${waves.get(t.slug).shape}" data-rises="${waves.get(t.slug).rises}"` : ""}>
<h3 class="opus-h"><a class="opus-play" href="${esc(t.soundcloudUrl)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8 5v14l11-7z"/><path class="i-pause" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg><span class="opus-title" aria-hidden="true">${esc(toInscription(t.titel)).replaceAll("·", "·<wbr>")}</span><span class="sr" data-en="Listen to ${esc(t.titel)}">${esc(t.titel)} anhören</span></a></h3>
<p class="opus-meta"><span data-en="${when(MONTHS.en)}">${when(MONTHS.de)}</span> <a class="opus-out" href="${esc(t.soundcloudUrl)}" target="_blank" rel="noopener" aria-label="${esc(t.titel)} auf SoundCloud öffnen" data-en-aria-label="Open ${esc(t.titel)} on SoundCloud">SoundCloud ↗</a></p>
</li>`;
  })
  .join("\n");

// Die Cover liegen übereinander auf der Tafel über den Säulen (nicht in den Zeilen): sichtbar ist das gewählte
const coverImgs = tracks
  .map((t, i) => `<img class="opus-cover${i ? "" : " is-active"}" src="@asset/covers/${t.slug}.avif" alt="" width="720" height="720" decoding="async">`)
  .join("\n");

/** Fotos der Heimat: photos.json nennt Datei, Bildunterschrift und Quelle; jede Quelle steht im Kolophon */
const photos = JSON.parse(await read(SITE, "photos.json"));
for (const [i, p] of photos.entries()) {
  for (const key of ["file", "focus", "alt", "altEn", "caption", "captionEn", "title", "creator", "license", "licenseUrl", "page"]) {
    if (typeof p[key] !== "string" || !p[key].trim()) fail(`photos.json, Eintrag ${i + 1}: ${key} fehlt`);
  }
}
// Die Fotos sind der Grund hinter „Sequere“: reine Bilder ohne Text (leerer alt, die Ebene ist aria-hidden).
// Quelle und Lizenz jedes Fotos stehen weiter im Kolophon.
const photoFigures = photos
  .map((p, i) => `<img class="tabula tabula-${i + 1}" src="@asset/photos/${p.file}" alt="" width="1400" height="1200" loading="lazy" decoding="async">`)
  .join("\n");
const photoCredits = photos
  .map((p) => `<span class="credit"><a class="link" href="${esc(p.page)}" target="_blank" rel="noopener">„${esc(p.title)}“</a> <span data-en="by">von</span> ${esc(p.creator)} <span class="nowrap">(<a class="link" href="${esc(p.licenseUrl)}" target="_blank" rel="noopener">${esc(p.license)}</a>, <span data-en="cropped and toned">beschnitten und getönt</span>)</span></span>`)
  .join("\n");

// Strukturierte Daten: nur belegte Angaben
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "MusicGroup",
  name: config.name,
  alternateName: ["Bonn2000", "Bonn 2000"],
  url: `${config.url}/`,
  image: `${config.url}/og.png`,
  logo: `${config.url}/apple-touch-icon.png`,
  description: "Unabhängiges Groove- und Acid-Techno-Duo aus Bonn. Zwei Freunde, eine Obsession: Rhythmus.",
  genre: ["Acid Techno", "Groove Techno", "Techno"],
  foundingLocation: { "@type": "City", name: "Bonn", containedInPlace: { "@type": "Country", name: "Deutschland" } },
  email: `mailto:${config.email}`,
  sameAs: Object.values(config.links),
  track: tracks.map((t) => ({
    "@type": "MusicRecording",
    name: t.titel,
    url: t.soundcloudUrl,
    duration: `PT${Math.floor(t.dauer / 60)}M${t.dauer % 60}S`,
    datePublished: t.datum,
  })),
};

// ---------- Zusammensetzen ---------------------------------------------------------------------
// Bildausschnitt je Foto (photos.json) als Regel statt als style-Attribut, das die CSP verbietet
const photoCss = photos.map((p, i) => `.tabula-${i + 1}{object-position:${p.focus}}`).join("");
if (/[;{}<]/.test(photos.map((p) => p.focus).join(""))) fail("photos.json: focus darf nur Positionsangaben wie „68% 50%“ enthalten");

// Strichfiguren: die Hairline-Engine (vendor/hairline, MIT, unverändert) und je Figur eine Datei in figures/.
// Jede Figur meldet sich mit hairline({ name, tour, mount, … }) an; app.js stellt sie auf die Seite.
const kernel = await read(SITE, "vendor/hairline/kernel.js");
const figureFiles = (await readdir(path.join(SITE, "figures"))).filter((f) => f.endsWith(".js")).sort();
const figures = await Promise.all(figureFiles.map(async (f) => `try{(()=>{\n${await read(SITE, "figures", f)}\n})()}catch(e){console.error(e)}`));
// Das Stylesheet der Engine wird hier erzeugt und mit eingebettet: zur Laufzeit dürfte sie es wegen der CSP nicht anlegen
const hairlineCss = new Function(`${kernel};return HL.css(false)`)();
// Die MIT-Lizenz verlangt, dass ihr Text jede Kopie der Engine begleitet: er steht deshalb vollständig im Skript der
// Seite (die Seite selbst nennt die Engine nicht mehr).
const hairlineLicense = (await read(SITE, "vendor/hairline/LICENSE")).trim();
if (hairlineLicense.includes("*/")) fail("vendor/hairline/LICENSE enthält */ und kann so nicht als Kommentar eingebettet werden");
const figureJs = `/*! Hairline (https://hairline.lucasmarkes.com)\n${hairlineLicense}\n*/\n${kernel}\nconst FIGURAE={};{const hairline=(f)=>{FIGURAE[f.name]=f};\n${figures.join("\n")}\n}`;

/** Punkte des Siegelrings als einzeln ansprechbare Lichter (Lauflicht im Hero), im Uhrzeigersinn ab oben */
const gradus = [...(await read(SITE, "assets/brand/sprite.svg")).matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="(1\.7|4)"\/>/g)]
  .map((m) => ({ x: Number(m[1]), y: Number(m[2]), r: m[3] === "4" ? 7 : 4.5 }))
  .sort((a, b) => Math.atan2(a.x - 506.2, 506.2 - a.y) - Math.atan2(b.x - 506.2, 506.2 - b.y));
if (gradus.length < 12) fail("assets/brand/sprite.svg: Punkte des Siegelrings nicht gefunden");
// atan2 läuft von -180° bis 180°: mit dem ersten Punkt rechts von oben beginnen
const firstRight = gradus.findIndex((g) => g.x >= 506.2);
const ordered = [...gradus.slice(firstRight), ...gradus.slice(0, firstRight)];
const lights = (r) => ordered.filter((g) => g.r === r).map((g) => `<circle class="gradus" cx="${g.x}" cy="${g.y}" r="${g.r}"/>`).join("");
// zwei Gruppen: die kleinen Punkte tragen das Lauflicht, die großen blitzen auf dem Schlag
const gradusSvg = `<g class="gradus-parvi">${lights(4.5)}</g><g class="gradus-magni">${lights(7)}</g>`;

/** Das kleine Siegel der Player-Leiste: Ring, Punkte, die Maske in zwei flachen Hälften. Pausiert stehen die Hälften
    auseinander, dazwischen das Abspiel-Dreieck; läuft es, sind sie geschlossen und tragen das Pause-Zeichen.
    Maße im 100er-Raster. */
const half = '<path d="M48.5 14.5 27 15.3C21 15.6 17.5 18 17 24c-1 6-1 16 .5 25 1.5 6 3.5 9 5.8 13.3l8.4 13.4c2.3 3.8 5.3 6.3 8.3 7.5 3 1.4 6 2 8.5 2.1z"/><path class="seal-eye" d="M23.5 39.2q10.2-4 20.5 0-10.3 3.8-20.5 0z"/>';
// 16 Punkte: mit Takt wandert das Licht einen Punkt je Schlag, eine Runde sind vier Takte; die vier größeren stehen auf der Eins
const sealDots = Array.from({ length: 16 }, (_, i) => `<circle class="seal-dot" cx="${(50 + 42 * Math.sin((i * Math.PI) / 8)).toFixed(1)}" cy="${(50 - 42 * Math.cos((i * Math.PI) / 8)).toFixed(1)}" r="${i % 4 ? 1.9 : 3}"/>`).join("");
const sealSvg = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="seal-ring" cx="50" cy="50" r="48"/>${sealDots}<g transform="translate(16 16) scale(.68)"><g class="seal-half seal-a">${half}</g><g class="seal-half seal-b"><g transform="matrix(-1 0 0 1 100 0)">${half}</g></g></g><path class="seal-pause" d="M45 40v20M55 40v20"/><path class="seal-play" d="M43 38.5v23l18-11.5z"/></svg>`;

const css = (await embedAssets(await read(SITE, "src/styles.css"))) + photoCss + hairlineCss;
const js = [figureJs, await read(SITE, "src/mare.js"), await read(SITE, "src/linea.js"), await read(SITE, "src/app.js")].join("\n");
// Läuft im <head>, vor dem ersten Bild: erst mit dieser Klasse gelten die Ausgangszustände der Bewegung.
// Meldet sich das Hauptskript nicht binnen 2,5 s (langsames Netz, alter Browser), fällt die Klasse wieder weg:
// dann steht alles sichtbar da, nur ohne Bewegung.
// Das frühe Skript: schaltet die Bewegung ein (und nach 2,5 s wieder aus, falls das Hauptskript nicht läuft). Und es lässt
// die Seite nach einem Neuladen oben beginnen: der Browser stellte sonst die alte Bildlauf-Stelle wieder her, und wer im
// Hero ein Stück gescrollt hatte, sähe das Siegel schon mitten im Auseinanderfahren. Sprünge zu #ankern bleiben.
const headJs = 'document.documentElement.className="anim";if("scrollRestoration"in history)history.scrollRestoration="manual";setTimeout(function(){if(!window.B2K)document.documentElement.className=""},2500)';
if (js.includes("</script")) fail("Skript enthält </script: würde das eingebettete Skript beenden");
// Eine überzählige oder fehlende Klammer im Stylesheet verschluckt still die nächste Regel: dann lieber kein Build.
{
  let depth = 0;
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"[^"]*"|'[^']*'/g, "");
  for (const ch of bare) {
    if (ch === "{") depth++;
    else if (ch === "}" && --depth < 0) fail("styles.css: eine schließende Klammer zu viel");
  }
  if (depth) fail(`styles.css: ${depth} Klammer(n) nicht geschlossen`);
}
// Ein Syntaxfehler (etwa ein doppelt vergebener Name) würde das ganze Skript der Seite lahmlegen: dann lieber kein Build.
// new Function liest das Skript nur ein, es führt nichts aus.
try {
  new Function(js);
} catch (error) {
  fail(`Skript der Seite: ${error.message}`);
}

const slots = {
  css,
  js,
  headjs: headJs,
  photos: photoFigures,
  gradus: gradusSvg,
  seal: sealSvg,
  credits: photoCredits,
  addr: esc(config.email).replace("@", '<span class="at">@</span><wbr>'),
  sprite: await read(SITE, "assets/brand/sprite.svg"),
  tracks: trackRows,
  covers: coverImgs,
  impressum: prose(await read(CONTENT, "texte/impressum.md")),
  jsonld: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
  // Nur das eigene Skript und der SoundCloud-Player (nach Einwilligung) dürfen laufen; nichts lädt sonst nach
  csp: [
    "default-src 'none'",
    `script-src ${sha256(headJs)} ${sha256(js)} https://w.soundcloud.com`,
    `style-src ${sha256(css)}`,
    "img-src 'self' data:",
    "connect-src 'self'", // nur für die eigenen Audio-Karten (audio/<slug>.json)
    "font-src data:",
    "frame-src https://w.soundcloud.com",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; "),
};
const values = {
  url: config.url,
  email: config.email,
  hoster: config.hoster,
  year: config.year,
  yearRoman: toRoman(config.year),
  trackCount: tracks.length,
  "newest.title": toInscription(tracks[0].titel),
  "newest.de": `${MONTHS.de[tracks[0].month]} ${tracks[0].year}`,
  "newest.en": `${MONTHS.en[tracks[0].month]} ${tracks[0].year}`,
  ...Object.fromEntries(Object.entries(config.links).map(([k, v]) => [`link.${k}`, v])),
};

let html = await read(SITE, "src/index.html");
// Impressum und Datenschutz (samt dem Link darauf in der Player-Leiste) stehen in src/index.html zwischen
// <!--recht--> und <!--/recht-->. Mit "recht": false in site.config.json lässt der Build sie weg; die Texte bleiben
// im Repo. Für eine öffentliche Seite müssen sie wieder hinein: --strict bricht deshalb ab, solange sie fehlen.
const legal = config.recht !== false;
html = html.replace(/<!--recht-->([\s\S]*?)<!--\/recht-->/g, legal ? "$1" : "");
if (!legal && process.argv.includes("--strict")) fail('Impressum und Datenschutz sind ausgeblendet ("recht": false in site.config.json). Vor dem Livegang auf true setzen und die Angaben ergänzen.');
html = html.replace(/<!--@(\w+)-->|\/\*@(\w+)\*\//g, (_, a, b) => slots[a ?? b] ?? fail(`src/index.html: unbekannter Baustein @${a ?? b}`));
html = html.replace(/\{\{([\w.]+)\}\}/g, (_, key) => (key in values ? esc(values[key]) : fail(`src/index.html: unbekannter Wert {{${key}}}`)));
html = (await embedAssets(html)).replace(/\[\[FEHLT: ([^\]]+)\]\](?![^<]*<\/mark>)/g, '<mark class="fehlt">[[FEHLT: $1]]</mark>');

// ---------- Prüfen und schreiben ---------------------------------------------------------------
const leftover = html.match(/@asset\/|\{\{[\w.]+\}\}|<!--@\w+-->/);
if (leftover) fail(`Nicht aufgelöst: ${leftover[0]}`);
if (/\sstyle="/.test(html)) fail('style="…" im Markup: die Content-Security-Policy würde es blockieren. Klasse oder CSS-Variable per Skript verwenden.');
const missing = [...new Set([...html.matchAll(/\[\[FEHLT: ([^\]]+)\]\]/g)].map((m) => m[1]))];
// --strict prüft, bevor irgendetwas geschrieben wird: eine Seite mit Platzhaltern landet so gar nicht erst in dist/
if (missing.length && process.argv.includes("--strict")) {
  fail(`Platzhalter vorhanden, nichts geschrieben:\n${missing.map((m) => `  [[FEHLT: ${m}]]`).join("\n")}`);
}

await mkdir(DIST, { recursive: true });
await writeFile(path.join(DIST, "index.html"), html);
for (const f of ["favicon.ico", "apple-touch-icon.png", "og.png"]) await copyFile(path.join(SITE, "assets/static", f), path.join(DIST, f));
for (const t of tracks.filter((t) => audioMaps.has(t.slug))) {
  await mkdir(path.join(DIST, "audio"), { recursive: true });
  await copyFile(path.join(SITE, "assets/audio", `${t.slug}.json`), path.join(DIST, "audio", `${t.slug}.json`));
}
await writeFile(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${config.url}/sitemap.xml\n`);
// Sicherheits-Header für Cloudflare (Workers Static Assets wertet _headers aus und liefert die Datei nicht aus).
// Auf anderen Servern hat sie keine Wirkung; dort setzt man dieselben Header in der Serverkonfiguration.
await writeFile(
  path.join(DIST, "_headers"),
  "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n",
);
await writeFile(
  path.join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${config.url}/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url></urlset>\n`,
);

console.log(`dist/index.html  ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB  (${tracks.length} Stücke)`);
if (missing.length) console.log(`\nNoch offen (${missing.length}):\n${missing.map((m) => `  [[FEHLT: ${m}]]`).join("\n")}`);
if (!legal) console.log('\nImpressum und Datenschutz sind ausgeblendet ("recht": false in site.config.json).');
