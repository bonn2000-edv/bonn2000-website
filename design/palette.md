# Palette BONN·2000

Herleitung der Farb-Tokens aus Logo/Profilbild und Abgleich mit der Cover-Palette.
Die Werte stehen in `src/app/globals.css` (`:root`), sichtbar unter `/styleguide` (nur im Entwicklungsserver).

## 1. Extraktion

**Quelle:** `content/brand/logo.png`. `profilbild.png` ist bytegleich und wird nur einmal gezählt.
**Verfahren:** `npm run palette` (`scripts/extract-palette.mjs`):

- Das Bild wird auf 256 px verkleinert, nur deckende Pixel zählen (50 878 Pixel).
- k-means++ im CIELAB-Raum mit festem Seed, also reproduzierbar. Ergebnis: `design/palette-extraction.json`.
- Zweiter Durchgang nur über farbige Pixel (Chroma C\* ≥ 20, 20,7 % der Fläche). Ohne ihn gingen kleine Akzente neben dem dominanten Schwarz unter.

### Dominante Farben (alle Pixel, k = 8)

| Farbe | Anteil | Nächste Cover-Farbe (ΔE76) | Im Logo |
|---|---:|---|---|
| `#0B0A08` | 51,1 % | oxide (5,5) | Grund der Medaille |
| `#7C6945` | 14,8 % | bronze (11,7) | Ring, goldene Maske im Schatten |
| `#726B5C` | 14,1 % | bronze (24,2) | graue Maske |
| `#A89160` | 5,4 % | bronze (14,2) | goldene Maske hell, Inschrift |
| `#9C937F` | 5,3 % | bronze (25,0) | graue Maske hell |
| `#2E2A21` | 4,4 % | oxide (10,2) | Übergänge, Kantenschatten |
| `#5B4F3A` | 4,3 % | bronze (24,2) | Schattenpartien |
| `#949B4B` | 0,8 % | bronze (27,4) | Säuregrün (Mischton aus Kern und Glow) |

### Farbige Pixel (C\* ≥ 20, k = 6)

`#71603E` 27,0 % · `#7D6A46` 26,5 % · `#8C784F` 19,9 % · `#A08A5B` 13,7 % · `#B9A26D` 9,2 % · `#949B4B` 3,8 %

### Elementfarben (gemessen)

Cluster-Mittelwerte sind Mischtöne aus Kanten, Glow und Schattierung. Beim Vektorisieren des Logos (`logo.svg`) wurden die einzelnen Elemente deshalb direkt gemessen: Medianwerte bzw. radiale Profile auf dem 1012-px-Original. Diese Werte nutzen die Tokens.

| Primitiv | Wert | Element | Messung |
|---|---|---|---|
| `--night` | `#0B0A08` | Grund | Median der Innenfläche (= größter Cluster) |
| `--bronze` | `#7A6744` | äußerer Ring | Radialprofil, Plateau der 4-px-Linie |
| `--gold` | `#AB9A6D` | Inschrift BONN·2000 | Median der Buchstabenpixel |
| `--silver` | `#BDB6A8` | feiner Innenring | aus dem Linienprofil geschätzt (1-px-Linie, unschärfebedingt ±10 Stufen) |
| `--stone` | `#9C937F` | graue Maske, hell | k-means-Cluster |
| `--acid` | `#A5B142` | grüne Punkte | Radialprofil des Kerns |
| `--acid-glow` | `#D7E279` | leuchtende Achse | Kern der 4-px-Linie |

**Befund:** Das Logo ist eindeutig dunkel (Nachtgrund auf über der Hälfte der Fläche). Es trägt Bronze/Gold und Steingrau, dazu ein gelbliches Säuregrün als einzigen bunten Akzent. Grünspan (verdigris) und Terrakotta der Cover kommen im Logo nicht vor. Die Logo-Bronze ist heller und gelber als die Cover-Bronze (ΔE76 ≈ 9–14).

## 2. Mapping auf semantische Tokens

Regel aus dem Brief: Logofarben haben Vorrang, die Cover-Palette füllt Rollen, die das Logo nicht abdeckt.

| Token | Wert | Quelle | Begründung |
|---|---|---|---|
| `--bg` | `#0B0A08` | Logo `--night` | Grund der Medaille; Cover-oxide ist sehr nah (ΔE 5,5), das Logo hat Vorrang |
| `--surface` | `#1A1714` | Cover `oxide` | Fläche für Player und Karten; das Logo hat keinen eigenen Flächenton |
| `--fg` | `#E5DDCB` | Cover `bone` | knochenfarbener Fließtext (Travertin); das Logo hat keinen hellen Textton |
| `--muted` | `#BDB6A8` | Logo `--silver` | Nebentext |
| `--line` | `#7A6744` | Logo `--bronze` | Haarlinien und Rahmen wie der Ring der Medaille |
| `--meta` | `#AB9A6D` | Logo `--gold` | ANNO-Zeile und Metadaten, wie die Inschrift; die Cover-Bronze `#926E3E` erreicht auf `--bg` nur 4,3:1 und fiele durch |
| `--accent` | `#A5B142` | Logo `--acid` | Interaktion: Links, Schaltflächen, Fokusring |
| `--accent-hot` | `#D7E279` | Logo `--acid-glow` | Zustand „läuft gerade“, sehr sparsam; nie für Flächen |

Säuregrün erscheint nur bei Interaktion und beim Zustand „läuft gerade“, nie als Hintergrundfläche. Die Akzent-Schaltfläche „Hören“ ist ein kleines Bedienelement und keine Fläche.

**shadcn-Brücke:** shadcn erwartet eigene Variablennamen. `--background`, `--foreground`, `--border`, `--ring`, `--primary` usw. zeigen deshalb auf die Tokens oben. `--muted` und `--accent` sind im Sinn des Briefs belegt (Textfarbe bzw. Interaktion), nicht im Sinn von shadcn (Hintergründe). `--radius` ist 0: Inschriften haben keine runden Ecken.

## 3. Kontraste (WCAG 2.x)

Geprüft mit `npm run check:contrast`. Das Skript liest die Werte aus `globals.css`; die Formel stimmt mit den WebAIM-Referenzwerten überein.

| Paar | Verhältnis | Minimum | Verwendung |
|---|---:|---:|---|
| `--fg` / `--bg` | 14,64:1 | 4,5 | Fließtext |
| `--muted` / `--bg` | 9,82:1 | 4,5 | Nebentext |
| `--meta` / `--bg` | 7,14:1 | 4,5 | Metadaten, ANNO-Zeile |
| `--accent` / `--bg` | 8,45:1 | 4,5 | Links, Bedienelemente |
| `--accent-hot` / `--bg` | 14,18:1 | 4,5 | „läuft gerade“ |
| `--fg` / `--surface` | 13,20:1 | 4,5 | Text im Player |
| `--muted` / `--surface` | 8,86:1 | 4,5 | Nebentext auf Fläche |
| `--meta` / `--surface` | 6,44:1 | 4,5 | Metadaten auf Fläche |
| `--accent` / `--surface` | 7,62:1 | 4,5 | Bedienelemente auf Fläche |
| `--accent-hot` / `--surface` | 12,79:1 | 4,5 | „läuft gerade“ auf Fläche |
| `--bg` / `--accent` | 8,45:1 | 4,5 | Beschriftung auf Akzent-Schaltfläche |
| `--accent` / `--bg` | 8,45:1 | 3 | Fokusring (1.4.11) |
| `--line` / `--bg` | 3,63:1 | 3 | Rahmen von Bedienelementen (1.4.11) |
| `--line` / `--surface` | 3,27:1 | 3 | Rahmen auf Fläche (1.4.11) |

Alle 14 Paare erfüllen AA. Knapp sind nur die Rahmenlinien (3,27:1 auf der Fläche). `--line` taugt deshalb nicht als Textfarbe.

## 4. Typografie

| Rolle | Schrift | Einsatz |
|---|---|---|
| Display | Cinzel (variabel 400–900) | Versalien, Sperrung 0,28 em (Wortmarke 0,42 em); Inschriftenstil über `toInscription()`: Interpunkte, U→V, J→I, Ziffern arabisch |
| Fließtext | EB Garamond (variabel, mit Kursive) | 18 px, Zeilenhöhe 1,625; die Garamond hat eine kleine x-Höhe |
| Metadaten | JetBrains Mono | 12 px, Versalien, Sperrung 0,14 em, Farbe `--meta` |

Alle Schriften kommen über `next/font` und werden beim Build selbst gehostet; zur Laufzeit gibt es keine Anfrage an Google. Eine Sans-Serif ist nicht im Einsatz: `--font-sans` zeigt auf die Garamond.
Barrierefreiheit: `<Inscription>` zeigt die gesetzte Form (DE·NOBIS) und gibt Screenreadern den Klartext (De nobis).

## 5. Offene Entscheidungen (Checkpoint Phase 2)

1. **`--accent-hot`:** Logo-Achse `#D7E279` (gesetzt, ruhiger) oder Cover-`acid_hot` `#B2FF00` (greller, mehr Club)? Beide erfüllen den Kontrast.
2. **Voxel-Farbe in Voxel Arc:** Logo-Ring `#7A6744` (gesetzt), Logo-Gold `#AB9A6D` oder Cover-Bronze `#926E3E`. Im Styleguide umschaltbar.
