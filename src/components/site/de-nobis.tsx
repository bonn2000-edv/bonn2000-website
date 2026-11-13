import { ContourLines } from "@/components/ornaments";
import { Missing } from "./missing";
import { SectionHeading } from "./section-heading";

export function DeNobis({ aboutHtml }: { aboutHtml: string | null }) {
  return (
    <section id="de-nobis" aria-labelledby="de-nobis-title" className="relative isolate overflow-hidden border-t border-line">
      <ContourLines className="pointer-events-none absolute -right-40 top-8 -z-10 w-[40rem] max-w-none text-line opacity-25 sm:-right-24" />
      <div className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
        <SectionHeading id="de-nobis-title" chapter={2} latin="De nobis" german="Über uns" />
        <div className="richtext max-w-prose text-lg">
          {aboutHtml ? <div dangerouslySetInnerHTML={{ __html: aboutHtml }} /> : <Missing what="Text in content/texte/about.md" />}
        </div>
      </div>
    </section>
  );
}
