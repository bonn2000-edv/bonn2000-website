import type { Metadata } from "next";
import Link from "next/link";
import { Inscription } from "@/components/inscription";
import { SurveyMark } from "@/components/ornaments";

export const metadata: Metadata = { title: "Seite nicht gefunden", robots: { index: false } };

export default function NotFound() {
  return (
    <main id="inhalt" className="mx-auto flex min-h-[calc(100svh-var(--player-h)-env(safe-area-inset-bottom))] max-w-3xl flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <SurveyMark className="size-10 text-line" />
      <p className="meta">Error 404</p>
      <Inscription as="h1" text="Via non inventa" className="block text-3xl text-fg sm:text-5xl" />
      <p className="text-muted">Diese Seite gibt es nicht.</p>
      <Link
        href="/"
        className="inscription mt-4 inline-flex min-h-11 items-center border border-line px-6 text-sm text-fg transition-colors hover:border-accent hover:text-accent"
      >
        Zur Startseite
      </Link>
    </main>
  );
}
