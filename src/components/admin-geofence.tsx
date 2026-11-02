"use client";

import { useActionState } from "react";
import { createPromotion, saveGeofence, type FormState } from "@/app/actions";
import { clampRadius, formatDistance, formatCoordinate } from "@/lib/geo";
import { formatNumber, maxRadiusFor } from "@/lib/plans";

type RestaurantLite = {
  id: number;
  name: string;
  plan: string;
  address: string | null;
  city: string | null;
  region: string | null;
  latitude: number | null;
  longitude: number | null;
  geofenceRadius: number;
  notifyProximity: boolean;
  promoTitle: string | null;
  promoMessage: string | null;
  promoActive: boolean;
};

const initial: FormState = { ok: false };

export function AdminGeofenceForm({ restaurant }: { restaurant: RestaurantLite }) {
  const [state, formAction, pending] = useActionState(saveGeofence, initial);
  const maxRadius = maxRadiusFor(restaurant.plan);

  return (
    <form action={formAction} className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
      <input type="hidden" name="id" value={restaurant.id} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-display text-sm font-bold">{restaurant.name}</p>
          <p className="text-[11px] text-white/45">
            Plan {restaurant.plan === "pro" ? "Pro" : "Esencial"} · máx{" "}
            {formatDistance(maxRadius)}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
            restaurant.promoActive && restaurant.latitude !== null
              ? "bg-mint-500/15 text-mint-400"
              : "bg-white/10 text-white/45"
          }`}
        >
          {restaurant.latitude === null
            ? "sin ubicación"
            : restaurant.promoActive
              ? "notificando"
              : "pausada"}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`addr-${restaurant.id}`}>
            Dirección
          </label>
          <input
            id={`addr-${restaurant.id}`}
            name="address"
            defaultValue={restaurant.address ?? ""}
            className="field !py-2 !text-sm"
            placeholder="Av. Providencia 1234"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor={`city-${restaurant.id}`}>
              Comuna
            </label>
            <input
              id={`city-${restaurant.id}`}
              name="city"
              defaultValue={restaurant.city ?? ""}
              className="field !py-2 !text-sm"
              placeholder="Providencia"
            />
          </div>
          <div>
            <label className="label" htmlFor={`region-${restaurant.id}`}>
              Región
            </label>
            <input
              id={`region-${restaurant.id}`}
              name="region"
              defaultValue={restaurant.region ?? ""}
              className="field !py-2 !text-sm"
              placeholder="Región Metropolitana"
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor={`lat-${restaurant.id}`}>
            Latitud
          </label>
          <input
            id={`lat-${restaurant.id}`}
            name="latitude"
            defaultValue={restaurant.latitude !== null ? restaurant.latitude.toString() : ""}
            className="field font-mono !py-2 !text-sm"
            placeholder="-33.42700"
            inputMode="decimal"
          />
        </div>
        <div>
          <label className="label" htmlFor={`lng-${restaurant.id}`}>
            Longitud
          </label>
          <input
            id={`lng-${restaurant.id}`}
            name="longitude"
            defaultValue={restaurant.longitude !== null ? restaurant.longitude.toString() : ""}
            className="field font-mono !py-2 !text-sm"
            placeholder="-70.61300"
            inputMode="decimal"
          />
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between">
          <span className="label !mb-0">Radio</span>
          <span className="font-display text-sm font-bold text-brand-300">
            {formatDistance(clampRadius(restaurant.geofenceRadius, maxRadius))}
          </span>
        </div>
        <input
          type="range"
          name="geofenceRadius"
          min={50}
          max={maxRadius}
          step={50}
          defaultValue={clampRadius(restaurant.geofenceRadius, maxRadius)}
          className="mt-2 w-full accent-brand-500"
          aria-label={`Radio de geocerca de ${restaurant.name}`}
        />
      </div>

      <label className="mt-4 flex cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          name="notifyProximity"
          defaultChecked={restaurant.notifyProximity}
          className="h-4 w-4 accent-brand-500"
        />
        <span className="text-xs text-white/70">
          Enviar notificación cuando el cliente entre al radio
        </span>
      </label>

      <div className="mt-4 space-y-3">
        <div>
          <label className="label" htmlFor={`pt-${restaurant.id}`}>
            Título de la promoción
          </label>
          <input
            id={`pt-${restaurant.id}`}
            name="promoTitle"
            defaultValue={restaurant.promoTitle ?? ""}
            className="field !py-2 !text-sm"
            placeholder="Pisco sour de cortesía"
          />
        </div>
        <div>
          <label className="label" htmlFor={`pm-${restaurant.id}`}>
            Mensaje de la notificación
          </label>
          <textarea
            id={`pm-${restaurant.id}`}
            name="promoMessage"
            rows={2}
            defaultValue={restaurant.promoMessage ?? ""}
            className="field resize-none !py-2 !text-sm"
            placeholder="¡Estás a metros del local! Pasa ahora por tu regalo."
          />
        </div>
      </div>

      {state.error && (
        <p className="mt-3 rounded-xl bg-red-500/15 px-3 py-2 text-xs text-red-200">{state.error}</p>
      )}
      {state.ok && state.message && (
        <p className="mt-3 rounded-xl bg-mint-500/15 px-3 py-2 text-xs text-mint-400">
          {state.message}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn-primary mt-4 w-full !py-2.5 !text-xs">
        {pending ? "Guardando…" : "Guardar geocerca"}
      </button>
      {restaurant.latitude !== null && (
        <p className="mt-2 text-center text-[10px] text-white/35">
          Centro: {formatCoordinate(restaurant.latitude)} {formatCoordinate(restaurant.longitude)}
        </p>
      )}
    </form>
  );
}

export function AdminPromotionForm({
  restaurants,
}: {
  restaurants: { id: number; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(createPromotion, initial);

  return (
    <form action={formAction} className="space-y-3">
      <div>
        <label className="label" htmlFor="promo-restaurant">
          Restaurante
        </label>
        <select id="promo-restaurant" name="restaurantId" className="field !py-2 !text-sm" required>
          {restaurants.map((item) => (
            <option key={item.id} value={item.id} className="bg-ink-900">
              {item.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="promo-title">
          Título
        </label>
        <input
          id="promo-title"
          name="title"
          className="field !py-2 !text-sm"
          placeholder="2x1 en cervezas artesanales"
          required
        />
      </div>
      <div>
        <label className="label" htmlFor="promo-message">
          Mensaje
        </label>
        <textarea
          id="promo-message"
          name="message"
          rows={2}
          className="field resize-none !py-2 !text-sm"
          placeholder="¡Te esperamos! Válida solo hoy hasta las 20:00."
          required
        />
      </div>
      <div>
        <label className="label" htmlFor="promo-radius">
          Radio propio (opcional, en metros)
        </label>
        <input
          id="promo-radius"
          name="radiusMeters"
          type="number"
          min={50}
          step={50}
          className="field !py-2 !text-sm"
          placeholder="300"
        />
      </div>
      {state.error && (
        <p className="rounded-xl bg-red-500/15 px-3 py-2 text-xs text-red-200">{state.error}</p>
      )}
      {state.ok && state.message && (
        <p className="rounded-xl bg-mint-500/15 px-3 py-2 text-xs text-mint-400">{state.message}</p>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full !py-2.5 !text-xs">
        {pending ? "Creando…" : "Activar promoción por cercanía"}
      </button>
      <p className="text-[10px] leading-relaxed text-white/35">
        {formatNumber(300)} m es el radio típico recomendado para restaurantes; el máximo por plan se
        aplica al guardarlo.
      </p>
    </form>
  );
}
