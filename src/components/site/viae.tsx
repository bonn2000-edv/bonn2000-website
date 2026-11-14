import { ArrowUpRight } from "lucide-react";
import { SITE } from "@/config/site";
import { cn } from "@/lib/utils";
import { ExternalLink } from "./external-link";
import { Section } from "./section";

// SoundCloud zuerst und am größten: dort liegen alle Stücke (BRIEF.md)
const LINKS = [
  { href: SITE.links.soundcloud, name: "SoundCloud", note: "alle Stücke", size: "text-[1.625rem] sm:text-5xl" },
  { href: SITE.links.spotify, name: "Spotify", note: "Künstlerprofil", size: "text-2xl sm:text-3xl" },
  { href: SITE.links.instagram, name: "Instagram", note: "@bonn_zweitausend", size: "text-2xl sm:text-3xl" },
];

export function Viae() {
  return (
    <Section id="viae" latin="Viae" german="Links">
      <ul className="border-t border-line">
        {LINKS.map((l) => (
          <li key={l.name}>
            <ExternalLink
              href={l.href}
              icon={false}
              className="group grid w-full grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 border-b border-line py-5 sm:grid-cols-[1fr_auto_auto] sm:py-7"
            >
              {/* Markennamen in Versalien, aber ohne U→V der Inschriftenregel (die gilt für Überschriften) */}
              <span className={cn("inscription block min-w-0 leading-none text-fg transition-colors group-hover:text-accent", l.size)}>{l.name}</span>
              <ArrowUpRight className="size-5 self-center text-line transition-colors group-hover:text-accent sm:order-last" aria-hidden="true" />
              <span className="gloss col-span-2 sm:col-span-1">{l.note}</span>
            </ExternalLink>
          </li>
        ))}
      </ul>
    </Section>
  );
}
