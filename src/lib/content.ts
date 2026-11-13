// Liest content/ beim Build (nur in Server-Komponenten verwenden)
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { marked } from "marked";

// CONTENT_DIR wie in den Skripten überschreibbar (z. B. für Tests mit Beispielinhalten außerhalb des Repos)
const CONTENT_DIR = path.resolve(process.cwd(), process.env.CONTENT_DIR ?? "content");

export type Track = {
  slug: string;
  titel: string;
  soundcloudUrl: string;
  spotifyUrl?: string;
  cover?: string;
  jahr: number;
  bpm?: number;
};

/** Cover-Varianten, die scripts/build-covers.mjs nach public/covers/ schreibt */
export const COVER_WIDTHS = [320, 640, 960] as const;

async function exists(file: string) {
  return access(file).then(
    () => true,
    () => false,
  );
}

function fail(message: string): never {
  throw new Error(`content/tracks.json: ${message}`);
}

/** Stücke aus content/tracks.json; fehlt die Datei, ist die Liste leer. Ungültige Einträge brechen den Build ab. */
export async function getTracks(): Promise<Track[]> {
  const file = path.join(CONTENT_DIR, "tracks.json");
  if (!(await exists(file))) return [];
  const data: unknown = JSON.parse(await readFile(file, "utf8"));
  if (!Array.isArray(data)) fail("erwartet wird ein Array");
  return data.map((raw, i): Track => {
    const t = raw as Record<string, unknown>;
    const where = `Eintrag ${i + 1}`;
    if (typeof t.slug !== "string" || !/^[a-z0-9-]+$/.test(t.slug)) fail(`${where}: slug fehlt oder enthält andere Zeichen als a–z, 0–9, -`);
    if (typeof t.titel !== "string" || !t.titel.trim()) fail(`${where}: titel fehlt`);
    if (typeof t.soundcloudUrl !== "string" || !t.soundcloudUrl.startsWith("https://soundcloud.com/")) fail(`${where}: soundcloudUrl muss mit https://soundcloud.com/ beginnen`);
    if (t.spotifyUrl !== undefined && (typeof t.spotifyUrl !== "string" || !t.spotifyUrl.startsWith("https://open.spotify.com/"))) fail(`${where}: spotifyUrl muss mit https://open.spotify.com/ beginnen`);
    if (typeof t.jahr !== "number" || !Number.isInteger(t.jahr)) fail(`${where}: jahr fehlt`);
    if (t.bpm !== undefined && typeof t.bpm !== "number") fail(`${where}: bpm muss eine Zahl sein`);
    if (t.cover !== undefined && typeof t.cover !== "string") fail(`${where}: cover muss ein Pfad sein`);
    return {
      slug: t.slug,
      titel: t.titel.trim(),
      soundcloudUrl: t.soundcloudUrl,
      spotifyUrl: t.spotifyUrl as string | undefined,
      cover: t.cover as string | undefined,
      jahr: t.jahr,
      bpm: t.bpm as number | undefined,
    };
  });
}

/** Gibt es für das Stück aufbereitete Cover in public/covers/? */
export async function hasCoverImages(slug: string): Promise<boolean> {
  return exists(path.join(process.cwd(), "public", "covers", `${slug}-${COVER_WIDTHS[0]}.webp`));
}

/** Text aus content/texte/<name>.md als HTML, oder null, wenn die Datei fehlt */
export async function getTextHtml(name: "claim" | "about" | "impressum"): Promise<string | null> {
  const file = path.join(CONTENT_DIR, "texte", `${name}.md`);
  if (!(await exists(file))) return null;
  const md = (await readFile(file, "utf8")).trim();
  if (!md) return null;
  const html = marked.parse(md, { async: false, breaks: true }) as string;
  // [[FEHLT: …]] im Text genauso sichtbar markieren wie <Missing> (BRIEF.md: Platzhalter klar sichtbar)
  return html.replace(/\[\[FEHLT: ([^\]]+)\]\]/g, '<span class="inline-block border border-dashed border-line px-2 py-0.5 font-mono text-sm text-muted">[[FEHLT: $1]]</span>');
}
