import Link from "next/link";
import { Meander } from "@/components/ornaments";
import { ConsentRevoke } from "@/components/player/consent-revoke";
import { SITE } from "@/config/site";
import { toRoman } from "@/lib/inscription";

const linkClass = "inline-flex min-h-11 items-center text-muted underline decoration-line underline-offset-4 hover:text-fg";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-6xl space-y-6 px-6 py-12">
        <Meander units={12} className="h-3 w-44 text-line opacity-60" />
        <nav aria-label="Rechtliches">
          <ul className="flex flex-wrap gap-x-8 text-base">
            <li>
              <Link href="/impressum" className={linkClass}>Impressum</Link>
            </li>
            <li>
              <Link href="/datenschutz" className={linkClass}>Datenschutz</Link>
            </li>
            <li>
              <ConsentRevoke className={`${linkClass} cursor-pointer`} idleClassName="inline-flex min-h-11 items-center text-muted" />
            </li>
          </ul>
        </nav>
        <p className="meta">
          {SITE.name} · ANNO {toRoman(SITE.year)}
        </p>
      </div>
    </footer>
  );
}
