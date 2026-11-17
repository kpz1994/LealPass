"use client";

import { useEffect, useState } from "react";

type Platform = "apple" | "google";

export default function WalletButtons({
  token,
  brandColor,
  autoPlatform,
}: {
  token: string;
  brandColor: string;
  autoPlatform?: "apple" | "google";
}) {
  const [status, setStatus] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  // Instalación automática: si el cliente llegó desde su registro en iOS o
  // Android, pedimos guardar el pase en esa Wallet sin que tenga que elegir.
  useEffect(() => {
    if (!autoPlatform) return;
    const timer = setTimeout(() => {
      void install(autoPlatform);
    }, 700);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlatform]);

  async function install(platform: Platform) {
    setLoading((prev) => ({ ...prev, [platform]: true }));
    try {
      const response = await fetch(`/api/wallet/${platform}/${token}`, { method: "POST" });
      const data = (await response.json()) as {
        ok: boolean;
        configured: boolean;
        message: string;
      };
      setStatus((prev) => ({ ...prev, [platform]: data.message }));
      if (data.configured) {
        window.location.href = `/api/wallet/${platform}/${token}`;
      }
    } catch {
      setStatus((prev) => ({
        ...prev,
        [platform]: "No pudimos generar el pase. Intenta de nuevo.",
      }));
    } finally {
      setLoading((prev) => ({ ...prev, [platform]: false }));
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => install("apple")}
          disabled={loading.apple}
          className="flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3.5 text-sm font-bold text-ink-950 transition hover:-translate-y-0.5 disabled:opacity-60"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 fill-current">
            <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.56-1.702" />
          </svg>
          {loading.apple ? "Generando…" : "Añadir a Apple Wallet"}
        </button>
        <button
          type="button"
          onClick={() => install("google")}
          disabled={loading.google}
          className="flex items-center justify-center gap-2 rounded-2xl bg-[#1f1f1f] px-4 py-3.5 text-sm font-bold text-white ring-1 ring-white/20 transition hover:-translate-y-0.5 disabled:opacity-60"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.57 5.57 0 0 1-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.27 14.29A7.2 7.2 0 0 1 4.89 12c0-.8.14-1.57.38-2.29V6.62H1.29a11.99 11.99 0 0 0 0 10.76l3.98-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
            />
          </svg>
          {loading.google ? "Generando…" : "Añadir a Google Wallet"}
        </button>
      </div>

      {Object.entries(status).map(([key, message]) => (
        <p
          key={key}
          className="rounded-xl bg-white/[0.06] px-4 py-3 text-xs leading-relaxed text-white/70 ring-1 ring-white/10"
        >
          <span className="font-semibold text-white">
            {key === "apple" ? "Apple Wallet" : "Google Wallet"}:
          </span>{" "}
          {message}
        </p>
      ))}

      <button
        type="button"
        onClick={copyLink}
        className="w-full rounded-2xl border border-white/12 bg-white/[0.03] px-4 py-3 text-sm font-semibold text-white/80 transition hover:bg-white/[0.07]"
        style={{ borderColor: `${brandColor}55` }}
      >
        {copied ? "Enlace copiado ✓" : "Copiar enlace de mi pase"}
      </button>
    </div>
  );
}
