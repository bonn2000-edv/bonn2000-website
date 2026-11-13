// Feinjustierung der Musikreaktion (BRIEF.md, Abschnitt 8). Werte für Voxel Arc.
// Pegel kommen als 0–1 aus AudioSignal; rest = Ruhe/Pause, peak = volle Energie.
export const AUDIO_MAPPING = {
  /** Bass → Wellenhöhe */
  waveHeight: { rest: 0.6, peak: 1.8 },
  /** Gesamtenergie → Tempo der Wellen */
  speed: { rest: 0.3, peak: 1.2 },
  /** Höhen → Leuchten und Helligkeit */
  glow: { rest: 0.9, peak: 1.8 },
  brightness: { rest: 0.95, peak: 1.3 },
  /** Gewichtung der Bänder für die Gesamtenergie */
  energyWeights: { bass: 0.5, mid: 0.3, high: 0.2 },

  /** Kick → Welle an leicht variierender Stelle (Anteile der Szenenbreite/-höhe) */
  ripple: { x: [0.32, 0.68], y: [0.74, 0.88], strength: [0.55, 1.15] },
  /** Kicks, die länger als das her sind (z. B. nach Sprung), lösen keine Welle mehr aus */
  kickLateMs: 250,

  /** Glättung: schneller Anstieg, langsamer Abfall; bei Pause ca. 1,5 s bis zur Ruhe */
  attackMs: 35,
  releaseMs: 180,
  pauseReleaseMs: 400,

  /** Ohne Audio-Map, aber mit BPM: Puls auf jeder Zählzeit */
  pulse: { base: 0.3, accent: 0.65, decay: 6 },
  /** Weder Map noch BPM: ruhige Bewegung, beim Abspielen etwas lebhafter */
  idlePlaying: { bass: 0.42, mid: 0.38, high: 0.3, wobble: 0.12 },
} as const;

export type Levels = { bass: number; mid: number; high: number };

const lerp = (range: { rest: number; peak: number }, t: number) => range.rest + (range.peak - range.rest) * Math.min(1, Math.max(0, t));

/** Bandpegel → Voxel-Arc-Werte */
export function toVoxelValues({ bass, mid, high }: Levels) {
  const w = AUDIO_MAPPING.energyWeights;
  const energy = w.bass * bass + w.mid * mid + w.high * high;
  return {
    waveHeight: lerp(AUDIO_MAPPING.waveHeight, bass),
    speed: lerp(AUDIO_MAPPING.speed, energy),
    glow: lerp(AUDIO_MAPPING.glow, high),
    brightness: lerp(AUDIO_MAPPING.brightness, high),
  };
}
