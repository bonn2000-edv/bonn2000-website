"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { SITE } from "@/config/site";
import { emitPlayerEvent as emit, type PlayerEventDetail } from "@/lib/player-events";

export type PlayerTrack = { slug: string; titel: string; soundcloudUrl: string; coverSrc?: string; bpm?: number };

// --- Einwilligung: der einzige Eintrag, den die Seite lokal speichert ------------------------
const CONSENT_KEY = "bonn2000.soundcloud-consent";
const CONSENT_EVENT = "bonn2000:consent";
/** So lange darf das Widget bis READY brauchen, dann zeigt die Leiste den Weg zu SoundCloud */
const READY_TIMEOUT_MS = 20_000;
function readConsent() {
  try {
    return localStorage.getItem(CONSENT_KEY) === "granted";
  } catch {
    return false;
  }
}
function subscribeConsent(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CONSENT_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CONSENT_EVENT, onChange);
  };
}

// --- Widget-API: wird erst nach der Einwilligung geladen ------------------------------------
let apiPromise: Promise<void> | null = null;
function loadWidgetApi(): Promise<void> {
  apiPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://w.soundcloud.com/player/api.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      apiPromise = null;
      reject(new Error("SoundCloud-Widget-API nicht erreichbar"));
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}

const WIDGET_PARAMS = { color: "#a5b142", show_artwork: false, show_user: true, sharing: false, buying: false, download: false, visual: false };
export function widgetSrc(url: string, autoPlay: boolean) {
  const params = new URLSearchParams({ url, auto_play: String(autoPlay) });
  for (const [k, v] of Object.entries(WIDGET_PARAMS)) params.set(k, String(v));
  return `https://w.soundcloud.com/player/?${params}`;
}

/** Index in tracks; null = ganzes SoundCloud-Profil (solange tracks.json fehlt) */
type Source = number | null;
type Status = "off" | "loading" | "ready" | "error";

type PlayerContextValue = {
  tracks: PlayerTrack[];
  consent: boolean;
  status: Status;
  /** api.js geladen: erst dann darf das iframe eingefügt werden */
  apiReady: boolean;
  playing: boolean;
  current: Source;
  nowTitle: string | null;
  /** zählt hoch, wenn ohne Einwilligung abgespielt werden soll: Die Leiste holt dann den Fokus */
  attention: number;
  initial: { source: Source; autoPlay: boolean };
  play: (source: Source) => void;
  pause: () => void;
  next: () => void;
  grantConsent: () => void;
  revokeConsent: () => void;
  attachWidget: (iframe: HTMLIFrameElement) => () => void;
  sourceUrl: (source: Source) => string;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer außerhalb von <PlayerProvider>");
  return ctx;
}

export function PlayerProvider({ tracks, children }: { tracks: PlayerTrack[]; children: ReactNode }) {
  const first: Source = tracks.length ? 0 : null;
  const consent = useSyncExternalStore(subscribeConsent, readConsent, () => false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState<Source>(first);
  const [nowTitle, setNowTitle] = useState<string | null>(null);
  const [attention, setAttention] = useState(0);
  const [initial, setInitial] = useState({ source: first, autoPlay: false });

  const widgetRef = useRef<SC.Widget | null>(null);
  const loadedRef = useRef<Source>(first);
  /** Wunsch, der vor der Einwilligung oder während des Ladens kam; undefined = keiner */
  const pendingRef = useRef<Source | undefined>(undefined);

  const sourceUrl = useCallback(
    (source: Source) => (source === null ? SITE.soundcloudProfileWidgetUrl : tracks[source].soundcloudUrl),
    [tracks],
  );
  const slugOf = useCallback((source: Source) => (source === null ? null : tracks[source]?.slug ?? null), [tracks]);

  const loadInto = useCallback(
    (source: Source) => {
      const widget = widgetRef.current;
      if (!widget) return;
      loadedRef.current = source;
      setCurrent(source);
      setNowTitle(null);
      widget.load(sourceUrl(source), { ...WIDGET_PARAMS, auto_play: true });
    },
    [sourceUrl],
  );

  const play = useCallback(
    (source: Source) => {
      if (!readConsent()) {
        pendingRef.current = source;
        setAttention((n) => n + 1);
      } else if (!widgetRef.current) {
        pendingRef.current = source;
      } else if (source === loadedRef.current) {
        widgetRef.current.play();
      } else {
        loadInto(source);
      }
    },
    [loadInto],
  );

  const pause = useCallback(() => widgetRef.current?.pause(), []);

  const next = useCallback(() => {
    const cur = loadedRef.current;
    if (cur === null || tracks.length < 2) widgetRef.current?.next();
    else loadInto((cur + 1) % tracks.length);
  }, [loadInto, tracks.length]);

  const grantConsent = useCallback(() => {
    const source = pendingRef.current === undefined ? first : pendingRef.current;
    pendingRef.current = undefined;
    loadedRef.current = source;
    setCurrent(source);
    setInitial({ source, autoPlay: true });
    try {
      localStorage.setItem(CONSENT_KEY, "granted");
    } catch {
      // ohne Speicher gilt die Einwilligung nur für diesen Seitenaufruf
    }
    window.dispatchEvent(new Event(CONSENT_EVENT));
  }, [first]);

  const revokeConsent = useCallback(() => {
    try {
      localStorage.removeItem(CONSENT_KEY);
    } catch {
      // nichts gespeichert, nichts zu löschen
    }
    // Neu laden entfernt iframe und api.js vollständig
    window.location.reload();
  }, []);

  // api.js muss vor dem iframe da sein, sonst verpasst die API das READY des Widgets
  const [apiReady, setApiReady] = useState(false);
  useEffect(() => {
    if (!consent) return;
    let alive = true;
    loadWidgetApi().then(
      () => alive && setApiReady(true),
      () => alive && setError(true),
    );
    return () => {
      alive = false;
    };
  }, [consent]);

  // Meldet sich das Widget nie (Blocker, schwaches Netz), stünde sonst endlos „lädt …“ da; ein spätes READY hebt das auf
  useEffect(() => {
    if (!consent || ready || error) return;
    const timer = window.setTimeout(() => setError(true), READY_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [consent, ready, error]);

  /** Bindet das gerade eingefügte iframe; nur aufrufen, wenn apiReady */
  const attachWidget = useCallback(
    (iframe: HTMLIFrameElement) => {
      if (!window.SC) return () => {};
      const widget = window.SC.Widget(iframe);
      const E = window.SC.Widget.Events;
      const updateTitle = () => widget.getCurrentSound((s) => setNowTitle(s?.title ?? null));
      const detail = (type: PlayerEventDetail["type"], e?: SC.AudioEvent): PlayerEventDetail => ({ type, positionMs: e?.currentPosition, relative: e?.relativePosition, slug: slugOf(loadedRef.current) });
      // READY kommt auch nach jedem widget.load() erneut
      widget.bind(E.READY, () => {
        widgetRef.current = widget;
        setReady(true);
        setError(false);
        updateTitle();
        const wanted = pendingRef.current;
        pendingRef.current = undefined;
        if (wanted === undefined) return;
        if (wanted === loadedRef.current) widget.play();
        else loadInto(wanted);
      });
      widget.bind(E.PLAY, (e) => {
        setPlaying(true);
        updateTitle();
        emit(detail("play", e));
      });
      widget.bind(E.PAUSE, (e) => {
        setPlaying(false);
        emit(detail("pause", e));
      });
      widget.bind(E.SEEK, (e) => emit(detail("seek", e)));
      widget.bind(E.PLAY_PROGRESS, (e) => emit(detail("progress", e)));
      widget.bind(E.FINISH, () => {
        setPlaying(false);
        emit(detail("finish"));
        const cur = loadedRef.current;
        if (cur !== null && cur < tracks.length - 1) loadInto(cur + 1);
      });
      return () => {
        for (const event of Object.values(E)) widget.unbind(event);
        widgetRef.current = null;
      };
    },
    [loadInto, slugOf, tracks.length],
  );

  const status: Status = !consent ? "off" : error ? "error" : ready ? "ready" : "loading";
  const value: PlayerContextValue = {
    tracks,
    consent,
    status,
    apiReady,
    playing,
    current,
    nowTitle,
    attention,
    initial,
    play,
    pause,
    next,
    grantConsent,
    revokeConsent,
    attachWidget,
    sourceUrl,
  };
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}
