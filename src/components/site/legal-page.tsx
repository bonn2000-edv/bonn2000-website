import Link from "next/link";
import type { ReactNode } from "react";
import { Inscription } from "@/components/inscription";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main id="inhalt" className="mx-auto max-w-3xl px-6 py-14 sm:py-20">
      <Link href="/" className="smallcaps inline-flex min-h-11 items-center text-[0.9375rem] text-muted transition-colors hover:text-fg">
        ← BONN·2000
      </Link>
      <Inscription as="h1" text={title} className="mt-6 block text-3xl text-fg sm:text-4xl" />
      <div className="richtext mt-10 space-y-6 text-lg">{children}</div>
    </main>
  );
}
