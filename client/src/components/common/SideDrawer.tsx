"use client";

import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

type SideDrawerProps = {
  open: boolean;
  title: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
};

// Built on the shadcn Sheet so focus is trapped and Escape / overlay click close it.
export default function SideDrawer({ open, title, onClose, children, footer, maxWidthClass = "data-[side=right]:sm:max-w-[450px]" }: SideDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side="right"
        showCloseButton={false}
        aria-describedby={undefined}
        className={`w-full gap-0 border-border bg-background p-0 text-foreground ${maxWidthClass}`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-6">
          <SheetTitle className="text-base font-semibold">{title}</SheetTitle>
          <SheetClose asChild>
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Close drawer">
              <X className="size-5" />
            </Button>
          </SheetClose>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="flex h-16 shrink-0 items-center justify-end gap-3 border-t border-border bg-background px-6">{footer}</div>
        )}
      </SheetContent>
    </Sheet>
  );
}
