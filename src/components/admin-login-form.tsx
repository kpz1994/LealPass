"use client";

import { useActionState } from "react";
import { adminLogin, type FormState } from "@/app/actions";

export default function AdminLoginForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(adminLogin, {
    ok: false,
  });

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="password">
          Contraseña del panel
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          className="field"
          placeholder="••••••••"
          required
        />
      </div>
      {state.error && (
        <p className="rounded-xl bg-red-500/15 px-4 py-3 text-sm text-red-200 ring-1 ring-red-500/30">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full disabled:opacity-60">
        {pending ? "Verificando…" : "Entrar al panel"}
      </button>
    </form>
  );
}
