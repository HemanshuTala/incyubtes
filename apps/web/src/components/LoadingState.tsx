export function EventsGridSkeleton() {
  return (
    <div
      data-testid="events-loading"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      aria-label="Loading events"
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="bg-[var(--color-paper)] border border-[var(--color-border)] overflow-hidden animate-pulse"
        >
          <div className="h-52 bg-[var(--color-surface)]" />
          <div className="p-5 space-y-3">
            <div className="h-3 w-24 bg-[var(--color-surface)]" />
            <div className="h-6 w-3/4 bg-[var(--color-surface)]" />
            <div className="h-4 w-1/2 bg-[var(--color-surface)]" />
            <div className="pt-4 border-t border-[var(--color-border)] flex justify-between">
              <div className="h-5 w-20 bg-[var(--color-surface)]" />
              <div className="h-5 w-24 bg-[var(--color-surface)]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageLoader({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="py-20 flex flex-col items-center justify-center text-[var(--color-ink-muted)]">
      <div className="w-7 h-7 border-2 border-[var(--color-border)] border-t-[var(--color-accent)] rounded-full animate-spin mb-3" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
