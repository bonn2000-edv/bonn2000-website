import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Externer Link in neuem Fenster, damit die Musik weiterläuft */
export function ExternalLink({ href, children, className, icon = true }: { href: string; children: ReactNode; className?: string; icon?: boolean }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn("inline-flex items-center gap-1", className)}>
      {children}
      {icon && <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />}
      <span className="sr-only"> (neues Fenster)</span>
    </a>
  );
}
