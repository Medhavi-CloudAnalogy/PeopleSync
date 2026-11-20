"use client";

import { useEffect, useRef, useState } from "react";

type SubObjectiveProgressSliderProps = {
  name: string;
  progress: number;
  disabled?: boolean;
  onSave: (progress: number) => Promise<void>;
};

export default function SubObjectiveProgressSlider({
  name,
  progress,
  disabled = false,
  onSave,
}: SubObjectiveProgressSliderProps) {
  const [draft, setDraft] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const savedValue = useRef(progress);
  const value = draft ?? progress;

  useEffect(() => {
    if (!saving) {
      savedValue.current = progress;
    }
  }, [progress, saving]);

  const saveProgress = async () => {
    if (disabled || saving || value === savedValue.current) return;
    const nextValue = value;
    savedValue.current = nextValue;
    setSaving(true);
    try {
      await onSave(nextValue);
      setDraft(null);
    } catch {
      savedValue.current = progress;
      setDraft(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center justify-center gap-2">
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={value}
        aria-label={`Progress for sub-objective ${name}`}
        aria-valuetext={`${value}%`}
        disabled={disabled || saving}
        onChange={(event) => setDraft(Number(event.target.value))}
        onPointerUp={() => void saveProgress()}
        onKeyUp={() => void saveProgress()}
        onBlur={() => void saveProgress()}
        className="h-1.5 w-24 cursor-pointer accent-success focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed"
      />
      <span className="w-9 text-right text-xs font-semibold tabular-nums">{value}%</span>
    </div>
  );
}
