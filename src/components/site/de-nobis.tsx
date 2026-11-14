import { ContourLines } from "@/components/ornaments";
import { Missing } from "./missing";
import { Section } from "./section";

export function DeNobis({ aboutHtml }: { aboutHtml: string | null }) {
  return (
    <Section id="de-nobis" latin="De nobis" german="Über uns" aside={<ContourLines className="w-full max-w-72 text-line opacity-30" />}>
      {aboutHtml ? (
        // Leitsatz und Initiale: .about in globals.css
        <div className="about richtext max-w-[62ch] text-lg text-muted sm:text-xl" dangerouslySetInnerHTML={{ __html: aboutHtml }} />
      ) : (
        <Missing what="Text in content/texte/about.md" />
      )}
    </Section>
  );
}
