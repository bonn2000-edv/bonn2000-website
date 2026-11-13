// Liest die Farb-Tokens aus dem :root-Block von globals.css und prüft WCAG-Kontraste.
// Genutzt von scripts/check-contrast.mjs und der Styleguide-Seite.

export type Tokens = Map<string, string>;

/** Alle `--name: wert;` des ersten :root-Blocks */
export function parseRootTokens(css: string): Tokens {
  const block = css.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
  const tokens: Tokens = new Map();
  for (const m of block.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    tokens.set(m[1], m[2].trim());
  }
  return tokens;
}

/** Folgt var(--x)-Verweisen bis zum Hex-Wert */
export function resolveToken(tokens: Tokens, name: string, depth = 0): string {
  const value = tokens.get(name);
  if (value === undefined) throw new Error(`Token --${name} fehlt`);
  const ref = value.match(/^var\(--([\w-]+)\)$/);
  if (ref && depth < 10) return resolveToken(tokens, ref[1], depth + 1);
  return value.toLowerCase();
}

function luminance(hex: string): number {
  const m = hex.match(/^#([0-9a-f]{6})$/i);
  if (!m) throw new Error(`Kein Hex-Wert: ${hex}`);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG-2.x-Kontrastverhältnis */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export type ContrastPair = { fg: string; bg: string; min: number; use: string };

// min 4.5 = Fließtext (AA), 3 = großer Text bzw. Bedienelement-Grenzen und Fokusring (AA, 1.4.11)
export const CONTRAST_PAIRS: ContrastPair[] = [
  { fg: "fg", bg: "bg", min: 4.5, use: "Fließtext" },
  { fg: "muted", bg: "bg", min: 4.5, use: "Nebentext" },
  { fg: "meta", bg: "bg", min: 4.5, use: "Metadaten, ANNO-Zeile" },
  { fg: "accent", bg: "bg", min: 4.5, use: "Links, Bedienelemente" },
  { fg: "accent-hot", bg: "bg", min: 4.5, use: "Zustand „läuft gerade“" },
  { fg: "fg", bg: "surface", min: 4.5, use: "Text auf Fläche (Player)" },
  { fg: "muted", bg: "surface", min: 4.5, use: "Nebentext auf Fläche" },
  { fg: "meta", bg: "surface", min: 4.5, use: "Metadaten auf Fläche" },
  { fg: "accent", bg: "surface", min: 4.5, use: "Bedienelemente auf Fläche" },
  { fg: "accent-hot", bg: "surface", min: 4.5, use: "„läuft gerade“ auf Fläche" },
  { fg: "bg", bg: "accent", min: 4.5, use: "Beschriftung auf Akzent-Schaltfläche" },
  { fg: "accent", bg: "bg", min: 3, use: "Fokusring" },
  { fg: "line", bg: "bg", min: 3, use: "Rahmen von Bedienelementen" },
  { fg: "line", bg: "surface", min: 3, use: "Rahmen auf Fläche" },
];

export function checkContrast(tokens: Tokens) {
  return CONTRAST_PAIRS.map((p) => {
    const fg = resolveToken(tokens, p.fg);
    const bg = resolveToken(tokens, p.bg);
    const ratio = contrastRatio(fg, bg);
    return { ...p, fgHex: fg, bgHex: bg, ratio, pass: ratio >= p.min };
  });
}
