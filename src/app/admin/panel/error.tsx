"use client";

export default function AdminPanelError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-16">
      <div className="glass w-full max-w-lg rounded-[28px] p-8 text-center">
        <span className="chip !text-brand-300">Panel de administración</span>
        <h1 className="mt-4 font-display text-2xl font-extrabold">
          No pudimos cargar los datos
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-white/60">
          Suele ser un corte momentáneo con la base de datos. Reintenta; tus restaurantes y
          clientes están guardados.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-[11px] text-white/30">digest: {error.digest}</p>
        )}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="btn-primary">
            Reintentar
          </button>
          <a href="/admin" className="btn-ghost">
            Volver al login
          </a>
        </div>
      </div>
    </main>
  );
}
