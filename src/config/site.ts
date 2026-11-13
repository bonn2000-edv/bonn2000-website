// Feste Angaben aus BRIEF.md (Quellen) und der einmaligen oEmbed-Abfrage zur Entwicklungszeit
export const SITE = {
  name: "BONN·2000",
  year: 2026,
  links: {
    soundcloud: "https://soundcloud.com/bonn2000-218961695",
    spotify: "https://open.spotify.com/artist/6up24zZrrxdvagvEwQ05Am",
    instagram: "https://www.instagram.com/bonn_zweitausend/",
  },
  // Widget-Quelle für das ganze Profil (aus soundcloud.com/oembed), solange keine Stücke in tracks.json stehen
  soundcloudProfileWidgetUrl: "https://api.soundcloud.com/users/1619797735",
} as const;
