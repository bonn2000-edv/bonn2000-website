# Überarbeitung (November 2026)

Mit den Skills `frontend-design` (Plan → Kritik → Bau → Kritik) und `editorial` (Raster, Satz, Haarlinien).

## Gegenstand

**BONN·2000:** zwei Freunde aus Bonn, groovige, hypnotische elektronische Musik (Techno, Acid, Psytrance).
**Publikum:** Hörer, die von SoundCloud, Spotify oder Instagram kommen, dazu Veranstalter.
**Hauptaufgabe der Seite:** sofort hören lassen, dann zum Folgen auf den Plattformen führen.

## Plan

**Farbe** (durch Logo und Brief festgelegt)

| Name | Hex | Rolle |
|---|---|---|
| Nacht | `#0B0A08` | Grund |
| Knochen | `#E5DDCB` | Text |
| Gold | `#AB9A6D` | Inschrift, Zahlen |
| Bronze | `#7A6744` | Haarlinien, Rahmen |
| Silber | `#BDB6A8` | Nebentext |
| Säuregrün | `#A5B142` / `#D7E279` | ausschließlich drückbar oder „läuft gerade“ |

**Schrift**

- **Cinzel:** spricht als Inschrift, für Namen (Sektionen, Titel, Leitsatz).
- **EB Garamond:** zum Lesen; ihre Kursive trägt die deutschen Glossen unter den lateinischen Namen, wie Museumsschilder.
- **JetBrains Mono:** nur für echte Zahlen (Jahr, BPM, Wiedergabestatus).

**Layout**

- 12-Spalten-Raster, max. 1280 px.
- Sektionsnamen stehen links (Spalte 1–4), Inhalt rechts (Spalte 5–12).
- Struktur entsteht aus Haarlinien und Weißraum, nicht aus Kästen.
- Einzige Rahmen sind die Doppelrahmen der Cover, ein Zitat der Cover-Gestaltung.

```
Desktop                                        Mobil (375)
┌────────────────────────────────────────┐     ┌───────────────┐
│ ANNO·MMXXVI          SoundCloud Spotify │     │ SoundCloud …  │
│              (Medaille)                 │     │  (Medaille)   │
│        One obsession: rhythm.           │     │  One obsess…  │
│            (◯ ▶) HÖREN                  │     │  (◯ ▶) HÖREN  │
│ ≈≈≈≈≈≈≈≈ Voxel-Meer, reagiert ≈≈≈≈≈≈≈≈≈ │     │ ≈≈≈≈≈≈≈≈≈≈≈≈≈ │
├────────────────────────────────────────┤     ├───────────────┤
│ OPERA        │ [Cover]  NEUESTES STÜCK  │     │ OPERA         │
│ Werke        │ [     ]  2026 · 138 BPM  │     │ Werke         │
│              │ [     ]  (◯ ▶) Abspielen │     │ [Cover]       │
│──────────────┴──────────────────────────│     │ Titel, Play   │
│ 2026  TITEL ··········· 138  ▶  ↗       │     │ 2026 TITEL ▶  │
│ 2025  TITEL ···········      ▶  ↗       │     │ 2025 TITEL ▶  │
├────────────────────────────────────────┤     ├───────────────┤
│ DE·NOBIS     │ TWO FRIENDS FROM BONN.   │     │ DE·NOBIS      │
│ Über uns     │ ONE OBSESSION: RHYTHM.   │     │ Über uns      │
│              │ B onn2000 makes groovy … │     │ TWO FRIENDS … │
├────────────────────────────────────────┤     ├───────────────┤
│ VIAE         │ SOUNDCLOUD   alle Stücke │     │ VIAE · Links  │
│ Links        │ SPOTIFY      Künstlerpr. │     │ SOUNDCLOUD    │
│              │ INSTAGRAM    @bonn_zw…   │     │ SPOTIFY …     │
└────────────────────────────────────────┘     └───────────────┘
```

**Prinzipien**

1. Das Voxel-Meer mit der Medaille ist der eine laute Moment; alles andere ist eine stille Inschrift auf Nachtstein.
2. Namen werden gemeißelt (Cinzel), Erklärungen stehen kursiv daneben (Garamond), Zahlen sind Maschinenschrift (Mono).
3. Säuregrün nur, wo man drücken kann oder etwas läuft. Der Haupt-Knopf ist ein Ring wie die grünen Punkte der Medaille, keine gefüllte Fläche.

## Kritik am Plan und am bisherigen Stand

| Muster (laut `frontend-design` generisch) | Entscheidung |
|---|---|
| Near-Black mit Säuregrün | bleibt, durch Logo und Brief belegt; Grün aber nicht mehr als gefüllter Knopf |
| Haarlinien, eckige Kanten | bleiben, belegt durch die Cover (Doppelrahmen); dazu großzügiger Weißraum statt dichter Spalten |
| Mono-Labels in Versalien, Mittelpunkte zwischen Wörtern | **raus**, wo es keine Zahlen oder Inschriften sind (Navigation, Unterzeilen, Tagline); Interpunkte nur noch in Cinzel-Inschriften |
| Nummerierung I, II, III über den Sektionen | **raus**: Die Sektionen sind keine Abfolge |
| Gefüllter „Hören“-Knopf (laut `editorial` ein Fehler) | **ersetzt** durch einen Ring-Knopf, der die Punkte der Medaille zitiert |
| Zentrierter Hero | bleibt bewusst: Die Medaille steigt wie ein Gestirn über dem Voxel-Meer auf; das ist der Signaturmoment |
| Leerzustand der Werkliste als Rahmen mit Links | **ersetzt**: Das SoundCloud-Profil erscheint als „Release“ mit der Medaille als kleinem Cover (96/128 px), bis Stücke da sind; groß steht die Medaille nur im Hero |
| Tagline „Acid Techno · ANNO MMXXVI“ | gekürzt auf die ANNO-Zeile; das Genre steht im Über-uns-Text („weniger ist mehr“) |

## Nachbesserungen aus der Prüfung

- **Statuszeile der Player-Leiste:** Der Mittelpunkt zwischen Status und Link ist raus (Regel oben). „läuft gerade“ heißt jetzt „läuft“, weil die Zeile auf dem iPhone SE nur gut 230 px breit ist. Im Fehlerfall steht dort „SoundCloud nicht erreichbar“, und „SoundCloud“ ist der Link zum Ausweichen. Der wirkungslose Weiter-Knopf ist dann ausgeblendet.
- **Lesbarkeit über den Wellen:** Auf Laptops (1024–1440 px) liegt der Wellenkamm genau hinter Claim und „Hören“. Beide bekommen einen dunklen Hof (`.pool`). Gemessen am hellsten Hintergrundpixel hinter dem Text: vorher bis hinunter auf 3,2:1, jetzt mindestens 5,2:1 (5 Viewports, je 3 Wellenstände).
- **Feinschliff:** Die Medaille stand zweimal groß untereinander (Hero und Werke, mobil war die zweite sogar größer); jetzt nur noch klein als Profil-Cover. Die Höhenlinien neben „Über uns“ sind weg, weil sie nichts aussagen. Der Mäander im Kolophon fluchtet links (die SVG wurde in einer zu breiten Box zentriert).
