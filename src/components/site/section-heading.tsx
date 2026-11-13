import { Inscription } from "@/components/inscription";
import { toRoman } from "@/lib/inscription";

/** Lateinischer Sektionsname mit Kapitelzahl und verständlicher deutscher Unterzeile; id für aria-labelledby */
export function SectionHeading({ id, chapter, latin, german }: { id: string; chapter: number; latin: string; german: string }) {
  return (
    <header className="mb-10 space-y-3 sm:mb-14">
      <p className="meta flex items-center gap-3" aria-hidden="true">
        <span>{toRoman(chapter)}</span>
        <span className="h-px w-10 bg-line" />
      </p>
      <Inscription as="h2" id={id} text={latin} className="block text-3xl text-fg sm:text-5xl" />
      <p className="meta">{german}</p>
    </header>
  );
}
