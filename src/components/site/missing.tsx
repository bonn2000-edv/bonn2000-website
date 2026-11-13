import { cn } from "@/lib/utils";

/** Klar sichtbarer Platzhalter für fehlende Inhalte (BRIEF.md: nichts erfinden) */
export function Missing({ what, className }: { what: string; className?: string }) {
  return <span className={cn("inline-block border border-dashed border-line px-2 py-1 font-mono text-sm text-muted", className)}>[[FEHLT: {what}]]</span>;
}
