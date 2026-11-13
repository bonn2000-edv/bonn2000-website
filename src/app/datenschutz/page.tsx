import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { Missing } from "@/components/site/missing";

export const metadata: Metadata = { title: "Datenschutz · BONN·2000" };

export default function DatenschutzPage() {
  return (
    <LegalPage title="Datenschutz">
      <p className="frame-double p-5 text-base text-fg">
        Entwurf: Dieser Text muss vor dem Livegang rechtlich geprüft werden.
      </p>
      <Missing what="Datenschutzerklärung (Gerüst folgt in Phase 5)" />
    </LegalPage>
  );
}
