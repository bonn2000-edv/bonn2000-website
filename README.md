# BONN·2000 – Website

Die Website ist eine einzige HTML-Datei ohne Framework. Sie entsteht aus den Quellen in `site/` und den Inhalten in
`content/`.

```bash
npm run build      # schreibt site/dist/ (braucht nur Node ab 22, keine Installation)
npm run preview    # Vorschau unter http://localhost:8080
```

| Ordner oder Datei | Inhalt |
|---|---|
| `site/` | Quellen, Build-Skript und Werkzeuge. Alles Weitere steht in [`site/README.md`](site/README.md). |
| `site/dist/` | das Ergebnis: `index.html` und ein paar Begleitdateien. Diesen Ordner lädt man hoch. |
| `content/` | Tracks (`tracks.json`), Cover, Fotos, Logo, Texte |
| `DEPLOY.md` | Veröffentlichen über Cloudflare oder auf einem beliebigen Webspace |
| `BRIEF.md` | der Auftrag und seine festen Regeln |

Das Repository bleibt privat: In seiner Vorgeschichte liegt lizenzierter Komponenten-Code (React Bits Pro) der
früheren Fassung, der nicht öffentlich werden darf.
