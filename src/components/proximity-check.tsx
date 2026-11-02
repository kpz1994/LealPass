"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDistance } from "@/lib/geo";
import type { ProximityNotification } from "@/app/actions";

type Props = {
  token: string;
  restaurantName: string;
  brandColor: string;
  latitude: number | null;
  longitude: number | null;
  radiusMeters: number;
  promoTitle: string;
  promoMessage: string;
};

type Status = { kind: "idle" | "loading" | "ok" | "error"; message?: string };

export default function ProximityCheck({
  token,
  restaurantName,
  brandColor,
  latitude,
  longitude,
  radiusMeters,
  promoTitle,
  promoMessage,
}: Props) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [alerts, setAlerts] = useState(false);
  const [notifications, setNotifications] = useState<ProximityNotification[]>([]);

  async function run() {
    if (!("geolocation" in navigator)) {
      setStatus({ kind: "error", message: "Este navegador no reporta ubicación." });
      return;
    }
    setStatus({ kind: "loading" });
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const response = await fetch("/api/geofence", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              token,
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              platform: "web",
            }),
          });
          const data = (await response.json()) as {
            ok: boolean;
            error?: string;
            notifications: ProximityNotification[];
          };
          setNotifications(data.notifications ?? []);
          setAlerts(true);
          setStatus({
            kind: data.ok ? "ok" : "error",
            message: data.ok
              ? data.notifications.length > 0
                ? `¡Tienes ${data.notifications.length} promoción(es) activas cerca!`
                : "Ubicación registrada. No hay promociones dentro de ningún radio por ahora."
              : data.error,
          });

          if (data.ok && data.notifications.length > 0 && "Notification" in window) {
            try {
              if (Notification.permission === "granted") {
                new Notification(data.notifications[0].promoTitle, {
                  body: `${data.notifications[0].restaurantName} · ${data.notifications[0].promoMessage}`,
                });
              } else if (Notification.permission === "default") {
                const permission = await Notification.requestPermission();
                if (permission === "granted") {
                  new Notification(data.notifications[0].promoTitle, {
                    body: `${data.notifications[0].restaurantName} · ${data.notifications[0].promoMessage}`,
                  });
                }
              }
            } catch {
              /* las notificaciones del navegador son opcionales */
            }
          }
        } catch {
          setStatus({ kind: "error", message: "No pudimos verificar tu posición." });
        }
      },
      (error) => {
        setStatus({
          kind: "error",
          message:
            error.code === error.PERMISSION_DENIED
              ? "Activa la ubicación para recibir las promociones por cercanía."
              : "No pudimos leer tu ubicación. Inténtalo otra vez.",
        });
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    );
  }

  return (
    <div
      className="rounded-[26px] border border-white/12 bg-ink-900/70 p-6 backdrop-blur"
      style={{ borderColor: alerts ? `${brandColor}66` : undefined }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-display text-base font-bold">Alertas por cercanía</p>
          <p className="mt-1 text-xs leading-relaxed text-white/55">
            {latitude !== null && longitude !== null
              ? `${restaurantName} avisa cuando estás a menos de ${formatDistance(radiusMeters)} del local.`
              : `${restaurantName} aún no define su ubicación, así que las alertas por cercanía están desactivadas.`}
          </p>
        </div>
        <span
          className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide"
          style={{ background: alerts ? `${brandColor}33` : "rgba(255,255,255,0.06)", color: "#fff" }}
        >
          {alerts ? "activas" : latitude ? "inactivas" : "sin ubicación"}
        </span>
      </div>

      {alerts && (
        <div className="mt-4 rounded-2xl p-4" style={{ background: `${brandColor}1f` }}>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">
            Promoción configurada
          </p>
          <p className="mt-1.5 font-display text-sm font-bold">{promoTitle}</p>
          <p className="mt-1 text-xs leading-relaxed text-white/70">{promoMessage}</p>
        </div>
      )}

      {notifications.length > 0 && (
        <ul className="mt-4 space-y-2.5">
          {notifications.map((item) => (
            <li
              key={`${item.restaurantId}-${item.distanceMeters}`}
              className="rounded-2xl border p-4"
              style={{ borderColor: `${item.brandColor}66`, background: `${item.brandColor}14` }}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-white/80">{item.restaurantName}</p>
                <span className="shrink-0 rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-bold text-white">
                  a {formatDistance(item.distanceMeters)}
                </span>
              </div>
              <p className="mt-1.5 font-display text-sm font-bold">{item.promoTitle}</p>
              <p className="mt-1 text-xs leading-relaxed text-white/70">{item.promoMessage}</p>
              <div className="mt-2.5 flex items-center gap-3 text-[11px] text-white/55">
                <span>
                  Sellos {item.stamps}/{item.goal}
                </span>
                <span>·</span>
                <span>{item.rewardName}</span>
              </div>
              <Link
                href={`/j/${item.slug}`}
                className="mt-2 inline-block text-[11px] font-semibold underline-offset-4 hover:underline"
                style={{ color: item.brandColor }}
              >
                Ver el local
              </Link>
            </li>
          ))}
        </ul>
      )}

      {status.kind === "error" && (
        <p className="mt-3 rounded-xl bg-red-500/15 px-4 py-2.5 text-xs text-red-200 ring-1 ring-red-500/30">
          {status.message}
        </p>
      )}
      {status.kind === "ok" && status.message && (
        <p className="mt-3 rounded-xl bg-mint-500/15 px-4 py-2.5 text-xs text-mint-400 ring-1 ring-mint-500/30">
          {status.message}
        </p>
      )}

      <button
        type="button"
        onClick={run}
        disabled={status.kind === "loading" || !latitude || !longitude}
        className="btn-ghost mt-4 w-full !text-xs disabled:opacity-50"
      >
        {status.kind === "loading"
          ? "Buscando tu posición…"
          : alerts
            ? "Comprobar mi ubicación ahora"
            : "Activar alertas de cercanía"}
      </button>
      <p className="mt-2 text-center text-[10px] leading-relaxed text-white/35">
        Usamos tu ubicación solo para avisarte promociones de los locales donde estás registrado.
      </p>
    </div>
  );
}
