import { AlertCircle, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";

export function FinanceLoading({ label }: { label: string }) {
  return <ListSkeleton label={label} rows={5} className="p-4 sm:p-6 lg:p-8" />;
}

export function FinanceError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
        <span className="inline-flex items-center gap-2">
          <AlertCircle aria-hidden="true" className="size-4" />
          {message}
        </span>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        )}
      </div>
    </div>
  );
}

export function FinanceEmpty({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center px-5 py-8 text-center">
      <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Inbox aria-hidden="true" className="size-5" />
      </div>
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}

export const errorMessage = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);
