type PassVisualProps = {
  brandColor?: string;
  restaurantName: string;
  rewardName: string;
  memberName: string;
  code: string;
  stamps: number;
  goal: number;
  qrSvg?: string;
  compact?: boolean;
};

export default function PassVisual({
  brandColor = "#f97316",
  restaurantName,
  rewardName,
  memberName,
  code,
  stamps,
  goal,
  qrSvg,
  compact = false,
}: PassVisualProps) {
  const filled = stamps % goal === 0 && stamps > 0 ? goal : stamps % goal;
  const remaining = Math.max(0, goal - filled);

  return (
    <div
      className="relative overflow-hidden rounded-[26px] border border-white/15 bg-[#111015] shadow-[0_40px_90px_-40px_rgba(0,0,0,0.9)]"
      style={{ boxShadow: `0 40px 90px -40px ${brandColor}55` }}
    >
      <div
        className="flex items-center justify-between px-5 py-4"
        style={{
          background: `linear-gradient(120deg, ${brandColor} 0%, ${brandColor}bb 55%, #00000055 130%)`,
        }}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/35 text-sm font-black text-white">
            {restaurantName.charAt(0)}
          </span>
          <div className="leading-tight">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/70">
              Tarjeta de sellos
            </p>
            <p className="text-sm font-bold text-white">{restaurantName}</p>
          </div>
        </div>
        <span className="rounded-full bg-black/30 px-2.5 py-1 text-[10px] font-bold tracking-wide text-white/90">
          {remaining === 0 ? "PREMIO LISTO" : `FALTAN ${remaining}`}
        </span>
      </div>

      <div className="px-5 py-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">
          {rewardName}
        </p>
        <div className={`mt-3 grid ${goal > 8 ? "grid-cols-10" : goal > 6 ? "grid-cols-8" : "grid-cols-6"} gap-2`}>
          {Array.from({ length: goal }).map((_, index) => {
            const active = index < filled;
            return (
              <span
                key={index}
                className={`flex aspect-square items-center justify-center rounded-full border text-[10px] font-bold transition ${
                  active
                    ? "border-transparent text-ink-950"
                    : "border-dashed border-white/25 text-transparent"
                }`}
                style={active ? { background: brandColor } : undefined}
              >
                {index + 1}
              </span>
            );
          })}
        </div>

        {!compact && (
          <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{memberName}</p>
              <p className="mt-0.5 font-mono text-xs tracking-[0.2em] text-white/50">{code}</p>
            </div>
            {qrSvg ? (
              <div
                className="h-20 w-20 shrink-0 rounded-xl bg-white p-1.5 [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
            ) : (
              <div className="grid h-20 w-20 shrink-0 grid-cols-5 grid-rows-5 gap-0.5 rounded-xl bg-white p-1.5 opacity-90">
                {Array.from({ length: 25 }).map((_, index) => (
                  <span
                    key={index}
                    className={`rounded-[1px] ${
                      (index * 7) % 3 === 0 || index % 4 === 0
                        ? "bg-ink-900"
                        : "bg-transparent"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-white/10 px-5 py-3 text-[11px] text-white/45">
        <span>Válida en todas las sedes</span>
        <span>Acumula y canjea sin app</span>
      </div>
    </div>
  );
}
