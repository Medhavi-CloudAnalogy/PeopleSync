export default function DistributionList({
  title,
  items,
}: {
  title: string;
  items: { id: string; label: string; count: number }[];
}) {
  const max = Math.max(...items.map((item) => item.count), 1);
  return (
    <section className="rounded-lg border bg-card p-5">
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-4 space-y-3">
        {!items.length && <p className="text-sm text-muted-foreground">No employees assigned.</p>}
        {items.map((item) => (
          <div key={item.id}>
            <div className="mb-1 flex items-center justify-between gap-3 text-sm">
              <span className="truncate">{item.label}</span>
              <span className="font-medium">{item.count}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${(item.count / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
