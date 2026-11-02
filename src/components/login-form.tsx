"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginRestaurant, type FormState } from "@/app/actions";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(loginRestaurant, {
    ok: false,
  });

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="login-email">
          Correo de tu cuenta
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          className="field"
          placeholder="hola@turestaurante.cl"
          required
        />
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label className="label !mb-0" htmlFor="login-password">
            Contraseña
          </label>
          <span className="mb-1 text-[11px] text-white/35">mínimo 8 caracteres</span>
        </div>
        <input
          id="login-password"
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
        {pending ? "Entrando…" : "Entrar a mi panel"}
      </button>

      <p className="text-center text-xs text-white/45">
        ¿Aún no tienes cuenta?{" "}
        <Link href="/activar" className="font-semibold text-brand-300 hover:underline">
          Activa tu restaurante
        </Link>
      </p>
    </form>
  );
}
