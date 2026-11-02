"use client";

import { useMemo, useState } from "react";
import { clampRadius, formatDistance, formatCoordinate } from "@/lib/geo";
import { maxRadiusFor } from "@/lib/plans";

type Props = {
  plan: string;
  defaultLatitude?: string;
  defaultLongitude?: string;
  defaultRadius?: string;
  color?: string;
};

const DEFAULTS = { latitude: -33.44598, longitude: -70.65385 }; // Plaza de Armas, Santiago

export default function LocationPicker({
  plan,
  defaultLatitude = "",
  defaultLongitude = "",
  defaultRadius = "300",
  color = "#f97316",
}: Props) {
  const [latitude, setLatitude] = useState(defaultLatitude);
  const [longitude, setLongitude] = useState(defaultLongitude);
  const [radius, setRadius] = useState(clampRadius(defaultRadius, maxRadiusFor(plan)));
  const [status, setStatus] = useState<string>("");
  const [detecting, setDetecting] = useState(false);

  const maxRadius = maxRadiusFor(plan);
  const hasCoords = Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude));

  const scale = useMemo(() => {
    // Radar de 10 anillos: cada anillo = radio/10.
    return { rings: 5, label: formatDistance(radius) };
  }, [radius]);

  function detect() {
    if (!("geolocation" in navigator)) {
      setStatus("Tu navegador no permite geolocalización. Ingresa las coordenadas a mano.");
      return;
    }
    setDetecting(true);
    setStatus("Buscando tu ubicación…");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(5));
        setLongitude(position.coords.longitude.toFixed(5));
        setStatus("Ubicación detectada ✓");
        setDetecting(false);
      },
      (error) => {
        setDetecting(false);
        setStatus(
          error.code === error.PERMISSION_DENIED
            ? "Permiso denegado. Escribe las coordenadas de tu local a mano."
            : "No pudimos obtener tu ubicación. Ingresa las coordenadas manualmente.",
        );
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-sm font-bold">Geocerca del local</p>
          <p className="mt-1 text-xs text-white/55">
            El radio donde tus clientes reciben la notificación de promoción.
          </p>
        </div>
        <button type="button" onClick={detect} disabled={detecting} className="btn-ghost !px-4 !py-2 !text-xs">
          {detecting ? "Detectando…" : "Usar mi ubicación"}
        </button>
      </div>

      <input type="hidden" name="latitude" value={latitude} />
      <input type="hidden" name="longitude" value={longitude} />
      <input type="hidden" name="geofenceRadius" value={radius} />

      <div className="mt-5 grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="lp-lat">
                Latitud
              </label>
              <input
                id="lp-lat"
                value={latitude}
                onChange={(event) => setLatitude(event.target.value)}
                className="field font-mono !text-sm"
                placeholder="-33.42700"
                inputMode="decimal"
              />
            </div>
            <div>
              <label className="label" htmlFor="lp-lng">
                Longitud
              </label>
              <input
                id="lp-lng"
                value={longitude}
                onChange={(event) => setLongitude(event.target.value)}
                className="field font-mono !text-sm"
                placeholder="-70.61300"
                inputMode="decimal"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="label !mb-0">Radio de la geocerca</span>
              <span className="font-display text-sm font-bold" style={{ color }}>
                {scale.label}
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={maxRadius}
              step={50}
              value={Math.min(radius, maxRadius)}
              onChange={(event) => setRadius(clampRadius(event.target.value, maxRadius))}
              className="mt-3 w-full accent-brand-500"
              aria-label="Radio de la geocerca en metros"
            />
            <div className="mt-1 flex justify-between text-[10px] text-white/35">
              <span>50 m</span>
              <span>Máximo del plan {plan === "pro" ? "Pro" : "Esencial"}: {formatDistance(maxRadius)}</span>
            </div>
          </div>

          <p className="text-xs text-white/55">
            {hasCoords
              ? `Centro en ${formatCoordinate(Number(latitude))} ${formatCoordinate(Number(longitude))}`
              : "Sin coordenadas todavía: usa el botón de arriba o escríbelas."}
          </p>
          {status && <p className="text-xs text-brand-300">{status}</p>}
        </div>

        <div className="mx-auto">
          <svg viewBox="0 0 200 200" className="h-44 w-44" role="img" aria-label="Vista del radio de la geocerca">
            <defs>
              <radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={color} stopOpacity="0.35" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="100" cy="100" r="95" fill="url(#radarGlow)" />
            {[95, 76, 57, 38, 19].map((r) => (
              <circle
                key={r}
                cx="100"
                cy="100"
                r={r}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1"
                strokeDasharray="3 4"
              />
            ))}
            <circle
              cx="100"
              cy="100"
              r={19 + (76 * Math.min(radius, maxRadius)) / maxRadius}
              fill={color}
              fillOpacity="0.18"
              stroke={color}
              strokeWidth="2"
            />
            <circle cx="100" cy="100" r="6" fill={color} />
            <circle cx="100" cy="100" r="11" fill="none" stroke={color} strokeOpacity="0.5" />
            <text
              x="100"
              y="170"
              textAnchor="middle"
              fill="rgba(255,255,255,0.65)"
              fontSize="11"
              fontFamily="ui-sans-serif"
            >
              {scale.label}
            </text>
          </svg>
        </div>
      </div>

      <p className="mt-4 rounded-xl bg-white/[0.04] px-4 py-3 text-[11px] leading-relaxed text-white/50">
        Cuando un cliente con tu pase pase dentro de este radio, Apple Wallet y Google Wallet muestran
        el mensaje del pase en la pantalla de bloqueo, y LealPass le envía la promoción que configuras
        aquí.
      </p>
    </div>
  );
}
