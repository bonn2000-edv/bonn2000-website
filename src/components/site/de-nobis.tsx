import { ContourLines } from "@/components/ornaments";
import { Missing } from "./missing";
import { SectionHeading } from "./section-heading";

export function DeNobis({ aboutHtml }: { aboutHtml: string | null }) {
  return (
    <section id="de-nobis" aria-labelledby="de-nobis-title" className="relative isolate overflow-hidden border-t border-line">
      <ContourLines className="pointer-events-none absolute -right-40 top-8 -z-10 w-[40rem] max-w-none text-line opacity-25 sm:-right-24" />
      <div className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
        <SectionHeading id="de-nobis-title" chapter={2} latin="De nobis" german="Über uns" />
        {/* Kurzer Text, starke Form: erster Absatz als Leitsatz in der Inschrift-Schrift */}
        <div className="richtext max-w-3xl text-lg text-muted sm:text-xl [&_p:first-child]:mb-8 [&_p:first-child]:font-display [&_p:first-child]:text-2xl [&_p:first-child]:leading-snug [&_p:first-child]:tracking-[0.1em] [&_p:first-child]:text-fg [&_p:first-child]:uppercase sm:[&_p:first-child]:text-4xl">
          {aboutHtml ? <div dangerouslySetInnerHTML={{ __html: aboutHtml }} /> : <Missing what="Text in content/texte/about.md" />}
        </div>
      </div>
    </section>
  );
}
