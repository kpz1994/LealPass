"use client";

import { useActionState } from "react";
import { changeRestaurantPassword, type FormState } from "@/app/actions";

export default function PasswordForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    changeRestaurantPassword,
    { ok: false },
  );

  return (
    <form action={formAction} className="space-y-3">
      <div>
        <label className="label" htmlFor="pw-current">
          Contraseña actual
        </label>
        <input
          id="pw-current"
          name="currentPassword"
          type="password"
          className="field !py-2 !text-sm"
          autoComplete="current-password"
          required
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="pw-new">
            Nueva contraseña
          </label>
          <input
            id="pw-new"
            name="newPassword"
            type="password"
            className="field !py-2 !text-sm"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="pw-confirm">
            Repetir nueva
          </label>
          <input
            id="pw-confirm"
            name="confirmPassword"
            type="password"
            className="field !py-2 !text-sm"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>
      </div>
      {state.error && (
        <p className="rounded-xl bg-red-500/15 px-3 py-2 text-xs text-red-200">{state.error}</p>
      )}
      {state.ok && state.message && (
        <p className="rounded-xl bg-mint-500/15 px-3 py-2 text-xs text-mint-400">{state.message}</p>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full !py-2.5 !text-xs">
        {pending ? "Guardando…" : "Cambiar contraseña"}
      </button>
    </form>
  );
}
