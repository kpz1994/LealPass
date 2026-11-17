"use client";

import { useState } from "react";

type Result = { ok: boolean; message?: string; error?: string; name?: string };

export default function OwnerStampForm({ goal }: { goal: number }) {
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState<"add" | "remove" | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [history, setHistory] = useState<string[]>([]);

  async function stamp(mode: "add" | "remove") {
    setPending(mode);
    setResult(null);
    try {
      const response = await fetch("/api/owner/stamp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, mode }),
      });
      const data = (await response.json()) as Result;
      setResult(data);
      if (data.ok && data.name) {
        setHistory((prev) => [
          `${new Date().toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })} · ${mode === "add" ? "sello sumado" : "sello quitado"} · ${data.name}`,
          ...prev.slice(0, 4),
        ]);
        setQuery("");
      }
    } catch {
      setResult({ ok: false, error: "No pudimos conectar. Intenta de nuevo." });
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
      <p className="font-display text-sm font-bold">Marcación de sellos</p>
      <p className="mt-1 text-xs text-white/50">
        Busca al cliente por nombre, código, teléfono o correo y marca el sello de
        esta visita. No necesita mostrar su código.
      </p>

      <div className="mt-4 space-y-3">
        <div>
          <label className="label" htmlFor="os-query">
            Cliente
          </label>
          <input
            id="os-query"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") stamp("add");
            }}
            className="field !py-2 !text-sm"
            placeholder="Camila, WL-7KD9P2, +56 9…"
            autoComplete="off"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => stamp("add")}
            disabled={pending !== null || query.trim().length < 3}
            className="btn-primary !py-2.5 !text-xs disabled:opacity-50"
          >
            {pending === "add" ? "Guardando…" : "Sumar sello"}
          </button>
          <button
            type="button"
            onClick={() => stamp("remove")}
            disabled={pending !== null || query.trim().length < 3}
            className="btn-ghost !py-2.5 !text-xs disabled:opacity-50"
          >
            {pending === "remove" ? "Guardando…" : "Quitar sello"}
          </button>
        </div>
      </div>

      {result?.error && (
        <p className="mt-3 rounded-xl bg-red-500/15 px-3 py-2 text-xs text-red-200">
          {result.error}
        </p>
      )}
      {result?.ok && result.message && (
        <p className="mt-3 rounded-xl bg-mint-500/15 px-3 py-2 text-xs text-mint-400">
          {result.message}
        </p>
      )}

      {history.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-white/10 pt-3">
          {history.map((item, index) => (
            <li key={`${item}-${index}`} className="text-[11px] text-white/45">
              {item}
            </li>
          ))}
        </ul>
      )}

      <p className="mt-3 text-[10px] leading-relaxed text-white/35">
        La meta actual es de {goal} sellos; al completarla el sistema avisa para
        entregar la recompensa.
      </p>
    </div>
  );
}
