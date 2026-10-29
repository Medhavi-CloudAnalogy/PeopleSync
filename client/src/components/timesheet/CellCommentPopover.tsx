"use client";

import { useEffect, useRef } from "react";

// Small floating box shown under a time cell while it is being edited; the comment is mandatory for logged time.
export function CellCommentPopover({
  top,
  left,
  value,
  onChange,
  onClose,
}: {
  top: number;
  left: number;
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (ref.current?.contains(target)) return;
      if (target instanceof HTMLInputElement && target.getAttribute("aria-label")?.includes(" on ")) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onScroll = () => onClose();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      style={{ top, left }}
      className="fixed z-50 w-72 space-y-2 rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-lg"
    >
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={2000}
        rows={3}
        placeholder="Add comment (required)"
        aria-label="Comment (required)"
        className="w-full resize-none rounded-md border border-input bg-background px-2 py-1.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
      />
      <div className="flex items-center justify-between text-xs">
        <span className={value.trim() ? "text-muted-foreground" : "text-destructive"}>
          {value.trim() ? `${value.length}/2000` : "Comment is required"}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-foreground"
        >
          Done
        </button>
      </div>
    </div>
  );
}
