// AudioSignal: verbindet die Widget-Ereignisse (Position, Play/Pause) mit den vorberechneten
// Audio-Maps aus public/audio-maps/ und liefert pro Animationsframe geglättete Bandpegel.
// Kein React-State: Die Szene ruft sample() in ihrer eigenen Render-Schleife auf.
import { AUDIO_MAPPING as M, type Levels } from "@/config/audio-mapping";
import { emitPlayerEvent, onPlayerEvent, type PlayerEventDetail } from "@/lib/player-events";

type AudioMap = { frameMs: number; bass: Uint8Array; mid: Uint8Array; high: Uint8Array; kicks: number[] };
type KickListener = (strength: number) => void;

const decode = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

class AudioSignal {
  private attached = false;
  private bpm = new Map<string, number>();
  private maps = new Map<string, AudioMap | null>();
  private slug: string | null = null;
  private playing = false;
  private anchorPos = 0;
  private anchorAt = 0;
  private level: Levels = { bass: 0, mid: 0, high: 0 };
  private lastSample = 0;
  private kickIndex = 0;
  private lastBeat = -1;
  private kickListeners = new Set<KickListener>();

  /** Einmal einhängen; BPM je Stück für den Puls-Fallback */
  attach(tracks: { slug: string; bpm?: number }[]) {
    for (const t of tracks) if (t.bpm) this.bpm.set(t.slug, t.bpm);
    if (this.attached) return;
    this.attached = true;
    onPlayerEvent((d) => this.onEvent(d));
  }

  onKick(listener: KickListener) {
    this.kickListeners.add(listener);
    return () => void this.kickListeners.delete(listener);
  }

  /** Abspielposition: zwischen zwei Widget-Ereignissen per performance.now() fortgeschrieben */
  private position(now: number) {
    return this.playing ? this.anchorPos + (now - this.anchorAt) : this.anchorPos;
  }

  private onEvent(d: PlayerEventDetail) {
    const now = performance.now();
    if (d.slug !== this.slug) {
      this.slug = d.slug;
      this.kickIndex = 0;
      this.lastBeat = -1;
      if (d.slug && !this.maps.has(d.slug)) void this.loadMap(d.slug);
    }
    if (typeof d.positionMs === "number") {
      const jumped = Math.abs(d.positionMs - this.position(now)) > 500;
      this.anchorPos = d.positionMs;
      this.anchorAt = now;
      if (d.type === "seek" || jumped) this.syncKickIndex();
    }
    if (d.type === "play") this.playing = true;
    if (d.type === "pause" || d.type === "finish") this.playing = false;
  }

  private async loadMap(slug: string) {
    this.maps.set(slug, null);
    try {
      const res = await fetch(`/audio-maps/${slug}.json`);
      if (!res.ok) return;
      const raw = await res.json();
      this.maps.set(slug, { frameMs: raw.frameMs, bass: decode(raw.bass), mid: decode(raw.mid), high: decode(raw.high), kicks: raw.kicks });
      this.syncKickIndex();
    } catch {
      // keine Map: Puls- bzw. Ruhe-Fallback
    }
  }

  private syncKickIndex() {
    const map = this.slug ? this.maps.get(this.slug) : null;
    if (!map) return;
    const pos = this.position(performance.now());
    let i = 0;
    while (i < map.kicks.length && map.kicks[i] < pos) i++;
    this.kickIndex = i;
  }

  private fireKick(strength: number) {
    for (const l of this.kickListeners) l(strength);
  }

  /** Zielpegel für diesen Moment (ungeglättet) */
  private target(now: number): Levels {
    if (!this.playing) return { bass: 0, mid: 0, high: 0 };
    const pos = this.position(now);
    const map = this.slug ? this.maps.get(this.slug) : null;
    if (map) {
      const f = Math.min(map.bass.length - 1, Math.max(0, Math.floor(pos / map.frameMs)));
      const levels = { bass: map.bass[f] / 255, mid: map.mid[f] / 255, high: map.high[f] / 255 };
      while (this.kickIndex < map.kicks.length && map.kicks[this.kickIndex] <= pos) {
        if (pos - map.kicks[this.kickIndex] < M.kickLateMs) this.fireKick(0.4 + 0.6 * levels.bass);
        this.kickIndex++;
      }
      return levels;
    }
    const bpm = this.slug ? this.bpm.get(this.slug) : undefined;
    if (bpm) {
      const beats = (pos * bpm) / 60000;
      const beat = Math.floor(beats);
      if (beat !== this.lastBeat) {
        if (this.lastBeat >= 0) this.fireKick(0.8);
        this.lastBeat = beat;
      }
      const pulse = Math.exp(-(beats - beat) * M.pulse.decay);
      return { bass: M.pulse.base + M.pulse.accent * pulse, mid: M.pulse.base, high: M.pulse.base * 0.8 + 0.3 * pulse };
    }
    const t = now / 1000;
    const p = M.idlePlaying;
    return { bass: p.bass + p.wobble * Math.sin(t * 1.9), mid: p.mid + p.wobble * Math.sin(t * 1.3 + 1), high: p.high + p.wobble * Math.sin(t * 2.7 + 2) };
  }

  /** Pro Animationsframe: geglättete Pegel 0–1 (schneller Anstieg, langsamer Abfall) */
  sample(now: number): Levels {
    const dt = this.lastSample ? Math.min(1000, Math.max(0, now - this.lastSample)) : 16;
    this.lastSample = now;
    const goal = this.target(now);
    const release = this.playing ? M.releaseMs : M.pauseReleaseMs;
    for (const band of ["bass", "mid", "high"] as const) {
      const tau = goal[band] > this.level[band] ? M.attackMs : release;
      this.level[band] += (goal[band] - this.level[band]) * (1 - Math.exp(-dt / tau));
    }
    return this.level;
  }

  get isPlaying() {
    return this.playing;
  }
}

export const audioSignal = new AudioSignal();

// Nur im Entwicklungsserver: Zugriff für Ende-zu-Ende-Tests (im Produktionsbuild entfernt)
if (process.env.NODE_ENV === "development" && typeof window !== "undefined") {
  (window as unknown as { __bonn2000?: object }).__bonn2000 = { audioSignal, emitPlayerEvent };
}
