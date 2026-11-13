import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { Missing } from "@/components/site/missing";
import { getTextHtml } from "@/lib/content";

export const metadata: Metadata = { title: "Impressum · BONN·2000" };

export default async function ImpressumPage() {
  const html = await getTextHtml("impressum");
  return (
    <LegalPage title="Impressum">
      {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <Missing what="Angaben nach § 5 DDG in content/texte/impressum.md" />}
    </LegalPage>
  );
}
