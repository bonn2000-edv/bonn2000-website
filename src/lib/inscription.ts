const INTERPUNCT = "·";

/**
 * Setzt Text im Stil der Cover-Inschriften: Versalien, U→V, J→I,
 * Interpunkte zwischen Wörtern und an Wort-Zahl-Grenzen. Ziffern bleiben arabisch.
 *   toInscription("De nobis")  → "DE·NOBIS"
 *   toInscription("Bonn 2000") → "BONN·2000"
 */
export function toInscription(text: string): string {
  return text
    .trim()
    .toLocaleUpperCase("de-DE")
    .replace(/U/g, "V")
    .replace(/J/g, "I")
    .replace(/\s*·\s*|\s+/g, INTERPUNCT)
    .replace(/(\p{L})(?=\p{N})|(\p{N})(?=\p{L})/gu, `$1$2${INTERPUNCT}`);
}

const ROMAN: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

/** Jahreszahl in römischen Ziffern, z. B. für die ANNO-Zeile: 2026 → "MMXXVI" */
export function toRoman(value: number): string {
  if (!Number.isInteger(value) || value < 1 || value > 3999) throw new RangeError(`toRoman: ${value}`);
  let rest = value;
  return ROMAN.reduce((out, [n, glyph]) => {
    while (rest >= n) {
      out += glyph;
      rest -= n;
    }
    return out;
  }, "");
}
