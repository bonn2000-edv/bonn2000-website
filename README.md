# BONN·2000 – Website

[BONN·2000](https://bonn2000-edv.github.io/bonn2000-website/) veröffentlicht Tracks, Profile und Booking-Kontakt auf einer deutsch- und englischsprachigen Seite.

GitHub Pages liefert den Ordner [`docs/`](docs/) direkt aus. Unter **Settings → Pages → Build and deployment** ist die Quelle **Deploy from a branch** mit `main` und `/docs`. Für die Veröffentlichung braucht GitHub weder npm noch einen eigenen Workflow.

## Lokal ansehen

Im Projektverzeichnis starten und [localhost:8080](http://localhost:8080) öffnen.

```bash
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

## Änderungen veröffentlichen

1. Tracks und Medien in `content/`, Layout und Verhalten in `site/src/` bearbeiten.
2. Mit `node site/build.mjs` die Dateien in `docs/` neu erzeugen. Dafür genügt Node.js ab Version 22.
3. Die Vorschau prüfen. `node site/build.mjs --strict` prüft zusätzlich auf ausgeblendete Rechtstexte und offene Platzhalter.
4. Quellen und aktualisierte Dateien in `docs/` zusammen committen. Sobald die Änderungen auf `main` liegen, veröffentlicht GitHub Pages den Stand in `docs/`.

Die [technische Anleitung](site/README.md) beschreibt die Bildaufbereitung, den Player und die Animationen.
