"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
  const [confirmValue, setConfirmValue] = useState<number | null>(null);
  const savedValue = useRef(progress);
  const value = draft ?? progress;

  useEffect(() => {
    if (!saving) {
      savedValue.current = progress;
    }
  }, [progress, saving]);

  const requestSave = () => {
    if (disabled || saving || confirmValue !== null || value === savedValue.current) return;
    setConfirmValue(value);
  };

  const saveProgress = async () => {
    if (confirmValue === null || saving) return;
    const nextValue = confirmValue;
    savedValue.current = nextValue;
    setSaving(true);
    try {
      await onSave(nextValue);
      setDraft(null);
      setConfirmValue(null);
    } catch {
      savedValue.current = progress;
      setDraft(null);
      setConfirmValue(null);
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
        onPointerUp={requestSave}
        onKeyUp={requestSave}
        className="h-1.5 w-24 cursor-pointer accent-success focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed"
      />
      <span className="w-9 text-right text-xs font-semibold tabular-nums">{value}%</span>
      <Dialog
        open={confirmValue !== null}
        onOpenChange={(open) => {
          if (!open && !saving) {
            setConfirmValue(null);
            setDraft(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update sub-objective progress?</DialogTitle>
            <DialogDescription>
              Set “{name}” to {confirmValue}%? If the parent is approved, its progress will recalculate from its sub-objectives.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={() => {
              setConfirmValue(null);
              setDraft(null);
            }}>
              Cancel
            </Button>
            <Button type="button" disabled={saving} onClick={() => void saveProgress()}>
              {saving ? "Saving..." : "Confirm update"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
