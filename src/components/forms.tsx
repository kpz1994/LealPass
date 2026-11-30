"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  activatePlan,
  joinProgram,
  sendLead,
  validateCode,
  type FormState,
} from "@/app/actions";
import { DEFAULT_PLAN, formatMoney, IVA_RATE, PLAN_LIST } from "@/lib/plans";
import LocationPicker from "@/components/location-picker";

const initial: FormState = { ok: false };

function Alert({ state }: { state: FormState }) {
  if (!state.error && !state.message) return null;
  return (
    <p
      className={`rounded-xl px-4 py-3 text-sm ${
        state.error
          ? "bg-red-500/15 text-red-200 ring-1 ring-red-500/30"
          : "bg-mint-500/15 text-mint-400 ring-1 ring-mint-500/30"
      }`}
    >
      {state.error ?? state.message}
    </p>
  );
}

function SubmitButton({
  pending,
  children,
  className = "btn-primary w-full",
}: {
  pending: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button type="submit" disabled={pending} className={`${className} disabled:opacity-60`}>
      {pending ? "Procesando…" : children}
    </button>
  );
}

/* ---------------------------------------------------------------- */

export function JoinForm({
  restaurants,
  defaultSlug,
}: {
  restaurants: { slug: string; name: string }[];
  defaultSlug?: string;
}) {
  const [state, formAction, pending] = useActionState(joinProgram, initial);
  const options = restaurants.length > 0 ? restaurants : [{ slug: "casa-fuego", name: "Casa Fuego" }];

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="join-restaurant">
          Restaurante
        </label>
        <select
          id="join-restaurant"
          name="slug"
          defaultValue={defaultSlug ?? options[0].slug}
          className="field"
        >
          {options.map((option) => (
            <option key={option.slug} value={option.slug} className="bg-ink-900">
              {option.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="join-name">
          Tu nombre
        </label>
        <input id="join-name" name="name" className="field" placeholder="Camila Restrepo" required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="join-phone">
            Celular
          </label>
          <input id="join-phone" name="phone" className="field" placeholder="+56 9 1234 5678" />
        </div>
        <div>
          <label className="label" htmlFor="join-email">
            Correo
          </label>
          <input id="join-email" name="email" type="email" className="field" placeholder="tu@correo.cl" />
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/12 bg-white/[0.03] p-4">
        <input
          type="checkbox"
          name="proximityOptIn"
          defaultChecked
          className="mt-0.5 h-4 w-4 accent-brand-500"
        />
        <span className="text-xs leading-relaxed text-white/65">
          <span className="font-semibold text-white">Quiero alertas por cercanía.</span> Acepto
          recibir promociones de este restaurante cuando esté a menos de su radio configurado.
        </span>
      </label>

      <Alert state={state} />
      <SubmitButton pending={pending}>Crear mi pase y sumar mi primer sello</SubmitButton>
      <p className="text-center text-xs text-white/40">
        Al continuar aceptas recibir recompensas de este restaurante. Puedes salirte cuando quieras.
      </p>
    </form>
  );
}

/* ---------------------------------------------------------------- */

export function LeadForm({ defaultPlan = DEFAULT_PLAN.id }: { defaultPlan?: string }) {
  const [state, formAction, pending] = useActionState(sendLead, initial);

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="lead-name">
            Nombre
          </label>
          <input id="lead-name" name="name" className="field" placeholder="Tu nombre" required />
        </div>
        <div>
          <label className="label" htmlFor="lead-restaurant">
            Restaurante
          </label>
          <input id="lead-restaurant" name="restaurantName" className="field" placeholder="Mi restaurante" required />
        </div>
        <div>
          <label className="label" htmlFor="lead-email">
            Correo
          </label>
          <input id="lead-email" name="email" type="email" className="field" placeholder="tu@restaurante.cl" required />
        </div>
        <div>
          <label className="label" htmlFor="lead-phone">
            WhatsApp
          </label>
          <input id="lead-phone" name="phone" className="field" placeholder="+56 9 1234 5678" />
        </div>
        <div>
          <label className="label" htmlFor="lead-city">
            Ciudad
          </label>
          <input id="lead-city" name="city" className="field" placeholder="Bogotá" />
        </div>
        <div>
          <label className="label" htmlFor="lead-plan">
            Plan de interés
          </label>
          <select id="lead-plan" name="plan" defaultValue={defaultPlan} className="field">
            {PLAN_LIST.map((plan) => (
              <option key={plan.id} value={plan.id} className="bg-ink-900">
                {plan.name} · {formatMoney(plan.price)} + IVA
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="lead-message">
          ¿Qué quieres lograr?
        </label>
        <textarea
          id="lead-message"
          name="message"
          rows={3}
          className="field resize-none"
          placeholder="Tengo 2 sedes y quiero premiar la 8ª visita."
        />
      </div>
      <Alert state={state} />
      <SubmitButton pending={pending}>Quiero mi propuesta</SubmitButton>
    </form>
  );
}

/* ---------------------------------------------------------------- */

export function ActivateForm({ defaultPlan = DEFAULT_PLAN.id }: { defaultPlan?: string }) {
  const [state, formAction, pending] = useActionState(activatePlan, initial);
  const selectedPlan = DEFAULT_PLAN.id;
  const plan = DEFAULT_PLAN;

  return (
    <form action={formAction} className="space-y-5">
      <div className="rounded-2xl border border-brand-500/50 bg-brand-500/10 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="chip !text-brand-200">{plan.badge}</span>
            <p className="mt-2 font-display text-lg font-bold">
              Plan {plan.name} · todo incluido
            </p>
            <p className="mt-1 text-xs text-white/60">
              {plan.limits.locations} · {plan.limits.members} · {plan.limits.radius}
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-3xl font-extrabold">
              {formatMoney(plan.price)}
              <span className="text-xs font-medium text-white/50"> /mes + IVA</span>
            </p>
            <p className="mt-1 text-[11px] text-white/55">
              Total {formatMoney(plan.totalPrice)} con IVA{" "}
              {Math.round(IVA_RATE * 100)}% incluido
            </p>
          </div>
        </div>
        <input type="hidden" name="plan" value={plan.id} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="act-restaurant">
            Nombre del restaurante
          </label>
          <input id="act-restaurant" name="restaurantName" className="field" placeholder="Casa Fuego" required />
        </div>
        <div>
          <label className="label" htmlFor="act-contact">
            Responsable
          </label>
          <input id="act-contact" name="contactName" className="field" placeholder="Mariana Duarte" required />
        </div>
        <div>
          <label className="label" htmlFor="act-email">
            Correo de tu cuenta
          </label>
          <input
            id="act-email"
            name="email"
            type="email"
            autoComplete="email"
            className="field"
            placeholder="hola@restaurante.cl"
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="act-phone">
            WhatsApp
          </label>
          <input id="act-phone" name="phone" className="field" placeholder="+56 9 1234 5678" />
        </div>
        <div>
          <label className="label" htmlFor="act-password">
            Crea una contraseña
          </label>
          <input
            id="act-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            className="field"
            placeholder="Mínimo 8 caracteres"
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="act-password-confirm">
            Repite la contraseña
          </label>
          <input
            id="act-password-confirm"
            name="passwordConfirm"
            type="password"
            autoComplete="new-password"
            minLength={8}
            className="field"
            placeholder="••••••••"
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="act-city">
            Comuna / Ciudad
          </label>
          <input id="act-city" name="city" className="field" placeholder="Providencia" />
        </div>
        <div>
          <label className="label" htmlFor="act-goal">
            Sellos para el premio
          </label>
          <input
            id="act-goal"
            name="stampsGoal"
            type="number"
            min={3}
            max={30}
            defaultValue={8}
            className="field"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="act-reward">
            Recompensa
          </label>
          <input
            id="act-reward"
            name="rewardName"
            className="field"
            defaultValue="Postre o bebida gratis"
          />
        </div>
        <div>
          <label className="label" htmlFor="act-region">
            Región
          </label>
          <select id="act-region" name="region" className="field" defaultValue="Región Metropolitana">
            {[
              "Región Metropolitana",
              "Región de Valparaíso",
              "Región del Biobío",
              "Región de Coquimbo",
              "Región de La Araucanía",
              "Región de Los Lagos",
              "Región de Antofagasta",
              "Otra",
            ].map((region) => (
              <option key={region} value={region} className="bg-ink-900">
                {region}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="act-address">
            Dirección del local
          </label>
          <input
            id="act-address"
            name="address"
            className="field"
            placeholder="Av. Providencia 1234"
          />
        </div>
        <div>
          <label className="label" htmlFor="act-city">
            Comuna / Ciudad
          </label>
          <input id="act-city" name="city" className="field" placeholder="Providencia" />
        </div>
      </div>

      <LocationPicker plan={selectedPlan} defaultRadius="300" color="#f97316" />

      <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-5">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="promoActive"
            defaultChecked
            className="mt-1 h-4 w-4 accent-brand-500"
          />
          <span>
            <span className="font-display text-sm font-bold">
              Notificar promoción al entrar en la geocerca
            </span>
            <span className="mt-1 block text-xs text-white/55">
              Aparece en la pantalla de bloqueo de Apple Wallet y Google Wallet.
            </span>
          </span>
        </label>
        <div className="mt-4 grid gap-3">
          <div>
            <label className="label" htmlFor="act-promo-title">
              Título de la promoción
            </label>
            <input
              id="act-promo-title"
              name="promoTitle"
              className="field"
              defaultValue="Pisco sour de cortesía"
            />
          </div>
          <div>
            <label className="label" htmlFor="act-promo-message">
              Mensaje que recibe el cliente
            </label>
            <textarea
              id="act-promo-message"
              name="promoMessage"
              rows={2}
              className="field resize-none"
              defaultValue="¡Estás a metros del local! Pasa ahora y te invitamos un trago de cortesía."
            />
          </div>
        </div>
      </div>

      <Alert state={state} />
      <SubmitButton pending={pending}>Crear mi programa (7 días gratis)</SubmitButton>
      <p className="text-center text-xs text-white/40">
        Sin tarjeta de crédito. Al terminar el trial eliges si continúas con el plan.
      </p>
    </form>
  );
}

/* ---------------------------------------------------------------- */

export function ValidateForm() {
  const [state, formAction, pending] = useActionState(validateCode, initial);

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label className="label" htmlFor="val-code">
          Código del pase
        </label>
        <input
          id="val-code"
          name="code"
          className="field font-mono text-lg tracking-[0.25em] uppercase"
          placeholder="WL-XXXXXXX"
          autoComplete="off"
          required
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="submit"
          name="action"
          value="sello"
          disabled={pending}
          className="btn-primary disabled:opacity-60"
        >
          {pending ? "Validando…" : "Sumar sello"}
        </button>
        <button
          type="submit"
          name="action"
          value="canje"
          disabled={pending}
          className="btn-ghost disabled:opacity-60"
        >
          Canjear premio
        </button>
      </div>
      <Alert state={state} />
      <p className="text-xs text-white/40">
        ¿No tienes un código a mano?{" "}
        <Link href="/#demo" className="text-brand-300 underline-offset-4 hover:underline">
          crea un pase de prueba
        </Link>{" "}
        y úsalo aquí.
      </p>
    </form>
  );
}
