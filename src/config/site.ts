// Feste Angaben aus BRIEF.md (Quellen) und der einmaligen oEmbed-Abfrage zur Entwicklungszeit
export const SITE = {
  name: "BONN·2000",
  year: 2026,
  /** Öffentliche Adresse, z. B. https://… (Build-Variable NEXT_PUBLIC_SITE_URL; kein Geheimnis). Fehlt: [[FEHLT: Domain]] */
  url: process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || null,
  // aus der Selbstbeschreibung der Band (content/texte/about.md)
  description: "Two friends from Bonn. One obsession: rhythm. Groovy, hypnotic electronic music: techno, acid, psytrance and whatever comes next.",
  links: {
    soundcloud: "https://soundcloud.com/bonn2000-218961695",
    spotify: "https://open.spotify.com/artist/6up24zZrrxdvagvEwQ05Am",
    instagram: "https://www.instagram.com/bonn_zweitausend/",
  },
  // Widget-Quelle für das ganze Profil (aus soundcloud.com/oembed), solange keine Stücke in tracks.json stehen
  soundcloudProfileWidgetUrl: "https://api.soundcloud.com/users/1619797735",
} as const;
