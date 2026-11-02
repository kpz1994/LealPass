export default function PanelSkeleton() {
  return (
    <main className="min-h-screen bg-ink-950">
      <div className="sticky top-0 z-40 border-b border-white/10 bg-ink-950/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 animate-pulse rounded-xl bg-white/10" />
            <div className="space-y-1.5">
              <div className="h-3 w-40 animate-pulse rounded bg-white/10" />
              <div className="h-2 w-56 animate-pulse rounded bg-white/5" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="h-8 w-24 animate-pulse rounded-full bg-white/5" />
            <div className="h-8 w-20 animate-pulse rounded-full bg-brand-500/25" />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-8 px-5 py-10 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="glass rounded-2xl p-5">
              <div className="h-2.5 w-24 animate-pulse rounded bg-white/10" />
              <div className="mt-3 h-7 w-20 animate-pulse rounded bg-white/10" />
              <div className="mt-2 h-2 w-28 animate-pulse rounded bg-white/5" />
            </div>
          ))}
        </div>

        <div className="glass rounded-[28px] p-6 lg:p-8">
          <div className="h-4 w-64 animate-pulse rounded bg-white/10" />
          <div className="mt-2 h-3 w-80 animate-pulse rounded bg-white/5" />
          <div className="mt-6 space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-12 animate-pulse rounded-xl bg-white/[0.04]" />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
