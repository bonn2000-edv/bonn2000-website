import { ArrowUpRight } from "lucide-react";
import { SITE } from "@/config/site";
import { ExternalLink } from "./external-link";
import { SectionHeading } from "./section-heading";

const secondary = [
  { href: SITE.links.spotify, name: "Spotify", note: "Künstlerprofil" },
  { href: SITE.links.instagram, name: "Instagram", note: "@bonn_zweitausend" },
];

export function Viae() {
  return (
    <section id="viae" aria-labelledby="viae-title" className="border-t border-line">
      <div className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
        <SectionHeading id="viae-title" chapter={3} latin="Viae" german="Wege · Links" />
        <ExternalLink
          href={SITE.links.soundcloud}
          icon={false}
          className="frame-double group flex w-full items-center justify-between gap-4 p-5 transition-colors hover:border-accent sm:gap-6 sm:p-10"
        >
          <span className="min-w-0 space-y-2 text-left">
            <span className="meta block">Hauptquelle für alle Stücke</span>
            <span className="inscription block text-xl text-fg sm:text-4xl lg:text-5xl">SoundCloud</span>
          </span>
          <ArrowUpRight className="size-6 shrink-0 text-line transition-colors group-hover:text-accent sm:size-10" aria-hidden="true" />
        </ExternalLink>
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {secondary.map((s) => (
            <li key={s.name}>
              <ExternalLink href={s.href} className="group flex min-h-16 w-full items-center gap-4 py-3">
                <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                  <span className="inscription text-xl text-fg transition-colors group-hover:text-accent">{s.name}</span>
                  <span className="meta truncate">{s.note}</span>
                </span>
              </ExternalLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
