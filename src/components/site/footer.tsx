import Link from "next/link";
import { Inscription } from "@/components/inscription";
import { Meander } from "@/components/ornaments";
import { ConsentRevoke } from "@/components/player/consent-revoke";
import { SITE } from "@/config/site";
import { toRoman } from "@/lib/inscription";

const linkClass = "smallcaps inline-flex min-h-11 items-center text-[0.9375rem] text-muted underline decoration-line underline-offset-4 transition-colors hover:text-fg";

/** Kolophon: Name und Jahr links, Rechtliches rechts, auf demselben Raster wie die Sektionen */
export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-[1280px] grid-cols-12 gap-x-6 gap-y-6 px-6 py-12 md:px-10 xl:gap-x-8">
        <div className="col-span-12 space-y-4 md:col-span-4">
          <p className="space-y-1 text-meta">
            <Inscription text={SITE.name} className="block text-sm" />
            <Inscription text={`Anno ${toRoman(SITE.year)}`} className="block text-xs" />
          </p>
          {/* w-auto: Breite aus dem Seitenverhältnis, sonst zentriert die SVG den Mäander mit Einzug */}
          <Meander units={12} className="h-3 w-auto text-line opacity-60" />
        </div>
        <nav aria-label="Rechtliches" className="col-span-12 md:col-span-8 md:col-start-5">
          <ul className="flex flex-wrap gap-x-8">
            <li>
              <Link href="/impressum" className={linkClass}>Impressum</Link>
            </li>
            <li>
              <Link href="/datenschutz" className={linkClass}>Datenschutz</Link>
            </li>
            <li>
              <ConsentRevoke className={`${linkClass} cursor-pointer`} idleClassName="gloss inline-flex min-h-11 items-center" />
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
