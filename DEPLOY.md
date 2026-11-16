# Deployment von BONN·2000

Die Website ist eine einzige HTML-Datei mit ein paar Begleitdateien (Ordner `site/dist/`). Server-Code gibt es nicht.
Es gibt zwei Wege, sie zu veröffentlichen:

- **Cloudflare** baut sie bei jedem Push aus dem **privaten** GitHub-Repo und liefert sie als Worker mit Static Assets
  aus (Abschnitte 2 und 3).
- **Jeder andere Webspace:** `npm run build` ausführen und den Inhalt von `site/dist/` ins Wurzelverzeichnis der
  Domain laden (Abschnitt 5).

```
git push (main) → Cloudflare Workers Builds: npm run build → npx wrangler deploy → https://…
```

**Wichtig**

- Das Repo muss privat bleiben: In seiner Vorgeschichte liegt lizenzierter Komponenten-Code (React Bits Pro) der
  früheren Fassung. Die heutige Seite verwendet ihn nicht mehr.
- Der Build braucht keine Geheimnisse und keine Variablen. Die öffentliche Adresse steht in `site/site.config.json`.
- Die Konfiguration steht in `wrangler.jsonc`: `site/dist/` als Assets. Die Sicherheits-Header schreibt der Build
  nach `site/dist/_headers`.
- Vor dem Livegang: `npm run build:strict` muss durchlaufen. Es bricht ab, solange Platzhalter offen oder Impressum
  und Datenschutz ausgeblendet sind (`"recht": false` in `site/site.config.json`).

---

## 1. Lokal prüfen

```bash
npm run build          # erzeugt site/dist/
npm run preview        # Vorschau unter http://localhost:8080
npx wrangler dev       # optional: der Worker lokal unter http://localhost:8787
```

## 2. Repo mit Cloudflare verbinden (Workers Builds)

1. Pushe den Stand nach GitHub (Branch `main`).
2. Melde dich im [Cloudflare-Dashboard](https://dash.cloudflare.com) an und öffne **Workers & Pages**.
3. Wähle **Create application** und dann **GitHub**.
4. Melde dich bei GitHub an und erlaube der Cloudflare-App den Zugriff. Am sichersten ist „Only select repositories“ mit nur `bonn2000-website`.
5. Wähle das Repository `bonn2000-website` aus.
6. Trage die Einstellungen ein:

   | Feld | Wert |
   |---|---|
   | Name des Workers | `bonn2000-website` (muss exakt dem `name` in `wrangler.jsonc` entsprechen, sonst schlägt der Build fehl) |
   | Build command | `npm run build` |
   | Deploy command | `npx wrangler deploy` (Vorgabe) |
   | Root directory | leer lassen (Projektwurzel) |

   Build-Variablen sind nicht nötig. War das Projekt schon für die frühere Fassung eingerichtet, kann die Variable
   `NEXT_PUBLIC_SITE_URL` dort gelöscht werden; sie wird nicht mehr gelesen.

7. Klicke auf **Save and Deploy**.
8. Nach dem Build ist die Seite unter `https://bonn2000-website.<dein-konto>.workers.dev` erreichbar.

Ab jetzt baut jeder Push auf `main` die Seite neu und stellt sie online.

**Node.js:** `.node-version` legt Version 24 fest (wie lokal). Der Build selbst braucht keine Pakete.

## 3. Eigene Domain

Eine eigene Domain lässt sich nur dann an einen Worker hängen, wenn ihre **DNS-Zone bei Cloudflare aktiv ist**. Cloudflare muss also der Nameserver der Domain sein. Liegt die Domain noch bei einem anderen Anbieter (Strato, IONOS, United Domains …), ziehst du zuerst die Nameserver um. Die Domain bleibt dabei bei deinem Anbieter registriert; nur die DNS-Verwaltung wechselt zu Cloudflare.

### 3.1 Domain bei Cloudflare anlegen

1. Im Cloudflare-Dashboard **Domains** öffnen und **Onboard a domain** wählen.
2. Die Hauptdomain eingeben, z. B. `eure-domain.de` (ohne `www`), und **Continue** klicken.
3. Den **Free**-Plan wählen.
4. **DNS-Einträge prüfen:** Cloudflare liest die vorhandenen Einträge per Schnellscan ein, findet aber nicht immer alles. Vergleiche die Liste mit der DNS-Verwaltung deines bisherigen Anbieters. Besonders wichtig:
   - **E-Mail-Einträge** (MX, TXT für SPF, DKIM, DMARC): Fehlen sie, kommt nach dem Umzug keine Mail mehr an.
   - Einträge für Subdomains, die weiter funktionieren sollen.
   - Den alten A- oder CNAME-Eintrag für die Hauptdomain (und `www`) **löschst** du später in Schritt 3.4, weil der Worker diese Namen übernimmt.

### 3.2 DNSSEC beim bisherigen Anbieter ausschalten

Ist DNSSEC aktiv, schalte es **vor** dem Nameserver-Wechsel beim bisherigen Anbieter aus. Laut Cloudflare kann die Domain sonst unerreichbar werden. Wie das geht, steht in der Hilfe deines Anbieters.

### 3.3 Nameserver umstellen

1. Cloudflare zeigt dir zwei Nameserver an, z. B. `ada.ns.cloudflare.com` und `bob.ns.cloudflare.com`. Deine beiden sind fest zugewiesen; du findest sie später auch auf der **Overview**-Seite der Domain.
2. Melde dich bei deinem Domain-Anbieter an und öffne die Nameserver-Einstellungen der Domain. Sie heißen oft „Nameserver ändern“ oder „Eigene Nameserver verwenden“.
3. Entferne die bisherigen Nameserver und trage die **zwei Cloudflare-Nameserver** ein. Kopiere sie exakt, schon ein Tippfehler verhindert die Auflösung.
4. Speichern. Die Umstellung kann **bis zu 24 Stunden** dauern.
5. Die Domain ist aktiv, wenn Cloudflare dir eine E-Mail schickt und unter **Domains** der Status **Active** steht. Selbst prüfen kannst du es im Terminal:

   ```bash
   dig ns eure-domain.de @1.1.1.1
   ```

   Dort sollten die beiden Cloudflare-Nameserver erscheinen.

6. Schalte DNSSEC danach in Cloudflare wieder ein (in den DNS-Einstellungen der Domain) und trage den angezeigten DS-Eintrag beim Domain-Anbieter ein.

### 3.4 Domain an den Worker hängen

1. Unter **DNS → Records** alte A-, AAAA- oder CNAME-Einträge für `eure-domain.de` und `www` löschen. Cloudflare legt keine Custom Domain an, solange für den Namen schon ein CNAME existiert.
2. **Workers & Pages** öffnen, den Worker `bonn2000-website` wählen, dann **Settings → Domains & Routes → Add → Custom Domain**.
3. `eure-domain.de` eintragen und **Add Custom Domain** klicken. Cloudflare legt den DNS-Eintrag und das Zertifikat selbst an.
4. Optional dasselbe für `www.eure-domain.de`.
5. In `site/site.config.json` bei `url` die Adresse `https://eure-domain.de` eintragen, committen und pushen: sie steht dann in canonical-Link, Vorschaubild und Sitemap.

## 4. Inhalte aktualisieren

| Was | Wie |
|---|---|
| Tracks | `content/tracks.json` ändern, committen, pushen. Für einen neuen Track vorher `npm run waves` in `site/` (holt seine Wellenform). |
| Cover, Fotos, Logo | Datei in `content/` ersetzen, in `site/` einmal `npm install` und `npm run assets` ausführen, die Ergebnisse in `site/assets/` committen. |
| Texte der Seite | `site/src/index.html` |
| Adresse, Domain, Profile | `site/site.config.json` |
| Audio-Karten (Musikreaktion) | Master-Dateien liegen nur lokal in `masters/` und kommen nie ins Repo. In `site/` `npm run audio` ausführen (braucht `brew install ffmpeg`), dann `site/assets/audio/` committen. |

Einzelheiten stehen in `site/README.md`.

## 5. Alternative: beliebiger Webspace oder GitHub Pages

**Webspace:** `npm run build` ausführen und den Inhalt von `site/dist/` per FTP oder Dateimanager ins
Wurzelverzeichnis der Domain laden. Die Seite muss über https ausgeliefert werden. Die Datei `_headers` wirkt nur bei
Cloudflare; wer die Sicherheits-Header auch anderswo will, setzt sie in der Serverkonfiguration.

**GitHub Pages** veröffentlicht private Repositories nur mit einem **kostenpflichtigen GitHub-Plan** (Pro, Team oder
Enterprise). Dann reicht ein Workflow unter `.github/workflows/pages.yml`:

```yaml
name: Pages
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: github-pages
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version-file: .node-version
      - run: npm run build
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with:
          path: site/dist
      - uses: actions/deploy-pages@v5
```

Dazu unter **Settings → Pages → Source** „GitHub Actions“ wählen. Ohne eigene Domain läge die Seite unter
`/<repo-name>/`; das funktioniert, weil die Seite nur relative Pfade nutzt, canonical-Link und Sitemap zeigen dann aber
auf die Adresse aus `site/site.config.json`.

## 6. Wenn etwas schiefgeht

| Problem | Ursache |
|---|---|
| Build: Worker-Name passt nicht | Name im Dashboard ≠ `name` in `wrangler.jsonc` |
| Build bricht mit einer Meldung zu `tracks.json` oder `photos.json` ab | ein Eintrag ist fehlerhaft; die Meldung nennt ihn |
| Vorschaubild beim Teilen fehlt oder zeigt auf die falsche Adresse | `url` in `site/site.config.json` stimmt nicht |
| Custom Domain lässt sich nicht anlegen | Zone noch nicht **Active**, oder es gibt noch einen CNAME-Eintrag für den Namen |
| Seite nach Nameserver-Umzug weg | DNS-Einträge unvollständig übernommen (Schritt 3.1) oder DNSSEC war noch aktiv |
