"use client";

import Image from "next/image";
import { useState } from "react";
import { VoxelScene } from "@/components/voxel-scene";
import logo from "../../../content/brand/logo.svg";

const COLORS = [
  { value: "var(--bronze)", label: "Bronze · Logo-Ring" },
  { value: "var(--gold)", label: "Gold · Logo-Inschrift" },
  { value: "var(--cover-bronze)", label: "Bronze · Cover" },
];
const ACCENTS = [
  { value: "var(--acid-glow)", label: "Säuregrün · Logo-Achse" },
  { value: "var(--acid-hot)", label: "acid_hot · Cover" },
];

function Choice({ options, value, onChange, legend }: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  legend: string;
}) {
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="meta mb-2 w-full">{legend}</legend>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className="flex min-h-11 items-center gap-2 border border-line px-3 text-sm text-muted transition-colors hover:text-fg aria-pressed:border-accent aria-pressed:text-fg"
        >
          <span className="size-3 border border-line" style={{ background: o.value }} aria-hidden="true" />
          {o.label}
        </button>
      ))}
    </fieldset>
  );
}

export function ScenePreview() {
  const [color, setColor] = useState(COLORS[0].value);
  const [accent, setAccent] = useState(ACCENTS[0].value);
  return (
    <div className="space-y-6">
      <div className="frame-double relative h-[70vh] min-h-[28rem] overflow-hidden bg-bg">
        <VoxelScene className="absolute inset-0" color={color} accentColor={accent} />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-6 px-6 text-center">
          <Image src={logo} alt="BONN·2000" className="size-40 sm:size-52" loading="eager" />
          <p className="max-w-md text-muted">[[FEHLT: Claim aus content/texte/claim.md]]</p>
        </div>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <Choice legend="Voxel-Farbe (color)" options={COLORS} value={color} onChange={setColor} />
        <Choice legend="Akzent (accentColor)" options={ACCENTS} value={accent} onChange={setAccent} />
      </div>
      <p className="text-sm text-muted">
        Hintergrund = <code className="font-mono text-meta">--bg</code>, grain 0,35 (Vorgabe 0,25), interactive an.
        Mit der Maus über die Fläche fahren oder klicken: Die Szene schlägt Wellen.
      </p>
    </div>
  );
}
