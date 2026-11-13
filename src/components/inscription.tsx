import type { ElementType } from "react";
import { cn } from "@/lib/utils";
import { toInscription } from "@/lib/inscription";

type InscriptionProps = {
  text: string;
  as?: ElementType;
  className?: string;
};

/**
 * Überschrift im Inschriftenstil. Sichtbar ist die gesetzte Form (DE·NOBIS),
 * Screenreader lesen den Klartext (De nobis).
 */
export function Inscription({ text, as: Tag = "span", className }: InscriptionProps) {
  return (
    <Tag className={cn("inscription", className)}>
      <span aria-hidden="true">{toInscription(text)}</span>
      <span className="sr-only">{text}</span>
    </Tag>
  );
}
