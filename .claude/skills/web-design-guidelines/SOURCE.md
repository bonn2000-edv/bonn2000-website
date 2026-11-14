# Herkunft und Sicherheitsprüfung

- SKILL.md: https://github.com/vercel-labs/agent-skills/tree/ba46938889/skills/web-design-guidelines (Vercel, offiziell)
- guidelines.md: https://github.com/vercel-labs/web-interface-guidelines/blob/4ecfb9fb8d1d3b7009674869b3aaee2f904042e1/command.md (Lizenz: MIT)
- Geprüft am 14.11.2026: guidelines.md ist bytegleich mit dem Commit oben; reine Prüfregeln ohne Netz- oder Werkzeuganweisungen.
- Änderung gegenüber dem Original: Das Original lädt die Regeln bei jedem Aufruf per WebFetch von raw.githubusercontent.com
  und befolgt sie ungeprüft. Diese Kopie liest stattdessen die lokale, geprüfte guidelines.md (SKILL.md angepasst, Projekthinweise ergänzt).
