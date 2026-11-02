"use client";

export default function PanelError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-16">
      <div className="glass w-full max-w-lg rounded-[28px] p-8 text-center">
        <span className="chip !text-brand-300">Tu panel no cargó</span>
        <h1 className="mt-4 font-display text-2xl font-extrabold">
          Reintenta en unos segundos
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-white/60">
          Tu información está a salvo. Si el problema continúa, cierra sesión y vuelve a entrar.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="btn-primary">
            Reintentar
          </button>
          <a href="/login" className="btn-ghost">
            Volver a entrar
          </a>
        </div>
      </div>
    </main>
  );
}
