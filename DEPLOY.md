# Deployment von BONN·2000

Die Website ist ein statischer Export (Ordner `out/`). Cloudflare baut sie bei jedem Push aus dem **privaten** GitHub-Repo und liefert sie als Worker mit Static Assets aus. Server-Code gibt es nicht.

```
git push (main) → Cloudflare Workers Builds: npm run build → npx wrangler deploy → https://…
```

**Wichtig**

- Das Repo muss privat bleiben, denn die React-Bits-Pro-Lizenz verbietet, Komponenten-Code öffentlich zu machen.
- Der React-Bits-Lizenzschlüssel wird für den Build **nicht** gebraucht, weil die Komponenten bereits im Repo liegen. Lege ihn nirgends als Variable an, weder bei Cloudflare noch bei GitHub.
- Die Konfiguration steht in `wrangler.jsonc`: `out/` als Assets, unbekannte Pfade bekommen `out/404.html` mit Status 404, und `/impressum` liefert `impressum.html` aus. Sicherheits-Header und Caching stehen in `public/_headers`.

---

## 1. Lokal prüfen (optional)

```bash
npm run build          # erzeugt out/
npx wrangler dev       # startet den Worker lokal unter http://localhost:8787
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

7. Lege unter den **Build-Variablen** (Build variables and secrets) diese Variable an:

   | Variable | Wert |
   |---|---|
   | `NEXT_PUBLIC_SITE_URL` | die öffentliche Adresse, z. B. `https://eure-domain.de`, bis zur eigenen Domain die `workers.dev`-Adresse aus Schritt 9 |

   Das ist kein Geheimnis. Next.js braucht die Adresse beim Build für Open-Graph-Bild, canonical-Link und `sitemap.xml`. Ohne sie zeigt das Vorschaubild beim Teilen auf `localhost`, und die Sitemap bleibt leer.

8. Klicke auf **Save and Deploy**.
9. Nach dem Build ist die Seite unter `https://bonn2000-website.<dein-konto>.workers.dev` erreichbar.

Ab jetzt baut jeder Push auf `main` die Seite neu und stellt sie online.

**Node.js:** `.node-version` legt Version 24 fest (wie lokal). Das Build-Image von Cloudflare bringt Node 24 und alle nötigen Werkzeuge mit.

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
5. Die Build-Variable `NEXT_PUBLIC_SITE_URL` auf `https://eure-domain.de` setzen und einen neuen Build anstoßen, am einfachsten mit dem nächsten Push.

## 4. Inhalte aktualisieren

| Was | Wie |
|---|---|
| Stücke, Texte, Cover | Dateien in `content/` ändern, committen, pushen. Die Cover-Varianten entstehen beim Build automatisch. |
| Audio-Maps (Musikreaktion) | Master-Dateien liegen nur lokal in `masters/` und kommen nie ins Repo. Lokal `npm run analyze-audio` ausführen (WAV geht direkt, MP3 braucht `brew install ffmpeg`), dann `public/audio-maps/` committen. |
| Logo | `content/brand/logo.png` ersetzen, `npm run brand-assets` ausführen und die Ergebnisse committen. |

## 5. Alternative: GitHub Pages

GitHub Pages veröffentlicht private Repositories nur mit einem **kostenpflichtigen GitHub-Plan** (Pro, Team oder Enterprise). Dann reicht ein Workflow unter `.github/workflows/pages.yml`:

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
          cache: npm
      - run: npm ci
      - run: npm run build
        env:
          NEXT_PUBLIC_SITE_URL: https://eure-domain.de
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with:
          path: out
      - uses: actions/deploy-pages@v5
```

Dazu unter **Settings → Pages → Source** „GitHub Actions“ wählen.

**Einschränkungen gegenüber Cloudflare:**
- **Eigene Domain:** Ohne eigene Domain läge die Seite unter `/<repo-name>/`. Dann müsste in `next.config.ts` ein `basePath` gesetzt werden; mit eigener Domain entfällt das.
- **`public/_headers`:** wird von GitHub Pages ignoriert, Sicherheits- und Cache-Header fallen also weg.

## 6. Wenn etwas schiefgeht

| Problem | Ursache |
|---|---|
| Build: Worker-Name passt nicht | Name im Dashboard ≠ `name` in `wrangler.jsonc` |
| Vorschaubild beim Teilen fehlt oder zeigt auf localhost | `NEXT_PUBLIC_SITE_URL` nicht gesetzt |
| Custom Domain lässt sich nicht anlegen | Zone noch nicht **Active**, oder es gibt noch einen CNAME-Eintrag für den Namen |
| Seite nach Nameserver-Umzug weg | DNS-Einträge unvollständig übernommen (Schritt 3.1) oder DNSSEC war noch aktiv |
