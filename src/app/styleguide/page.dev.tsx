// Nur im Entwicklungsserver erreichbar (pageExtensions in next.config.ts)
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inscription } from "@/components/inscription";
import { ContourLines, Meander, SurveyMark } from "@/components/ornaments";
import { toInscription, toRoman } from "@/lib/inscription";
import { checkContrast, parseRootTokens, resolveToken, type Tokens } from "@/lib/tokens";
import { ScenePreview } from "./scene-preview";

export const metadata: Metadata = { title: "Styleguide · BONN·2000", robots: { index: false } };

type Cluster = { hex: string; share: number; nearestCover: { name: string; deltaE76: number } };
type Extraction = { sources: string[]; dominant: Cluster[]; colourful: { chromaMin: number; clusters: Cluster[] } };

const LOGO_PRIMITIVES = [
  ["night", "Grund der Medaille"],
  ["bronze", "äußerer Ring"],
  ["gold", "Inschrift BONN·2000"],
  ["silver", "feiner Innenring"],
  ["stone", "graue Maske"],
  ["acid", "grüne Punkte"],
  ["acid-glow", "leuchtende Achse"],
];
const COVER_PRIMITIVES = [
  ["bone", "Papiergrund"],
  ["oxide", "Tusche"],
  ["cover-bronze", "ANNO-Zeile"],
  ["terra", "erdiger Akzent"],
  ["verdigris", "Patina"],
  ["cover-acid", "Akzent im Artwork"],
  ["acid-hot", "greller Akzent"],
];
const SEMANTIC = [
  ["bg", "Seitengrund"],
  ["surface", "Flächen (Player, Karten)"],
  ["fg", "Fließtext"],
  ["muted", "Nebentext"],
  ["line", "Haarlinien, Rahmen"],
  ["meta", "Metadaten, ANNO"],
  ["accent", "Interaktion, Fokus"],
  ["accent-hot", "„läuft gerade“, sehr sparsam"],
];

function Section({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <section className="hairline space-y-8 pt-12">
      <header className="space-y-2">
        <Inscription as="h2" text={title} className="text-2xl text-fg" />
        <p className="meta">{sub}</p>
      </header>
      {children}
    </section>
  );
}

function Swatch({ tokens, name, role }: { tokens: Tokens; name: string; role: string }) {
  const ref = tokens.get(name)?.match(/^var\(--([\w-]+)\)$/)?.[1];
  return (
    <div className="space-y-2">
      <div className="h-16 border border-line" style={{ background: `var(--${name})` }} />
      <div className="text-sm leading-snug">
        <code className="font-mono text-fg">--{name}</code>
        {ref && <span className="text-muted"> → --{ref}</span>}
        <div className="font-mono text-xs text-meta">{resolveToken(tokens, name)}</div>
        <div className="text-muted">{role}</div>
      </div>
    </div>
  );
}

function ClusterRow({ clusters }: { clusters: Cluster[] }) {
  return (
    <div className="flex h-14 border border-line">
      {clusters.map((c) => (
        <div key={c.hex} className="min-w-0" style={{ background: c.hex, flexGrow: c.share }} title={`${c.hex} · ${c.share} %`} />
      ))}
    </div>
  );
}

export default async function StyleguidePage() {
  const root = process.cwd();
  const tokens = parseRootTokens(await readFile(path.join(root, "src/app/globals.css"), "utf8"));
  const extraction: Extraction = JSON.parse(await readFile(path.join(root, "design/palette-extraction.json"), "utf8"));
  const contrast = checkContrast(tokens);
  const grid = "grid grid-cols-2 gap-6 sm:grid-cols-4";

  return (
    <main className="mx-auto max-w-5xl space-y-16 px-6 py-16">
      <header className="space-y-4 text-center">
        <p className="inscription text-4xl tracking-wordmark text-meta sm:text-6xl">BONN·2000</p>
        <p className="meta">Styleguide · nur Entwicklung · ANNO {toRoman(2026)}</p>
      </header>

      <Section title="Voxel Arc" sub="Hero-Hintergrund in Markenfarben">
        <ScenePreview />
      </Section>

      <Section title="Farben" sub="Extraktion · Primitive · Semantik · Kontrast">
        <div className="space-y-3">
          <h3 className="text-xl">Extraktion aus {extraction.sources.join(", ")}</h3>
          <p className="text-muted">Alle Pixel, k-means k=8, Breite = Flächenanteil</p>
          <ClusterRow clusters={extraction.dominant} />
          <p className="text-muted">Nur farbige Pixel (Chroma ≥ {extraction.colourful.chromaMin}), k=6</p>
          <ClusterRow clusters={extraction.colourful.clusters} />
        </div>
        <h3 className="text-xl">Primitive · Logo (Elementfarben)</h3>
        <div className={grid}>
          {LOGO_PRIMITIVES.map(([n, r]) => <Swatch key={n} tokens={tokens} name={n} role={r} />)}
        </div>
        <h3 className="text-xl">Primitive · Cover-Palette</h3>
        <div className={grid}>
          {COVER_PRIMITIVES.map(([n, r]) => <Swatch key={n} tokens={tokens} name={n} role={r} />)}
        </div>
        <h3 className="text-xl">Semantische Tokens</h3>
        <div className={grid}>
          {SEMANTIC.map(([n, r]) => <Swatch key={n} tokens={tokens} name={n} role={r} />)}
        </div>
        <h3 className="text-xl">Kontrast (WCAG AA)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="meta">
              <tr><th className="py-2 pr-4 font-normal">Paar</th><th className="pr-4 font-normal">Probe</th><th className="pr-4 font-normal">Verhältnis</th><th className="font-normal">Verwendung</th></tr>
            </thead>
            <tbody>
              {contrast.map((c) => (
                <tr key={`${c.fg}-${c.bg}-${c.min}`} className="border-t border-line/50">
                  <td className="py-2 pr-4 font-mono text-xs">--{c.fg} / --{c.bg}</td>
                  <td className="pr-4"><span className="px-2 py-1" style={{ color: c.fgHex, background: c.bgHex }}>Aa Probe</span></td>
                  <td className="pr-4 font-mono">{c.ratio.toFixed(2)}:1 <span className={c.pass ? "text-accent" : "text-destructive"}>{c.pass ? "✓" : "✗"}</span> <span className="text-muted">≥ {c.min}</span></td>
                  <td className="text-muted">{c.use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Typografie" sub="Cinzel · EB Garamond · JetBrains Mono">
        <div className="space-y-4">
          <Inscription as="p" text="Opera" className="text-5xl text-fg" />
          <Inscription as="p" text="De nobis" className="text-3xl text-fg" />
          <Inscription as="p" text="Anno 2026" className="text-xl text-meta" />
        </div>
        <div className="max-w-prose space-y-4">
          <p>
            Mustertext aus dem Brief: Römische Steininschrift und Tuschradierung auf Travertin, verbunden mit der
            Energie eines Acid-Techno-Clubs. Die Bewegung kommt vom Hero und der Musik, nicht von vielen gleichzeitigen
            Effekten.
          </p>
          <p className="italic text-muted">EB Garamond kursiv für Hervorhebungen und Bildunterschriften.</p>
          <p className="meta">138 BPM · 06:42 · ANNO MMXXVI <span className="normal-case tracking-normal text-muted">(Beispielwerte)</span></p>
        </div>
        <p className="meta">Inschriftenregeln: Versalien, U→V, J→I, Interpunkte</p>
        <table className="text-sm" aria-label="Inschriftenregeln">
          <tbody>
            {["De nobis", "Bonn 2000", "Jupiter", "Opus 1 Remix", "Über uns"].map((t) => (
              <tr key={t}><td className="py-1 pr-6 text-muted">{t}</td><td className="inscription text-fg">{toInscription(t)}</td></tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Linien und Rahmen" sub="Haarlinie 1 px · Doppelrahmen wie auf den Covern">
        <div className="grid gap-8 sm:grid-cols-2">
          <div className="frame-double flex aspect-square flex-col items-center justify-center gap-4 p-8 text-center">
            <SurveyMark className="size-10 text-line" />
            <Inscription text="Opus 1" className="text-3xl text-fg" />
            <div className="hairline w-24" />
            <p className="meta">ANNO MMXXVI</p>
          </div>
          <div className="space-y-6">
            <div className="hairline" />
            <p className="text-muted">Haarlinie in --line (#7a6744): trennt Sektionen und Listeneinträge.</p>
            <div className="border border-line p-6 text-muted">Einfacher Rahmen 1 px</div>
            <div className="frame-double p-6 text-muted">Doppelrahmen: 2 px außen, 1 px innen</div>
          </div>
        </div>
      </Section>

      <Section title="Ornamente" sub="nur angedeutet · blass">
        <div className="grid items-center gap-10 sm:grid-cols-3">
          <Meander units={10} className="w-full text-line opacity-60" />
          <SurveyMark className="mx-auto size-16 text-line opacity-60" />
          <ContourLines className="w-full text-line opacity-40" />
        </div>
      </Section>

      <Section title="Interaktion" sub="Säuregrün nur für Interaktion und „läuft gerade“">
        <div className="flex flex-wrap items-center gap-6">
          <button type="button" className="inscription min-h-11 bg-accent px-6 text-sm text-bg transition-colors hover:bg-accent-hot">
            Hören
          </button>
          <button type="button" className="inscription min-h-11 border border-line px-6 text-sm text-fg transition-colors hover:border-accent hover:text-accent">
            SoundCloud
          </button>
          <a href="#top" className="text-accent underline decoration-line underline-offset-4 hover:decoration-accent">
            Textlink
          </a>
          <span className="flex items-center gap-3 text-sm">
            <span className="flex h-4 items-end gap-0.5" aria-hidden="true">
              {[0.6, 1, 0.4, 0.8].map((h, i) => (
                <span key={i} className="w-1 bg-accent-hot motion-safe:animate-pulse" style={{ height: `${h * 100}%`, animationDelay: `${i * 150}ms` }} />
              ))}
            </span>
            <span className="meta text-accent-hot">läuft gerade</span>
          </span>
        </div>
        <p className="text-sm text-muted">Mit der Tabulatortaste durchgehen: Jeder Fokus zeigt einen 2-px-Ring in --accent.</p>
      </Section>
    </main>
  );
}
