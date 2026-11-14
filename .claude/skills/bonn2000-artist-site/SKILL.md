---
name: bonn2000-artist-site
description: Leitfaden für alle Design-, UI- und Inhaltsarbeiten an der BONN·2000-Website – Maßstab der besten DJ- und Producer-Websites, feste Markenregeln aus BRIEF.md, welcher Skill wann greift, Prüf- und Sicherheitsablauf. Use whenever designing, building, reviewing or extending any page, section, component or content of this site, or when adding skills, packages or React Bits items.
---

# BONN·2000 – Artist Site

Ziel: eine Seite, die neben den besten DJ- und Producer-Websites besteht und wirkt, als käme sie aus derselben
Werkstatt wie die Cover („Inschrift trifft Rave“). Grundlage sind `BRIEF.md`, `design/palette.md` und die
Freigaben im Git-Verlauf. Bei Widersprüchen gilt: Nutzer > BRIEF.md > dieser Skill > andere Skills.

## 1. Maßstab: was die besten Künstlerseiten gemeinsam haben

Recherche November 2026 (Quellen unten). Die stärksten Seiten – Charlotte de Witte, Carl Cox, Maya Jane Coles,
Dubfire, Aka Aka – teilen diese Muster:

1. **Musik zuerst.** Hören ist über dem ersten Scroll erreichbar; die Musik spielt auf der Seite, und ein
   durchgehender Player läuft beim Scrollen weiter. → Hier: „Hören“ im Hero, persistente Player-Leiste.
2. **Ein Signaturmoment, sonst Ruhe.** Ein unverwechselbares Element (Text-Reveal, plakatartige Typografie,
   Vollbild-Release). → Hier: Voxel Arc, der auf die Musik reagiert. Kein zweiter Effekt konkurriert damit.
3. **Dunkel ist Standard** (gut ein Drittel der Producer-Seiten). Wiedererkennung kommt daher nicht aus „dunkel“,
   sondern aus Typografie und dem Signaturmoment. → Hier: Cinzel-Inschrift, Bronze, Doppelrahmen.
4. **Das neueste Release im Mittelpunkt:** Cover, Titel, Hören, Links zu den Plattformen.
5. **Praktisches in einem Klick:** Streaming-Profile, Social, später Termine und Booking-Kontakt.
6. **Aktuell statt „coming soon“.** Veraltete Termine oder leere Ankündigungen wirken inaktiv; lieber weglassen.
7. **Press/EPK, sobald Material da ist:** Kurz-Bio (50–100 Wörter), 4–8 Fotos, Hörproben, Kontakt – als eigene
   Seite, nur mit echten Daten.

Quellen: mycodelesswebsite.com/dj-websites, colorlib.com/wp/dj-websites, zipdj.com/blog/best-dj-websites,
createtoday.io/examples?category=music-producer, htmlburger.com/blog/music-producer-website-examples,
amworldgroup.com/blog/electronic-press-kit, folitox.com/guides/musician-website,
reelcrafter.com/blog/epks-101-what-every-artist-needs-in-their-electronic-press-kits

## 2. Feste Regeln

- **Lizenzschlüssel:** `.env.local` nie lesen, ausgeben oder schreiben. Vor jedem Commit:
  `git diff --cached | grep -cE 'rbp[spu]-[0-9a-fA-F]{6,}'` muss 0 ergeben. Repo bleibt privat.
- **Nichts erfinden:** keine Tracks, Jahre, Bandtexte, Termine, Zitate oder Impressumsangaben. Fehlendes als
  sichtbares `[[FEHLT: …]]`. Texte der Band stehen in `content/texte/`.
- **Datenschutz:** vor der Einwilligung keine Anfrage an SoundCloud/Spotify/Instagram; keine Cookies, kein Tracking.
  Spotify und Instagram nur als Link.
- **Farbe:** nur semantische Tokens aus `src/app/globals.css` (keine Hex in Komponenten). Säuregrün nur für
  Interaktion und „läuft gerade“, nie für Flächen. Kontraste mit `npm run check:contrast` (WCAG AA).
- **Typografie:** Cinzel für Inschriften über `<Inscription>`/`toInscription()` (Interpunkte, U→V, J→I),
  EB Garamond für Text, JetBrains Mono nur für Metadaten. Keine Sans-Serif als Hauptschrift.
- **Bewegung:** höchstens eine WebGL-Szene gleichzeitig aktiv; Bewegung kommt von Hero und Musik;
  `prefers-reduced-motion` respektieren. Keine zusätzlichen Animationsbibliotheken.
- **Mobil zuerst:** jede Änderung auf 375×667 (iPhone SE) prüfen, kein horizontaler Überlauf, Ziele ≥ 44 px.
- **Statischer Export:** keine Server-Funktionen, keine API-Routes.

## 3. Welcher Skill wann

| Aufgabe | Skill | Hinweis |
|---|---|---|
| Neue Sektion, Redesign, visuelle Richtung | `frontend-design` | Plan → gegen den Brief prüfen → bauen → Screenshot-Kritik. Seine Liste von „KI-Standards“ als Prüffrage nutzen; wo der Brief festlegt, gilt der Brief. |
| Raster, Satzspiegel, Typografie, Haarlinien | `editorial` | Nur die Dunkelvariante (Abschnitt 6); Akzent aus der Palette. |
| React-Bits-Komponenten/-Blocks finden und installieren | `react-bits-pro` | Immer `-tw`; vorher Sicherheitsprüfung (Abschnitt 6). Agent-Kit-Dateien landen wegen `src/` unter `src/.claude/` und müssen nach `.claude/skills/`. |
| Gestaltungsdaten, Schriftpaare, UX-Regeln | `ui-ux-pro-max` (global) | Suchskript mit `python3` ohne `-I` starten. |
| Review vor jedem Commit | `web-design-guidelines` | Liest die lokale, geprüfte `guidelines.md`. |
| React-/Next-Code schreiben oder prüfen | `vercel-react-best-practices` | Server-, SWR- und Analytics-Regeln betreffen diese statische Seite nicht. |

## 4. Bewusst zu entscheidende Spannungen

- `frontend-design` nennt Near-Black mit Säuregrün, Haarlinien, Mono-Meta mit Mittelpunkten und Versal-Labels als
  generische Muster. Palette, Interpunkte und Haarlinien sind durch Logo, Cover und Brief belegt und bleiben.
  Verhandelbar ist die **Menge** der Label-Zeilen (Kapitelzahl + Unterzeile je Sektion): Die deutsche Unterzeile
  ist Pflicht, ihre Form nicht.
- `editorial` will den Akzent nicht als massiv gefüllte Schaltfläche. „Hören“ ist derzeit gefüllt (Brief erlaubt
  Grün für Interaktion). Bei einer Überarbeitung bewusst entscheiden und dem Nutzer zeigen.
- Neue Sektionen (Termine, Press) nur mit echten Inhalten der Band.

## 5. Ablauf für jede Änderung

1. Plan mit `frontend-design` gegen `BRIEF.md` und Abschnitt 2 prüfen.
2. Bauen mit Tokens und vorhandenen Bausteinen (`src/components/`, `src/lib/`) – erst suchen, dann neu schreiben.
3. Prüfen: `npx tsc --noEmit`, `npm run lint`, `npm run check:contrast`, `npm run build`; Screenshots auf 375×667
   und Desktop ansehen. Bei Player-Änderungen den Zwei-Klick-Ablauf im echten Browser testen (Headless-Chrome mit
   SwiftShader verfälscht WebGL und das SoundCloud-iframe; ohne `--use-angle=swiftshader` testen).
   Lighthouse mobil am Produktionsbuild: Performance ≥ 80, Barrierefreiheit/Best Practices/SEO ≥ 95.
4. Geänderte Dateien mit `web-design-guidelines` prüfen.
5. Schlüssel-Scan, dann Commit mit aussagekräftiger Nachricht.

## 6. Neue Skills, Pakete, MCP-Server, Registry-Items

Erst prüfen, dann installieren:

1. In einen isolierten Scratch-Ordner laden (kein Installer wie `npx skills`; Registry-Items per `shadcn view`).
2. Jede Datei lesen; scannen auf Netzwerkzugriffe, Shell/Exec, Zugriffe auf `.env`/Schlüssel/Home,
   Verschleierung (base64, eval), `allowed-tools`/Hooks, Telemetrie und Anweisungen gegen Nutzer- oder Repo-Regeln.
3. Herkunft (offizieller Herausgeber, Pflege), Lizenz und festen Commit festhalten; nur Inhalte mit Remote-Nachladen
   lokal einfrieren.
4. Unverändert übernehmen (Prüfsumme vergleichen) und `SOURCE.md` mit Herkunft und Prüfergebnis daneben legen.
5. npm-Pakete: die Altersgrenze in der npm-Konfiguration (`before`) respektieren.
