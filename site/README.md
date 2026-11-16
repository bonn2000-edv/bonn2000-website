# BONN·2000 – die Seite als eine Datei

`dist/index.html` ist die ganze Website: Markup, Stil, Skript, Schriften und Bilder in einer Datei, ohne Framework und
ohne Abhängigkeit zur Laufzeit. Sie läuft auf jedem gewöhnlichen Webserver.

## Bauen und ansehen

```bash
cd site
node build.mjs            # schreibt dist/ und listet offene [[FEHLT: …]]-Platzhalter
node build.mjs --strict   # bricht ab, solange Platzhalter offen sind: vor dem Livegang
python3 -m http.server 8080 -d dist   # Vorschau unter http://localhost:8080
```

Der Build braucht nur Node (ab 22) und prüft die Inhalte: Ein fehlerhafter Eintrag in `tracks.json` oder `photos.json`
bricht ihn mit einer verständlichen Meldung ab, statt eine kaputte Seite zu schreiben.

## Veröffentlichen

Den Inhalt von `dist/` ins Wurzelverzeichnis der Domain laden:

| Datei | Wozu |
|---|---|
| `index.html` | die Seite |
| `favicon.ico`, `apple-touch-icon.png` | Symbole für Browser und Homescreen |
| `og.png` | Vorschaubild beim Teilen (muss als Datei erreichbar sein) |
| `robots.txt`, `sitemap.xml` | für Suchmaschinen |
| `_headers` | Sicherheits-Header für Cloudflare; auf anderen Servern ohne Wirkung (siehe `../DEPLOY.md`) |
| `audio/` | nur vorhanden, wenn Audio-Karten erzeugt wurden (siehe „Bewegung zur Musik“) |

Die Domain steht in `site.config.json` (`url`); sie fließt in canonical-Link, Vorschaubild und Sitemap. Die Seite muss
über **https** ausgeliefert werden. Der Server sollte Textdateien komprimiert senden (gzip oder brotli), das ist bei
üblichen Hostern die Voreinstellung.

## Inhalte ändern

| Was | Wo |
|---|---|
| Stücke (Titel, Datum, Länge, BPM, SoundCloud-Adresse und -Kennung) | `../content/tracks.json`, das neueste zuerst. `soundcloudId` ist die Zahl aus dem Einbettungscode des Stücks (`api.soundcloud.com/tracks/…`); mit ihr ordnet der Player Meldungen beim schnellen Wechseln sicher zu. Fehlt sie, läuft alles, nur ohne diese Absicherung. `"versteckt": true` nimmt ein Stück von der Seite, ohne seine Angaben zu löschen. |
| Cover | `../content/covers/<slug>.jpg`, danach `npm run assets` |
| Wellenform eines neuen Stücks | `npm run waves` holt sie einmalig von SoundCloud nach `assets/waves/` (siehe „Bewegung zur Musik“) |
| Texte der Seite, deutsch und englisch (`data-en`) | `src/index.html` |
| Impressum | `../content/texte/impressum.md` |
| Adresse, Domain, Profile, Hoster | `site.config.json` |
| Fotos hinter „Sequere“ samt Quellenangabe | `photos.json`, Originale in `../content/photos/`, danach `npm run assets`. Die Fotos sind nur Grund (ohne Text); die Quellenangabe steht im Fuß und muss wegen der Lizenzen bleiben. Bildunterschrift und alt-Text in `photos.json` werden zurzeit nicht gezeigt |
| Logo | `../content/brand/logo.svg`, danach `npm run assets` (Maskenschnitte und Siegelring entstehen daraus) |
| Foto der echten Maske | `../content/brand/maske-foto.png`: freigestellt (durchsichtiger Grund, Augen offen, ohne die Riemenlaschen an den Seiten), Stirn oben; die Seite zeigt die linke Gesichtshälfte, geschnitten in der Nasenmitte (49 % der Bildbreite, in `tools/assets.mjs`; bei einem neuen Foto neu messen) und in der Breite um ein Viertel gestreckt (`STRETCH` ebenda; das Foto von oben lässt die gewölbte Maske schmaler wirken als getragen). Danach `npm run assets` |
| Strichfiguren | je eine Datei in `figures/` (Format der Hairline-Engine); wo eine steht, bestimmt `data-figura="name"` in `src/index.html` |

`npm run assets` braucht einmalig `npm install` (nur `sharp`, für die Bildaufbereitung). Die Ergebnisse in `assets/`
werden mit eingecheckt, damit der eigentliche Build ohne Installation läuft. Favicon, Homescreen-Symbol und
Vorschaubild in `assets/static/` entstehen dabei aus `../content/brand/logo.png`.

## Aufbau

```
src/index.html   Markup mit Bausteinen (<!--@name-->, {{wert}}, @asset/pfad)
src/styles.css   Gestaltung; alle Zeiten leiten sich vom Takt ab (152 BPM, 395 ms)
src/app.js       Sprache, Einblenden, Player mit Einwilligung, Takt, Siegel, Figuren, Kopieren
src/mare.js      das Meer im Hero (WebGL, eigener Shader)
src/linea.js     die Acid-Linie als Saite: schwingt zur Musik, lässt sich anzupfen
figures/         die Strichfiguren: columnae (Säulen), machina (Maschine), tabula (Wachstafel)
vendor/hairline/ Zeichen-Engine der Figuren (MIT, unverändert übernommen; Lizenz liegt bei)
build.mjs        setzt alles zusammen, bettet ein, rechnet die Hashes der Content-Security-Policy
tools/assets.mjs erzeugt Maskenschnitte, Siegelring, Maskenfoto, Cover, Fotos und Symbole aus content/
tools/waves.mjs  holt je Stück die Wellenform von SoundCloud (einmalig, beim Bauen)
tools/audio.mjs  rechnet aus Master-Dateien Audio-Karten (optional)
```

Drei Regeln halten die Seite robust:

- **Kein `style="…"` im Markup.** Die Content-Security-Policy erlaubt nur das eine Stylesheet und die zwei eigenen
  Skripte (per Hash) sowie den SoundCloud-Player. Der Build bricht ab, wenn ein style-Attribut auftaucht.
- **Nichts lädt von fremden Servern,** bevor jemand „Laden und abspielen“ drückt. Die Einwilligung liegt im lokalen
  Speicher des Browsers (`bonn2000.soundcloud-consent`) und lässt sich am Seitenende widerrufen.
- **Ohne Skript bleibt alles lesbar:** Die Stücke sind dann Links zu SoundCloud. Bewegung gibt es nur, wenn das Skript
  läuft und das Gerät keine reduzierte Bewegung verlangt.

## Bewegung zur Musik

Ein Browser darf den Ton des SoundCloud-Players nicht abhören. Die Seite kennt nur die Abspielstelle. Daraus macht sie,
je nachdem, was vorliegt:

| Vorhanden | Was sich bewegt |
|---|---|
| nichts | das Meer wogt ruhig, die Acid-Linien schwingen sacht, die Figuren gehen ihre Runde |
| Wellenform (`npm run waves`, liegt für alle Stücke vor) | die Player-Leiste zeigt die echte Form des Stücks; Meer und Linien werden im Break ruhig. Vor jedem großen Einsatz weichen die Maskenhälften auseinander und der Ring füllt sich, am Einsatz schlagen sie zu, die Linien reißen aus und eine Woge rollt |
| `"bpm"` beim Stück in `tracks.json` | Meer, Siegel und Figuren schlagen im Tempo des Stücks, jeder Schlag schickt einen Stoß durch die Linien, ein Licht läuft um das Siegel im Player |
| zusätzlich `"drop"` (Sekunden, z. B. `221` für 3:41) | der Aufbau davor dauert genau 32 Schläge und entlädt sich auf den Schlag; die Leiste zeigt die Stelle mit einer kleinen Marke |
| Audio-Karte des Stücks | Meer, Siegel und Figuren folgen dem echten Klang: Pegel in drei Bändern und jeder Kick |

Die Wellenform ist dieselbe, aus der SoundCloud seine eigene zeichnet: 1800 Pegelwerte je Stück. `npm run waves` holt sie
von der öffentlichen Seite des Stücks und legt sie in `assets/waves/` ab (wird eingecheckt); Besucher laden dafür nichts
von SoundCloud. Nach einem neuen Stück einmal ausführen, nach einem neuen Upload desselben Stücks `npm run waves -- --neu`.
Fehlt die Wellenform eines Stücks, zeigt die Leiste gleich hohe Striche und die Seite kennt dort keine Breaks.

Audio-Karten entstehen aus euren Master-Dateien, die das Repo nie verlassen:

```bash
# 1. Master ablegen, z. B. ../masters/cicada.wav (masters/ wird nie eingecheckt)
# 2. in ../content/tracks.json beim Stück eintragen:  "master": "masters/cicada.wav"
npm run audio      # braucht ffmpeg (brew install ffmpeg); schreibt assets/audio/<slug>.json
node build.mjs     # legt die Karten nach dist/audio/; diesen Ordner mit hochladen
```

Die Master-Datei muss dieselbe Fassung sein wie auf SoundCloud (gleicher Anfang), sonst laufen Bild und Ton auseinander.
„Bewegung aus“ im Hero hält alles an; Geräte mit reduzierter Bewegung zeigen von vornherein ein Standbild.

Das Tempo steht in eurem Projekt in der DAW. Stimmt es, sitzt der Schlag der Seite auf dem Kick, solange das Stück
auf der Eins beginnt. Zurzeit hat nur CICADA ein Tempo; die anderen Stücke bewegen die Seite über ihre Wellenform
(laut und leise, Breaks und Einsätze), aber ohne Schlag.

Die drei Strichfiguren haben je eine Aufgabe: Die sieben Säulen stehen für die Stücke und tragen in „Opera“ das Cover
(von vorn gezeichnet, so breit wie das Cover; in Ruhe stehen alle in voller Höhe, hell ist die Säule des gezeigten
Stücks; Zeile zeigen hebt die Säule, Säule anklicken spielt das Stück, mit Musik arbeiten sie als Pegelanzeige; es
stehen immer so viele Säulen da wie sichtbare Stücke, bei mehr Stücken rücken sie enger zusammen). Die Maschine
spielt auf Druck einen Ton (im Browser erzeugt, ohne Verbindung nach außen). Die Wachstafel klappt auf der Eins.
Wie jede Figur zur Musik tanzt, steht in `src/app.js` unter `DANCE`.

Die Acid-Linie (im Siegel, neben der Tafel, an der Maske, unter den Links) ist eine Saite: gerade,
wenn nichts läuft; mit Musik schwingt sie. Jedes Element mit der Klasse `linea` wird eine solche Saite; `data-amp` setzt
die größte Auslenkung in Pixeln.

## Die Leiste oben

Über dem Hero steht sie frei (nur Schrift und ein umrandetes „Hören“), danach ist sie eine schmale Leiste auf
Nachtgrund, die immer an derselben Stelle bleibt. In ihrer Unterkante läuft die Acid-Linie: ihr heller Teil zeigt, wie
weit man die Seite hinuntergescrollt hat, und sie schwingt mit der Musik. Der Link der Sektion, in der man ist, ist
gelbgrün und trägt einen kleinen Strich (`aria-current`, gesetzt in `src/app.js`, Teil `nav`). Auf dem Telefon stehen
alle Links in einer Zeile, die sich seitlich schieben lässt. Neue Sektionen brauchen nur einen Link in
`<nav class="bar-nav">` mit dem Anker ihrer `id`.

Links steht die Marke: die goldene und die silberne Hälfte des Siegels, dazwischen „BONN·2000“ (das runde Siegel selbst wäre
in 48 px Höhe nicht lesbar). Auf dem Telefon stehen nur die beiden Hälften beieinander. Über dem Hero ist die Marke fort,
sie erscheint, wenn der große Name geht. Die winzigen Maskenbilder (`mask-…-xs.avif`) erzeugt `npm run assets`.

## Einrasten beim Scrollen

An bis zu zwei Stellen bleibt ein Teil des Bildes stehen, während der Rest weiterläuft, und gibt dann den Weg in die nächste
Sektion frei. Alles ist reines CSS (`position: sticky`), ohne Skript. Der Hero rastet nicht ein: sein Weg hinaus ist eine
eigene, an den Bildlauf gebundene Bewegung (nächster Abschnitt).

| Wo | Was stehen bleibt | Was vorbeizieht |
|---|---|---|
| Opera (ab 900 px, wenn die ganze Sektion auf den Schirm passt) | die ganze Sektion | nichts: der Bildlauf blättert Track für Track durch das Verzeichnis (Cover, Zeile und Säule wechseln), erst nach dem letzten geht es weiter. `app.js` („Halten beim Scrollen“) misst, ob sie passt, und setzt Lage und Strecke (`.opera-hold.is-held`); 16 % einer Bildhöhe je Track |
| Opera (ab 900 px, niedriges Fenster) | Cover und Säulen | die linke Spalte zieht vorbei |
| De nobis (ab 720 px) | Maske und Linie | Claim und Text, dann die Maschine |

Die Höhen richten sich nach der Bildhöhe und halten unten 200 px für den Player frei (`styles.css`, Suchwort
„rastet“). Wer eine Sektion wieder frei scrollen lassen will, entfernt dort `position: sticky`.

## Der Weg aus dem Hero

Beim Scrollen geht der Hero in einer Bewegung in die Tracks über; nichts läuft dabei gegen die Scrollrichtung und nichts
springt von Stillstand auf volles Tempo. (Aus vier Fassungen von einer Jury gewählt: „Untergehen“ gewann 3:2 gegen „Eine
Bewegung“, gebaut ist die Verbindung beider, die alle fünf verlangt hatten.) Maße in Prozent einer Bildhöhe Bildlauf:

| Was | Wann | Wo |
|---|---|---|
| Die Bühne wird gehalten und nimmt stetig Fahrt auf, bis sie so schnell ist wie die Seite | 0 bis 80 | `styles.css`, `hold` |
| Das Meer schwillt vom unteren Rand her an (höchstens 1,48-fach); sein Horizont steigt ab 30 genau im Tempo der Seite | 0 bis 80 | `tide` (die Stützwerte sind gerechnet, siehe Kommentar) |
| Das Meer wird dunkler und zieht mit der Bühne oben hinaus | 55 bis 100 | `dim` |
| Unten vergeht es im Grund, unter der Leiste läuft es weich aus | 20 bis 60, 28 bis 45 | `mare.js` (`veil`, `lid`), Werte aus `app.js` |
| Die Masken gehen zur Seite auf und vergehen | 0 bis 42 | `part`, `fade-out` |
| „BONN“ vergeht, die Wortmarke in der Leiste kommt; die Leiste bekommt ihren Grund | 8 bis 30, 20 bis 40, 28 bis 45 | `nomen-out`, `mark-in`, `bar-in` |
| „2000“ vergeht; Satz und Schaltflächen bleiben und sind die ganze Zeit bedienbar | 62 bis 82 | `nomen-out` |

Die Sektion ist dafür 140 svh hoch; die Tracks rücken ihr 6 svh entgegen. Browser ohne Scroll-Zeitleisten und Geräte mit
reduzierter Bewegung zeigen den Hero stehend, er scrollt gewöhnlich hinaus. „Bewegung aus“ lässt das Anschwellen weg.

## Vor dem Livegang

Impressum und Datenschutzerklärung sind zurzeit ausgeblendet: `"recht": false` in `site.config.json`. Die Texte
stehen weiter im Repo (`../content/texte/impressum.md` und der Datenschutz-Abschnitt in `src/index.html`); mit
`"recht": true` (oder ohne den Eintrag) baut die Seite sie wieder ein, samt dem Datenschutz-Link in der Player-Leiste.
Für eine öffentlich erreichbare Seite sind beide in Deutschland Pflicht.

`node build.mjs --strict` muss durchlaufen; solange `"recht": false` gesetzt ist, bricht es ab. Offen sind die Angaben im Impressum, der Name des Hosters und die
rechtliche Prüfung des Datenschutztextes.
