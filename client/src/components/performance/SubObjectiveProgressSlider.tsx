"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Info, Paperclip, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type SubObjectiveProgressSliderProps = {
  name: string;
  progress: number;
  target: number;
  disabled?: boolean;
  onSave: (progress: number, comment?: string) => Promise<void>;
};

function statusFor(progress: number) {
  if (progress === 100) return { label: "Completed", tone: "bg-success" };
  if (progress >= 70) return { label: "On track", tone: "bg-success" };
  if (progress >= 40) return { label: "Needs attention", tone: "bg-warning" };
  if (progress > 0) return { label: "At risk", tone: "bg-destructive" };
  return { label: "Not started", tone: "bg-muted-foreground" };
}

export default function SubObjectiveProgressSlider({
  name,
  progress,
  target,
  disabled = false,
  onSave,
}: SubObjectiveProgressSliderProps) {
  const [draft, setDraft] = useState<number | null>(null);
  const [checkInValue, setCheckInValue] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [saving, setSaving] = useState(false);
  const savedValue = useRef(progress);
  const value = draft ?? progress;
  const status = statusFor(checkInValue ?? progress);
  const validCheckInValue = checkInValue !== null &&
    Number.isInteger(checkInValue) &&
    checkInValue >= 0 &&
    checkInValue <= 100;

  useEffect(() => {
    if (!saving) savedValue.current = progress;
  }, [progress, saving]);

  const requestSave = () => {
    if (disabled || saving || checkInValue !== null || value === savedValue.current) return;
    setCheckInValue(value);
    setComment("");
    setShowNote(false);
    setShowHowItWorks(false);
  };

  const closeCheckIn = (open: boolean) => {
    if (open || saving) return;
    setCheckInValue(null);
    setDraft(null);
    setComment("");
    setShowNote(false);
    setShowHowItWorks(false);
  };

  const saveProgress = async () => {
    if (!validCheckInValue || checkInValue === null || saving) return;
    const nextValue = checkInValue;
    setSaving(true);
    try {
      await onSave(nextValue, comment.trim() || undefined);
      savedValue.current = nextValue;
      setDraft(null);
      setCheckInValue(null);
      setComment("");
    } catch {
      setDraft(null);
      setCheckInValue(null);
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

      <Dialog open={checkInValue !== null} onOpenChange={closeCheckIn}>
        <DialogContent
          showCloseButton
          className="flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[520px] flex-col gap-0 overflow-y-auto p-5 text-foreground sm:p-6"
        >
          <DialogHeader className="mb-4 border-b border-border pb-3 pr-10">
            <DialogTitle className="text-lg font-semibold">Progress and status</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-2 overflow-hidden rounded-md border border-border bg-background text-sm">
            <div className="flex min-w-0 items-center gap-2 px-3 py-4 sm:px-4">
              <span className="text-muted-foreground">Current value:</span>
              <span className="font-semibold tabular-nums">{progress}</span>
            </div>
            <div className="flex min-w-0 items-center gap-2 border-l border-border px-3 py-4 sm:px-4">
              <span className="text-muted-foreground">Target:</span>
              <span className="font-semibold tabular-nums">{target}</span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="min-w-0 space-y-2">
              <span className="block text-sm font-medium">New value</span>
              <span className="flex h-12 items-center rounded-md border border-input px-3 focus-within:ring-2 focus-within:ring-ring">
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  aria-label="New value"
                  value={checkInValue ?? ""}
                  disabled={saving}
                  onChange={(event) => setCheckInValue(event.target.value === "" ? Number.NaN : Number(event.target.value))}
                  className="h-full min-w-0 flex-1 bg-transparent tabular-nums outline-none"
                />
                <span className="border-l border-border pl-3 text-muted-foreground">%</span>
              </span>
            </label>

            <div className="min-w-0 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">New Status</span>
                <button
                  type="button"
                  aria-expanded={showHowItWorks}
                  onClick={() => setShowHowItWorks((visible) => !visible)}
                  className="shrink-0 text-sm text-primary hover:underline"
                >
                  How it works?
                </button>
              </div>
              <div
                role="status"
                aria-label={`New status: ${status.label}`}
                title="Status is calculated from progress"
                className="flex h-12 items-center justify-between rounded-md border border-input bg-background px-3"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden="true" className={`size-3 shrink-0 rounded-full ${status.tone}`} />
                  <span className="truncate">{status.label}</span>
                </span>
                <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              </div>
            </div>
          </div>

          {checkInValue !== null && !validCheckInValue && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              Enter a whole number from 0 to 100.
            </p>
          )}

          {showHowItWorks && (
            <p className="mt-3 rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
              Status updates automatically from the new progress value. Once the objective is approved, its progress is calculated from all of its sub-objectives.
            </p>
          )}

          <div className="mt-4">
            {showNote ? (
              <label className="block space-y-2">
                <span className="text-sm font-medium">Update note (optional)</span>
                <textarea
                  aria-label="Update note"
                  maxLength={1000}
                  rows={3}
                  value={comment}
                  disabled={saving}
                  onChange={(event) => setComment(event.target.value)}
                  className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => setShowNote(true)}
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                <Plus aria-hidden="true" className="size-5" />Add note
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled
              title="Attachments are not supported for sub-objective check-ins yet."
              className="inline-flex items-center gap-2 text-primary opacity-70"
            >
              <Paperclip aria-hidden="true" className="size-4" />
              Add Attachment
              <Info aria-hidden="true" className="size-4 text-muted-foreground" />
            </button>
            <Button type="button" disabled={saving || !validCheckInValue} onClick={() => void saveProgress()}>
              {saving ? "Checking in..." : "Check-in"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
