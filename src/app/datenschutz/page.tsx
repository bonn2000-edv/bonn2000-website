import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { Missing } from "@/components/site/missing";

export const metadata: Metadata = {
  title: "Datenschutz",
  description: "Datenschutzerklärung von BONN·2000: Hosting, SoundCloud-Player mit Zwei-Klick-Lösung, externe Links, Ihre Rechte.",
};

// Gerüst: beschreibt das technisch geprüfte Verhalten der Seite; die rechtliche Bewertung fehlt bewusst
export default function DatenschutzPage() {
  return (
    <LegalPage title="Datenschutz">
      <p className="frame-double p-5 text-base text-fg">
        <strong>Entwurf.</strong> Dieser Text ist ein technisches Gerüst und muss vor dem Livegang rechtlich geprüft und ergänzt werden.
      </p>

      <h2>Verantwortlich</h2>
      <p>
        <Missing what="Name, Anschrift und E-Mail der verantwortlichen Person (wie im Impressum)" />
      </p>

      <h2>Überblick</h2>
      <p>
        Diese Website besteht aus statischen Dateien. Sie setzt keine Cookies und nutzt weder Tracking noch Analysedienste. Die Schriften
        werden vom selben Server ausgeliefert wie die Seite; beim Aufruf werden keine Daten an Google oder andere Schriftanbieter übertragen.
      </p>

      <h2>Hosting</h2>
      <p>
        Die Website wird über Cloudflare ausgeliefert. Beim Aufruf verarbeitet der Hoster die technisch notwendigen Verbindungsdaten, etwa
        IP-Adresse, Zeitpunkt, angefragte Datei und Browserkennung, um die Seite auszuliefern und vor Angriffen zu schützen.
      </p>
      <p>
        <Missing what="Anbieterangaben, Rechtsgrundlage, Speicherdauer und Auftragsverarbeitungsvertrag mit Cloudflare" />
      </p>

      <h2>SoundCloud-Player</h2>
      <p>
        Die Musik wird über den Player von SoundCloud abgespielt (SoundCloud Global Limited &amp; Co. KG, Karl-Marx-Strasse 101, 12043 Berlin).
        Der Player ist zunächst nicht geladen. Erst wenn Sie in der Player-Leiste auf „Laden“ klicken, lädt Ihr Browser den Player und ein
        Steuerungsskript von w.soundcloud.com. Dabei werden unter anderem Ihre IP-Adresse und Angaben zu Ihrem Browser an SoundCloud
        übertragen; SoundCloud kann eigene Cookies setzen. Vor diesem Klick findet keine Verbindung zu SoundCloud statt.
      </p>
      <p>
        Ihre Entscheidung wird ausschließlich lokal in Ihrem Browser gespeichert (Eintrag <code>bonn2000.soundcloud-consent</code> im
        localStorage), damit der Player beim nächsten Besuch ohne erneute Nachfrage bereitsteht. Sie können die Einwilligung jederzeit über
        „SoundCloud-Einwilligung widerrufen“ am Seitenende zurücknehmen; der Eintrag wird dann gelöscht und der Player entfernt.
      </p>
      <p>
        Weitere Informationen:{" "}
        <a href="https://soundcloud.com/pages/privacy" target="_blank" rel="noopener noreferrer">
          Datenschutzerklärung von SoundCloud
        </a>
        .
      </p>
      <p>
        <Missing what="Rechtsgrundlage der Einwilligung und Hinweise zur Datenübermittlung in Drittländer" />
      </p>

      <h2>Externe Links</h2>
      <p>
        Die Seite verlinkt auf SoundCloud, Spotify und Instagram. Es handelt sich um einfache Links ohne eingebettete Inhalte: Daten werden
        erst übertragen, wenn Sie einem Link folgen. Dann gilt die Datenschutzerklärung des jeweiligen Anbieters.
      </p>

      <h2>Ihre Rechte</h2>
      <p>Nach der Datenschutz-Grundverordnung haben Sie insbesondere folgende Rechte:</p>
      <ul>
        <li>Auskunft (Art. 15 DSGVO)</li>
        <li>Berichtigung (Art. 16 DSGVO)</li>
        <li>Löschung (Art. 17 DSGVO)</li>
        <li>Einschränkung der Verarbeitung (Art. 18 DSGVO)</li>
        <li>Datenübertragbarkeit (Art. 20 DSGVO)</li>
        <li>Widerspruch (Art. 21 DSGVO)</li>
        <li>Widerruf einer Einwilligung mit Wirkung für die Zukunft (Art. 7 Abs. 3 DSGVO)</li>
        <li>Beschwerde bei einer Datenschutz-Aufsichtsbehörde (Art. 77 DSGVO)</li>
      </ul>

      <h2>Stand</h2>
      <p>
        <Missing what="Datum nach der rechtlichen Prüfung" />
      </p>
    </LegalPage>
  );
}
