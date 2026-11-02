"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[LealPass] error en la pantalla:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-16">
      <div className="glass w-full max-w-lg rounded-[28px] p-8 text-center">
        <span className="chip !text-brand-300">Algo salió mal</span>
        <h1 className="mt-4 font-display text-2xl font-extrabold">
          No pudimos cargar esta sección
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-white/60">
          Normalmente es un problema momentáneo de conexión con la base de datos. Vuelve a
          intentarlo; si persiste, revisa que la variable <span className="font-mono">DATABASE_URL</span>{" "}
          apunte a Supabase con el puerto <span className="font-mono">6543</span>.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-[11px] text-white/30">digest: {error.digest}</p>
        )}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="btn-primary">
            Reintentar
          </button>
          <a href="/admin/panel" className="btn-ghost">
            Ir al panel
          </a>
        </div>
      </div>
    </main>
  );
}
