import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { Missing } from "@/components/site/missing";
import { getTextHtml } from "@/lib/content";

export const metadata: Metadata = { title: "Impressum", description: "Impressum von BONN·2000 (Angaben gemäß § 18 Abs. 1 MStV)." };

export default async function ImpressumPage() {
  const html = await getTextHtml("impressum");
  return (
    <LegalPage title="Impressum">
      {html ? (
        <div dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <Missing what="Angaben gemäß § 18 Abs. 1 MStV in content/texte/impressum.md (Name und Anschrift)" />
      )}
    </LegalPage>
  );
}
