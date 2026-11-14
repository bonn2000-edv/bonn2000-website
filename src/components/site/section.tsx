import type { ReactNode } from "react";
import { Inscription } from "@/components/inscription";
import { cn } from "@/lib/utils";

/**
 * Sektion auf dem 12-Spalten-Raster: lateinischer Name mit deutscher Glosse links (Spalte 1–4),
 * Inhalt rechts (Spalte 5–12). Mobil untereinander.
 */
export function Section({
  id,
  latin,
  german,
  aside,
  children,
  className,
}: {
  id: string;
  latin: string;
  german: string;
  /** leise Randnotiz oder Ornament unter dem Namen (nur ab md) */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("relative isolate border-t border-line", className)}>
      <div className="mx-auto grid max-w-[1280px] grid-cols-12 gap-x-6 px-6 py-20 sm:py-28 md:px-10 xl:gap-x-8">
        <header className="col-span-12 mb-10 md:col-span-4 md:mb-0">
          <Inscription as="h2" id={`${id}-title`} text={latin} className="block text-[2rem] leading-tight text-fg sm:text-[2.75rem]" />
          <p className="gloss mt-2 text-lg">{german}</p>
          {aside && <div className="mt-10 hidden md:block">{aside}</div>}
        </header>
        <div className="col-span-12 min-w-0 md:col-span-8 md:col-start-5">{children}</div>
      </div>
    </section>
  );
}
