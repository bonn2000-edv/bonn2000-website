import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/site/legal-page";

export const metadata: Metadata = {
  title: "Datenschutz",
  description: "Datenschutzerklärung von BONN·2000: keine Cookies, kein Tracking, SoundCloud erst nach Klick.",
};

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

// Anbieterangaben geprüft im November 2026 (Datenschutzerklärungen von Cloudflare und SoundCloud)
export default function DatenschutzPage() {
  return (
    <LegalPage title="Datenschutz">
      {/* Nach der rechtlichen Prüfung entfernen (BRIEF.md, Abschnitt 9) */}
      <p className="meta normal-case tracking-normal">Hinweis: Vor der Veröffentlichung rechtlich prüfen lassen.</p>

      <h2>Kurz gesagt</h2>
      <p>
        Diese Website setzt keine Cookies und nutzt weder Tracking noch Analysedienste. Schriften und Bilder kommen vom eigenen Server.
        Daten fließen nur an unseren Hoster und, erst nach Ihrem Klick, an SoundCloud.
      </p>

      <h2>Verantwortlich</h2>
      <p>
        Verantwortlich sind die im <Link href="/impressum">Impressum</Link> genannten Personen.
      </p>

      <h2>Hosting</h2>
      <p>
        Die Website wird von Cloudflare ausgeliefert (Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA). Dabei verarbeitet
        Cloudflare technisch notwendige Verbindungsdaten wie IP-Adresse, Zeitpunkt, angefragte Datei und Browserkennung, um die Seite
        auszuliefern und vor Angriffen zu schützen. Rechtsgrundlage ist unser berechtigtes Interesse an einer sicheren und zuverlässigen
        Website (Art. 6 Abs. 1 lit. f DSGVO). Für Übermittlungen in die USA stützt sich Cloudflare auf seine Zertifizierung nach dem
        EU-U.S. Data Privacy Framework. Mehr dazu in der{" "}
        <a href="https://www.cloudflare.com/privacypolicy/" {...ext}>
          Datenschutzerklärung von Cloudflare
        </a>
        .
      </p>

      <h2>SoundCloud-Player</h2>
      <p>
        Die Musik spielt der Player von SoundCloud (SoundCloud Global Limited &amp; Co. KG, Karl-Marx-Strasse 101, 12043 Berlin). Er ist
        zunächst nicht geladen. Erst wenn Sie in der Player-Leiste auf „Laden“ klicken, lädt Ihr Browser den Player von SoundCloud. Dabei
        erhält SoundCloud unter anderem Ihre IP-Adresse und Angaben zu Ihrem Browser und kann eigene Cookies setzen. SoundCloud kann Daten
        auch außerhalb der EU verarbeiten, etwa in den USA; Einzelheiten und Garantien beschreibt die{" "}
        <a href="https://soundcloud.com/pages/privacy" {...ext}>
          Datenschutzerklärung von SoundCloud
        </a>
        .
      </p>
      <p>
        Rechtsgrundlage ist Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG). Damit Sie nicht bei jedem Besuch erneut
        gefragt werden, merkt sich Ihr Browser die Entscheidung im lokalen Speicher (Eintrag <code>bonn2000.soundcloud-consent</code>, kein
        Cookie; § 25 Abs. 2 Nr. 2 TDDDG). Sie können die Einwilligung jederzeit über „SoundCloud-Einwilligung widerrufen“ am Seitenende
        zurücknehmen; der Eintrag wird dann gelöscht und der Player entfernt.
      </p>

      <h2>Links zu anderen Diensten</h2>
      <p>
        Die Links zu SoundCloud, Spotify und Instagram sind einfache Links ohne eingebettete Inhalte. Daten werden erst übertragen, wenn Sie
        einem Link folgen; dann gilt die Datenschutzerklärung des jeweiligen Anbieters.
      </p>

      <h2>Ihre Rechte</h2>
      <p>
        Sie haben das Recht auf Auskunft, Berichtigung, Löschung und Einschränkung der Verarbeitung, auf Datenübertragbarkeit und Widerspruch
        (Art. 15–18, 20, 21 DSGVO) sowie auf Widerruf einer Einwilligung mit Wirkung für die Zukunft (Art. 7 Abs. 3 DSGVO). Außerdem können
        Sie sich bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO).
      </p>

      <p className="meta normal-case tracking-normal">Stand: November 2026</p>
    </LegalPage>
  );
}
