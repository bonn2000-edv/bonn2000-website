import type { ElementType } from "react";
import { cn } from "@/lib/utils";
import { toInscription } from "@/lib/inscription";

type InscriptionProps = {
  text: string;
  as?: ElementType;
  id?: string;
  className?: string;
};

/**
 * Überschrift im Inschriftenstil. Sichtbar ist die gesetzte Form (DE·NOBIS),
 * Screenreader lesen den Klartext (De nobis).
 */
export function Inscription({ text, as: Tag = "span", id, className }: InscriptionProps) {
  return (
    // translate="no": Namen und lateinische Titel nicht automatisch übersetzen lassen
    <Tag id={id} className={cn("inscription", className)} translate="no">
      {/* Nach jedem Interpunkt eine unsichtbare Umbruchstelle, sonst brechen lange Titel nicht um */}
      <span aria-hidden="true">{toInscription(text).replaceAll("·", "·\u200B")}</span>
      <span className="sr-only">{text}</span>
    </Tag>
  );
}
