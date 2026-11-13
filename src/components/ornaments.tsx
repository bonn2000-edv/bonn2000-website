// Römische Ornamentik, nur angedeutet: blass einsetzen (z. B. text-line opacity-40).
// Alle Ornamente sind dekorativ und für Screenreader ausgeblendet.
type OrnamentProps = { className?: string };

const svgProps = {
  "aria-hidden": true,
  focusable: false,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1,
  vectorEffect: "non-scaling-stroke",
} as const;

/** Mäander-Fragment: eine Reihe Hakenschlüssel auf einer Grundlinie */
export function Meander({ units = 8, className }: OrnamentProps & { units?: number }) {
  const keys = Array.from({ length: units }, (_, i) => `M${i * 12 + 1} 11v-10h8v6h-4v-3h2`).join("");
  return (
    <svg viewBox={`0 0 ${units * 12} 13`} className={className} {...svgProps}>
      <path d={`${keys}M0 12.5H${units * 12}`} />
    </svg>
  );
}

/** Vermessungszeichen: Fadenkreuz mit Ring */
export function SurveyMark({ className }: OrnamentProps) {
  return (
    <svg viewBox="0 0 40 40" className={className} {...svgProps}>
      <circle cx="20" cy="20" r="7" />
      <path d="M20 3v11M20 26v11M3 20h11M26 20h11M20 18.5v3M18.5 20h3" />
    </svg>
  );
}

/** Konturlinien wie auf einer Höhenkarte (deterministisch erzeugt) */
export function ContourLines({ rings = 6, className }: OrnamentProps & { rings?: number }) {
  const paths = Array.from({ length: rings }, (_, k) => {
    const base = 18 + k * 15;
    const pts = Array.from({ length: 73 }, (_, i) => {
      const t = (i / 72) * Math.PI * 2;
      const r = base * (1 + 0.09 * Math.sin(3 * t + k * 0.7) + 0.05 * Math.sin(5 * t + 1.3 * k));
      return `${(r * Math.cos(t)).toFixed(1)} ${(r * 0.72 * Math.sin(t)).toFixed(1)}`;
    });
    return `M${pts.join("L")}Z`;
  });
  const extent = 18 + rings * 15 + 12;
  return (
    <svg viewBox={`${-extent} ${-extent * 0.72} ${extent * 2} ${extent * 1.44}`} className={className} {...svgProps}>
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
