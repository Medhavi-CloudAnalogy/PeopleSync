"use client";

import { useEffect, useId } from "react";
import { X } from "lucide-react";

type SideDrawerProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
};

export default function SideDrawer({ open, title, onClose, children, footer, maxWidthClass = "max-w-[450px]" }: SideDrawerProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="fixed inset-0 z-50 overflow-hidden">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
        <div className={`relative flex w-screen ${maxWidthClass} flex-col border-l border-border bg-background text-foreground shadow-2xl`}>
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-6">
            <h3 id={titleId} className="text-base font-semibold text-foreground">
              {title}
            </h3>
            <button
              type="button"
              aria-label="Close drawer"
              onClick={onClose}
              className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="size-5" />
            </button>
          </div>
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">{children}</div>
          {footer && (
            <div className="flex h-16 shrink-0 items-center justify-end gap-3 border-t border-border bg-background px-6">{footer}</div>
          )}
        </div>
      </div>
    </div>
  );
}
