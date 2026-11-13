# BRIEF: Website für BONN·2000

Dieses Dokument ist dein Auftrag. Lies es vollständig, bevor du irgendetwas anlegst. Arbeite die Phasen aus Abschnitt 11 der Reihe nach ab und halte an jedem Checkpoint an.

## 1. Ziel

Baue die offizielle Website des Acid-Techno-Acts Bonn2000: eine statische, schnelle Seite, die die Stücke präsentiert und abspielt. Herzstück ist ein 3D-Hero (React Bits Pro „Voxel Arc“), der sichtbar auf die gerade laufende Musik reagiert. Das Erscheinungsbild leitet sich aus Logo und Profilbild (Farben) sowie den Covern (Formensprache, Typografie) ab. Die Website soll wirken, als käme sie aus derselben Werkstatt wie die Cover.

Quellen:

- SoundCloud (Primärquelle für alle Musik): https://soundcloud.com/bonn2000-218961695
- Spotify: https://open.spotify.com/artist/6up24zZrrxdvagvEwQ05Am
- Instagram: https://www.instagram.com/bonn_zweitausend/

## 2. Harte Regeln

1. **Lizenzschlüssel:** Der React-Bits-Pro-Schlüssel liegt ausschließlich in `.env.local` als `REACTBITS_LICENSE_KEY`. Du liest diese Datei nie, gibst ihren Inhalt nie aus und schreibst den Schlüssel nirgendwohin (Code, Configs, Commits, Logs, Doku, CI-Variablen). Die shadcn-CLI und der shadcn-MCP-Server lesen ihn selbst. Scheitert eine Installation mit 401, bitte den Nutzer, die Datei zu prüfen, statt selbst nachzusehen.
2. **Repo bleibt privat:** Die React-Bits-Pro-Lizenz verbietet, Komponenten-Quellcode öffentlich zugänglich zu machen. Lege keine Open-Source-Lizenzdatei an, poste keinen Komponenten-Code in Issues, Gists oder Doku. Ist das Repo öffentlich, stoppe und weise den Nutzer darauf hin.
3. **Keine Fremdressourcen ohne Einwilligung:** Nichts von SoundCloud, Spotify oder Instagram wird geladen, bevor die Besucherin aktiv zustimmt (Zwei-Klick-Lösung, Abschnitt 9). Schriften werden selbst gehostet. Kein Tracking, keine Analytics.
4. **Keine Hotlinks:** Logo und Cover liegen im Repo, nie als URL auf SoundCloud- oder Spotify-CDNs.
5. **Statischer Export:** Das Ergebnis muss als reine statische Dateien deploybar sein. Keine Server-Funktionen, keine API-Routes.
6. **Nichts erfinden:** Keine Fake-Tracks, keine erfundenen Bandtexte, keine erfundenen Impressumsangaben. Fehlt etwas, setze einen klar sichtbaren Platzhalter `[[FEHLT: …]]` und liste ihn im Abschlussbericht.

## 3. Eingaben im Repo

Der Nutzer legt diese Dateien an. Prüfe in Phase 0, was vorhanden ist, und frage gesammelt nach Fehlendem.

```
content/
  brand/
    logo.svg | logo.png        Logo aus dem SoundCloud-Profilbild (Pflicht)
    profilbild.png             Profilbild in Originalauflösung (Pflicht)
  covers/
    <slug>.png                 ein Cover pro Stück, mind. 1500 px
  tracks.json                  Liste der Stücke (Schema unten)
  texte/
    about.md                   kurzer Text über Bonn2000 (optional)
    claim.md                   ein Satz für den Hero (optional)
    impressum.md               Angaben nach § 5 DDG (Pflicht vor Livegang)
  template/                    optional: entpacktes React-Bits-Template
masters/                       WAV/MP3 der Stücke, nur lokal, wird NIE committet
```

Schema `content/tracks.json`:

```json
[
  {
    "slug": "opus-i",
    "titel": "…",
    "soundcloudUrl": "https://soundcloud.com/bonn2000-218961695/…",
    "spotifyUrl": "https://open.spotify.com/track/…",
    "cover": "covers/opus-i.png",
    "jahr": 2026,
    "bpm": 138,
    "master": "masters/opus-i.wav"
  }
]
```

`spotifyUrl`, `bpm` und `master` sind optional. Liegen nur SoundCloud-URLs vor, darfst du Titel einmalig zur Entwicklungszeit über den SoundCloud-oEmbed-Endpunkt (`https://soundcloud.com/oembed?format=json&url=…`) abfragen und statisch in `tracks.json` eintragen. Zur Laufzeit wird oEmbed nie aufgerufen.

## 4. Tech-Stack

- Next.js (aktuelle stabile Version, App Router) mit `output: "export"` und `images.unoptimized: true`, TypeScript, Tailwind CSS
- shadcn/ui initialisiert (`npx shadcn@latest init`), Voraussetzung für die React-Bits-Pro-Registries
- React Bits Pro über die Registries `@reactbits-starter` (Komponenten) und `@reactbits-pro` (Blocks, nur Pro/Ultimate-Plan); immer die `-tw`-Variante
- Schriften über `next/font` (werden beim Build lokal eingebettet)
- Keine zusätzlichen UI- oder Animations-Bibliotheken über das hinaus, was React Bits mitbringt

## 5. React Bits Pro einrichten

1. **Registries:** Übernimm den `registries`-Block für `components.json` exakt aus der offiziellen Anleitung (https://pro.reactbits.dev/docs/installation). Er referenziert den Schlüssel nur als Platzhalter `${REACTBITS_LICENSE_KEY}`. Kannst du den Block nicht zuverlässig aus der Doku lesen, bitte den Nutzer, ihn einzufügen. Erfinde keine Registry-URLs. Enthält ein eingefügter Block einen Schlüssel im Klartext: nicht speichern, Nutzer warnen.
2. **MCP:** Richte den shadcn-MCP-Server für Claude Code ein wie unter https://pro.reactbits.dev/docs/mcp beschrieben. Die entstehende `.mcp.json` enthält keinen Schlüssel und darf committet werden.
3. **Zugangstest:** Installiere `@reactbits-starter/voxel-arc-tw`. Ein 403 bei `@reactbits-pro` bedeutet Starter-Plan: dann nur Komponenten verwenden, keine Blocks.
4. **Setup-Skill:** Falls über die Registry verfügbar, installiere den React-Bits-Pro-Setup-Skill und nutze ihn für Namen und Install-Syntax.
5. **Template:** Liegt unter `content/template/` ein Template, nutze es höchstens als technische Basis (Struktur, Scroll-Verhalten) und ersetze das Design vollständig nach Abschnitt 6. Die Templates sind für SaaS-Produkte gebaut; nichts davon (Texte, Pricing, Platzhalterlogos, Bilder) darf übrig bleiben.

Installierte Komponenten darfst und sollst du anpassen: Farben, Props und zusätzliche Eingänge für das Audiosignal.

## 6. Design

### Leitidee

„Inschrift trifft Rave“: römische Steininschrift und Tuschradierung auf Travertin, verbunden mit der Energie eines Acid-Techno-Clubs.

### Farben

Primärquelle sind Logo und Profilbild.

1. Extrahiere per Skript (z. B. `sharp` mit k-means oder `node-vibrant`) die 5–8 dominanten Farben aus `content/brand/logo.*` und `content/brand/profilbild.*`.
2. Gleiche sie mit der etablierten Cover-Palette ab:

| Token | Hex | Rolle auf den Covern |
|---|---|---|
| bone | `#E5DDCB` | Papiergrund (Travertin) |
| oxide | `#1A1714` | Tusche, Linien, Schrift |
| bronze | `#926E3E` | ANNO-Zeile, Metadaten |
| terra | `#9E4630` | erdiger Akzent |
| verdigris | `#3E7C6F` | Patina-Akzent |
| acid | `#78A000` | Akzent im Artwork |
| acid_hot | `#B2FF00` | greller Akzent, sehr sparsam |

3. Lege semantische Tokens an (`--bg`, `--fg`, `--muted`, `--line`, `--meta`, `--accent`, `--accent-hot`) als CSS-Variablen plus Tailwind-Theme. Logofarben haben Vorrang für die Marken-Tokens; die Cover-Palette füllt Rollen, die das Logo nicht abdeckt.
4. Grundstimmung dunkel (Nacht, Club) mit knochenfarbenem Text, außer das Logo legt eindeutig etwas anderes nahe. Grelles Säuregrün nur für Interaktion und den Zustand „läuft gerade“, nie für Flächen.
5. Alle Text-Hintergrund-Paare erfüllen WCAG AA.
6. Dokumentiere Extraktion, Mapping und Kontrastwerte in `design/palette.md`.

### Typografie

- **Display:** Cinzel, Versalien, weit gesperrt. Inschriftenstil wie auf den Covern: Interpunkte zwischen Wörtern und an Wort-Zahl-Grenzen (BONN·2000), in Überschriften U→V und J→I, Ziffern bleiben arabisch.
- **Fließtext:** eine gut lesbare Buchschrift-Antiqua, z. B. EB Garamond oder Cormorant Garamond.
- **Metadaten** (BPM, Laufzeit, Jahr): optional eine Monospace als „Maschinen“-Kontrast.
- Keine generische Sans-Serif als Hauptschrift.

### Formensprache

- Haarlinien (1 px) und Doppelrahmen wie auf den Covern (kräftige plus feine Linie), feine Papierkörnung als Overlay mit geringer Deckkraft.
- Römische Ornamentik nur angedeutet: Mäander-Fragmente, Vermessungszeichen, Konturlinien. Blass, nie überladen.
- Großzügiger Weißraum und ein ruhiges Raster. Die Bewegung kommt vom Hero und der Musik, nicht von vielen gleichzeitigen Effekten.

### React-Bits-Komponenten

Pflicht ist **Voxel Arc** als Hero-Hintergrund. Startwerte: `backgroundColor` = Token `--bg`, `color` = bronze oder verdigris (je nach Logo), `accentColor` = acid_hot, `grain` leicht erhöht, `interactive` an.

Prüfe über den MCP zusätzlich diese Kandidaten und setze höchstens drei weitere ein, wenn sie zum Stil passen:

- Cover-Darstellung: Album Rail, Concave Carousel, Helix Gallery
- Typografie: Stipple Type, Rising Ink, Cipher Reveal
- ruhige Sektionshintergründe: Contour Tide, Grain Wave

Regel: Zu jedem Zeitpunkt ist höchstens eine WebGL-Szene sichtbar aktiv.

## 7. Seitenstruktur

One-Pager plus zwei Rechtsseiten.

1. **Hero:** Logo bzw. Wortmarke BONN·2000 über Voxel Arc, Claim aus `claim.md`, Haupt-CTA „Hören“ (startet Einwilligung und ersten Track), Links zu SoundCloud, Spotify, Instagram.
2. **Opera** (Releases): alle Stücke aus `tracks.json` mit Cover, Titel, Jahr, Play-Button (lädt den Track in den Player) und Links zu SoundCloud und Spotify.
3. **De nobis** (Über uns): Text aus `about.md`.
4. **Links:** SoundCloud prominent als Hauptquelle, dazu Spotify und Instagram.
5. **Footer:** Impressum, Datenschutz, Widerruf der Player-Einwilligung, ANNO MMXXVI.
6. Seiten `/impressum` und `/datenschutz`.

Lateinische Sektionsnamen brauchen eine verständliche deutsche Unterzeile bzw. aria-Beschriftung.

### Player

- Ein einziger, persistenter Player als Leiste am unteren Rand, damit die Musik beim Scrollen weiterläuft.
- Basis ist das offizielle SoundCloud-Widget (iframe) mit der Widget-API (`https://w.soundcloud.com/player/api.js`). Trackwechsel über `widget.load(url, options)`, nicht über mehrere iframes.
- Das Widget bleibt sichtbar (kompakte Variante) und wird nicht versteckt oder überdeckt. Prüfe SoundClouds Bedingungen für Widget und API und halte sie ein.
- Spotify nur als Link. Spotify-Einbettungen spielen für nicht eingeloggte Besucher nur Vorschauen.
- Instagram nur als Link, kein Embed.

## 8. Audio-Reaktivität

### Die technische Grenze

Das SoundCloud-Widget ist ein fremder iframe. Auf den Audiostrom (Web Audio, FFT) kommt die Seite nicht heran; die Widget-API liefert nur Status (Play, Pause, Ende, Seek) und die Abspielposition. Versuche nicht, das zu umgehen.

### Lösung: vorberechnete Audio-Maps

1. **Offline-Analyse:** Skript `scripts/analyze-audio.mjs` (Node plus ffmpeg; fehlt ffmpeg, bitte den Nutzer um Installation). Für jeden Track mit `master`:
   - mono dekodieren und in Frames à ca. 40 ms zerlegen
   - pro Frame die Energie in drei Bändern: Bass (ca. 20–150 Hz, Kick), Mitten (ca. 150–2000 Hz), Höhen (über 2000 Hz, Acid-Linie, Hats)
   - pro Track auf 0–255 normalisieren und quantisieren
   - Kick-Onsets erkennen und als Zeitstempel-Liste speichern
   - Ausgabe nach `public/audio-maps/<slug>.json`, Ziel unter 60 KB pro Track
2. **Synchronisation:** Ein Modul `AudioSignal` hört auf die Widget-Events `PLAY`, `PAUSE`, `FINISH`, `SEEK` und `PLAY_PROGRESS`. Zwischen zwei Progress-Events wird die Position per `performance.now()` fortgeschrieben und bei jedem Progress- oder Seek-Event neu abgeglichen. Pro Animationsframe liest es Bass, Mitten und Höhen aus der Map und glättet sie (schneller Anstieg, langsamer Abfall).
3. **Kein React-Re-Render pro Frame:** Das Signal liegt in einem veränderlichen Objekt bzw. Ref, die Szene liest es in ihrer eigenen Render-Schleife. Prüfe im installierten Quellcode von Voxel Arc, ob Prop-Änderungen pro Frame wirken oder nur beim Mount; im zweiten Fall erweitere die Komponente um einen Signal-Eingang.
4. **Mapping** (Startwerte, feinjustierbar in `src/config/audio-mapping.ts`):
   - Bass → `waveHeight` (Ruhe ca. 0,6, Spitze ca. 1,8)
   - Gesamtenergie → `speed` (ca. 0,3 bis 1,2)
   - Höhen → `glow` und `brightness`
   - Kick-Onsets → `ref.ripple(x, y, strength)` mit leicht variierender Position
   - Pause → sanftes Ausklingen in den Ruhezustand über ca. 1,5 s
5. **Fallbacks:** Keine Map, aber `bpm` gesetzt: rhythmischer Puls im Takt mit Ripple auf jeder Zählzeit. Weder Map noch BPM: ruhige Idle-Animation, die beim Abspielen etwas lebhafter wird.
6. **Rücksicht:** Bei `prefers-reduced-motion` stehende Szene ohne Ripples. Die Szene pausiert außerhalb des Viewports und bei Tab im Hintergrund. Auf Mobilgeräten reduzierte `density` und `dpr`.

## 9. Datenschutz und Recht

- **Zwei-Klick-Lösung:** Vor der Einwilligung zeigt der Player einen Platzhalter (Cover, Hinweis, dass beim Abspielen Daten an SoundCloud übertragen werden, Link zur Datenschutzerklärung). Erst nach dem Klick werden iframe und `api.js` geladen. Die Einwilligung wird lokal gespeichert und ist im Footer widerrufbar.
- Darüber hinaus wird nichts gespeichert, daher kein Cookie-Banner.
- `/impressum` aus `content/texte/impressum.md`; fehlende Angaben als sichtbarer Platzhalter.
- `/datenschutz` als Gerüst mit Abschnitten zu Hosting, SoundCloud-Einbindung, externen Links und Betroffenenrechten. Oben deutlich markieren, dass der Text vor Livegang rechtlich geprüft werden muss. Keine Rechtsgarantien formulieren.

## 10. Qualität

- Lighthouse (Produktionsbuild, mobil): Performance ≥ 80, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95
- Hero-Szene per `next/dynamic` mit `ssr: false` nachladen; ein statischer Erstzustand (Logo auf Hintergrundfarbe) erscheint sofort
- Cover per Build-Skript (`sharp`) in passende Größen als WebP/AVIF exportieren; Originale bleiben in `content/`
- vollständig per Tastatur bedienbar, sichtbare Fokuszustände, Player-Steuerung mit aria-Labels
- Meta-Tags, Open-Graph-Bild aus Logo und Palette, `sitemap.xml`, `robots.txt`, Favicon aus dem Logo
- `.gitignore` enthält mindestens `.env*` (außer `env.example`), `masters/`, `node_modules/`, `.next/`, `out/`

## 11. Phasen

Committe nach jeder Phase mit aussagekräftiger Nachricht. An jedem **Checkpoint** fasst du das Ergebnis kurz zusammen und wartest auf Freigabe.

- **Phase 0, Bestandsaufnahme:** Brief lesen, `content/` prüfen, fehlende Eingaben gesammelt erfragen. Ohne Logo nicht weiter. **Checkpoint.**
- **Phase 1, Gerüst:** Next.js, Tailwind, shadcn, Registries, MCP, Testinstallation Voxel Arc, `.gitignore`. **Checkpoint.**
- **Phase 2, Designsystem:** Palette extrahieren, Tokens, Typografie, Route `/styleguide` (nur in der Entwicklung) mit Farben, Schriften, Rahmen und einer Voxel-Arc-Vorschau in Markenfarben. **Checkpoint, wichtigste Freigabe.**
- **Phase 3, Seite:** Sektionen, Player mit Zwei-Klick-Lösung, Responsive. **Checkpoint.**
- **Phase 4, Audio-Reaktivität:** Analyse-Skript, Maps, Signal-Modul, Mapping, Fallbacks. Zeige den Unterschied zwischen ruhiger und lauter Passage. **Checkpoint.**
- **Phase 5, Recht, SEO, Performance, Barrierefreiheit:** Rechtsseiten, Meta, Lighthouse-Lauf, Korrekturen.
- **Phase 6, Deployment:** nach Abschnitt 12, `DEPLOY.md` schreiben. **Checkpoint.**

## 12. Deployment

Ziel: Cloudflare Workers mit Static Assets, gebaut aus dem privaten GitHub-Repo.

- Prüfe die aktuelle Cloudflare-Dokumentation zu Workers Static Assets, bevor du die Konfiguration schreibst. Dann `wrangler.jsonc` mit `assets.directory: "./out"` und 404-Behandlung über die exportierte `404.html`.
- `DEPLOY.md` für den Nutzer: Repo in Cloudflare verbinden (Workers Builds), Build-Befehl, eigene Domain hinzufügen. Erkläre, dass eine eigene Domain an einem Worker voraussetzt, dass die DNS-Zone der Domain bei Cloudflare liegt, und beschreibe den Nameserver-Umzug Schritt für Schritt.
- Dokumentiere als Alternative kurz GitHub Pages mit privatem Repo per GitHub Action (erfordert einen kostenpflichtigen GitHub-Plan).
- Der Lizenzschlüssel wird für den Build nicht gebraucht, weil die installierten Komponenten im Repo liegen. Lege ihn deshalb nirgends als CI- oder Hosting-Variable an.

## 13. Abschlussbericht

Am Ende: was gebaut wurde, welche React-Bits-Komponenten im Einsatz sind, alle offenen `[[FEHLT: …]]`-Platzhalter, bekannte Einschränkungen und sinnvolle nächste Schritte.
