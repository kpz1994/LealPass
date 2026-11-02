"use client";

import { useActionState } from "react";
import { createRestaurant, type FormState } from "@/app/actions";
import { formatMoney, PLAN_LIST } from "@/lib/plans";

export default function AdminNewRestaurant() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(createRestaurant, {
    ok: false,
  });

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="nr-name">
            Restaurante
          </label>
          <input id="nr-name" name="name" className="field" placeholder="Nombre" required />
        </div>
        <div>
          <label className="label" htmlFor="nr-contact">
            Responsable
          </label>
          <input id="nr-contact" name="contactName" className="field" placeholder="Nombre" />
        </div>
        <div>
          <label className="label" htmlFor="nr-email">
            Correo de acceso
          </label>
          <input id="nr-email" name="email" type="email" className="field" placeholder="hola@local.cl" />
        </div>
        <div>
          <label className="label" htmlFor="nr-password">
            Contraseña inicial
          </label>
          <input
            id="nr-password"
            name="password"
            type="text"
            className="field"
            placeholder="Mínimo 8 caracteres (opcional)"
          />
        </div>
        <div>
          <label className="label" htmlFor="nr-phone">
            Teléfono
          </label>
          <input id="nr-phone" name="phone" className="field" placeholder="+57 ..." />
        </div>
        <div>
          <label className="label" htmlFor="nr-plan">
            Plan
          </label>
          <select id="nr-plan" name="plan" className="field" defaultValue="esencial">
            {PLAN_LIST.map((plan) => (
              <option key={plan.id} value={plan.id} className="bg-ink-900">
                {plan.name} · {formatMoney(plan.price)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="nr-status">
            Estado
          </label>
          <select id="nr-status" name="status" className="field" defaultValue="prueba">
            {["prueba", "activo", "pausado"].map((status) => (
              <option key={status} value={status} className="bg-ink-900">
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>
      {state.error && (
        <p className="rounded-xl bg-red-500/15 px-4 py-2.5 text-sm text-red-200">{state.error}</p>
      )}
      {state.ok && state.message && (
        <p className="rounded-xl bg-mint-500/15 px-4 py-2.5 text-sm text-mint-400">{state.message}</p>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full disabled:opacity-60">
        {pending ? "Creando…" : "Crear restaurante"}
      </button>
    </form>
  );
}
