import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  geofenceEvents,
  members,
  promotions,
  restaurants,
  visits,
  walletEvents,
} from "@/db/schema";
import {
  deletePromotion,
  logoutRestaurant,
  togglePromotion,
} from "@/app/actions";
import { AdminGeofenceForm, AdminPromotionForm } from "@/components/admin-geofence";
import PasswordForm from "@/components/password-form";
import OwnerStampForm from "@/components/owner-stamp-form";
import { requireRestaurantSession } from "@/lib/auth";
import {
  formatDateTime,
  formatMoney,
  formatNumber,
  getPlan,
  maxRadiusFor,
} from "@/lib/plans";
import { formatDistance } from "@/lib/geo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mi panel · LealPass",
};

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="glass rounded-2xl p-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
        {label}
      </p>
      <p className="mt-2 font-display text-2xl font-extrabold">{value}</p>
      {hint && <p className="mt-1 text-xs text-white/45">{hint}</p>}
    </div>
  );
}

export default async function RestaurantPanelPage() {
  const restaurantId = await requireRestaurantSession();

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, restaurantId))
    .limit(1);

  if (!restaurant) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5">
        <div className="glass max-w-md rounded-3xl p-8 text-center">
          <h1 className="font-display text-xl font-bold">Cuenta sin local asociado</h1>
          <p className="mt-2 text-sm text-white/60">
            No encontramos los datos de tu restaurante. Escríbenos y lo revisamos.
          </p>
          <Link href="/" className="btn-primary mt-6">
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  }

  const plan = getPlan(restaurant.plan);

  const [memberKpi] = await db
    .select({
      total: sql<number>`cast(count(*) as int)`,
      wallet: sql<number>`cast(count(*) filter (where ${members.appleInstalled} or ${members.googleInstalled}) as int)`,
      premios: sql<number>`cast(coalesce(sum(${members.rewardsClaimed}), 0) as int)`,
      optIn: sql<number>`cast(count(*) filter (where ${members.proximityOptIn}) as int)`,
    })
    .from(members)
    .where(eq(members.restaurantId, restaurantId));

  const [visitKpi] = await db
    .select({
      total: sql<number>`cast(count(*) as int)`,
      canjes: sql<number>`cast(count(*) filter (where ${visits.kind} = 'canje') as int)`,
      mes: sql<number>`cast(count(*) filter (where ${visits.createdAt} > now() - interval '30 days') as int)`,
    })
    .from(visits)
    .where(eq(visits.restaurantId, restaurantId));

  const [geoKpi] = await db
    .select({
      total: sql<number>`cast(count(*) as int)`,
      dia: sql<number>`cast(count(*) filter (where ${geofenceEvents.createdAt} > now() - interval '24 hours') as int)`,
    })
    .from(geofenceEvents)
    .where(eq(geofenceEvents.restaurantId, restaurantId));

  const memberRows = await db
    .select()
    .from(members)
    .where(eq(members.restaurantId, restaurantId))
    .orderBy(desc(members.createdAt))
    .limit(10);

  const visitRows = await db
    .select({
      id: visits.id,
      kind: visits.kind,
      stamps: visits.stamps,
      note: visits.note,
      createdAt: visits.createdAt,
      memberName: members.name,
      code: members.code,
    })
    .from(visits)
    .innerJoin(members, eq(visits.memberId, members.id))
    .where(eq(visits.restaurantId, restaurantId))
    .orderBy(desc(visits.createdAt))
    .limit(8);

  const promoRows = await db
    .select()
    .from(promotions)
    .where(eq(promotions.restaurantId, restaurantId))
    .orderBy(desc(promotions.id));

  const proximityRows = await db
    .select({
      id: geofenceEvents.id,
      distance: geofenceEvents.distanceMeters,
      platform: geofenceEvents.platform,
      createdAt: geofenceEvents.createdAt,
      memberName: members.name,
      promoTitle: promotions.title,
    })
    .from(geofenceEvents)
    .innerJoin(members, eq(geofenceEvents.memberId, members.id))
    .leftJoin(promotions, eq(geofenceEvents.promotionId, promotions.id))
    .where(eq(geofenceEvents.restaurantId, restaurantId))
    .orderBy(desc(geofenceEvents.createdAt))
    .limit(8);

  const [walletKpi] = await db
    .select({
      apple: sql<number>`cast(count(*) filter (where ${walletEvents.platform} = 'apple') as int)`,
      google: sql<number>`cast(count(*) filter (where ${walletEvents.platform} = 'google') as int)`,
    })
    .from(walletEvents)
    .where(eq(walletEvents.restaurantId, restaurantId));

  return (
    <main className="min-h-screen bg-ink-950">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-black text-ink-950"
              style={{ background: restaurant.brandColor }}
            >
              {restaurant.name.charAt(0)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold">{restaurant.name}</p>
              <p className="truncate text-[11px] text-white/45">
                Plan {plan.name} · {formatMoney(restaurant.pricePerMonth)}/mes con IVA
                incluido ({formatMoney(restaurant.pricePerMonth - 5700)} neto) · estado{" "}
                {restaurant.status}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href={`/j/${restaurant.slug}`} className="btn-ghost !px-4 !py-2 !text-xs">
              Landing de alta
            </Link>
            <Link href="/validar" className="btn-ghost !px-4 !py-2 !text-xs">
              Validar sello
            </Link>
            <form action={logoutRestaurant}>
              <button type="submit" className="btn-primary !px-4 !py-2 !text-xs">
                Salir
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-10 px-5 py-10 lg:px-8">
        <section className="glass rounded-[28px] p-6 lg:p-8">
          <h1 className="font-display text-2xl font-extrabold">Bienvenido de nuevo 👋</h1>
          <p className="mt-2 text-sm text-white/60">
            Comparte tu enlace{" "}
            <span className="font-mono text-brand-300">/j/{restaurant.slug}</span> para captar
            miembros y usa <span className="font-mono text-brand-300">/validar</span> en caja.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi
              label="Miembros"
              value={formatNumber(memberKpi?.total ?? 0)}
              hint={`${memberKpi?.optIn ?? 0} con alertas por cercanía`}
            />
            <Kpi
              label="Pases instalados"
              value={formatNumber(memberKpi?.wallet ?? 0)}
              hint={`Apple ${walletKpi?.apple ?? 0} · Google ${walletKpi?.google ?? 0}`}
            />
            <Kpi
              label="Sellos 30 días"
              value={formatNumber(visitKpi?.mes ?? 0)}
              hint={`${formatNumber(visitKpi?.total ?? 0)} históricos`}
            />
            <Kpi
              label="Premios canjeados"
              value={formatNumber(visitKpi?.canjes ?? 0)}
              hint={`Recompensa: ${restaurant.rewardName}`}
            />
            <Kpi
              label="Alertas por cercanía"
              value={formatNumber(geoKpi?.total ?? 0)}
              hint={`${geoKpi?.dia ?? 0} en las últimas 24 h`}
            />
            <Kpi
              label="Geocerca"
              value={
                restaurant.latitude !== null ? formatDistance(restaurant.geofenceRadius) : "—"
              }
              hint={restaurant.address ?? restaurant.city ?? "Sin ubicación configurada"}
            />
            <Kpi
              label="Meta de sellos"
              value={`${restaurant.stampsGoal}`}
              hint={restaurant.promoActive ? "Promoción por cercanía activa" : "Sin promo activa"}
            />
            <Kpi
              label="Cuenta"
              value={restaurant.email ?? "—"}
              hint="Correo con el que ingresas"
            />
          </div>
        </section>

        <section>
          <div className="mb-4">
            <h2 className="font-display text-xl font-bold">Mi local y geocerca</h2>
            <p className="text-sm text-white/55">
              Define el radio donde tus clientes reciben la notificación en la pantalla de bloqueo.
              Máximo de geocerca por local: {formatDistance(maxRadiusFor(restaurant.plan))}.
            </p>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <AdminGeofenceForm
              restaurant={{
                id: restaurant.id,
                name: restaurant.name,
                plan: restaurant.plan,
                address: restaurant.address,
                city: restaurant.city,
                region: restaurant.region,
                latitude: restaurant.latitude,
                longitude: restaurant.longitude,
                geofenceRadius: restaurant.geofenceRadius,
                notifyProximity: restaurant.notifyProximity,
                promoTitle: restaurant.promoTitle,
                promoMessage: restaurant.promoMessage,
                promoActive: restaurant.promoActive,
              }}
            />
            <div className="space-y-4">
              <OwnerStampForm goal={restaurant.stampsGoal} />

              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <p className="font-display text-sm font-bold">Promociones por cercanía</p>
                <p className="mt-1 text-xs text-white/50">
                  Se envían automáticamente cuando un miembro entra al radio.
                </p>
                <ul className="mt-4 divide-y divide-white/8">
                  {promoRows.map((promo) => (
                    <li key={promo.id} className="flex items-start justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{promo.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-white/50">
                          {promo.message}
                        </p>
                        <p className="mt-1 text-[10px] uppercase tracking-widest text-white/30">
                          {promo.radiusMeters
                            ? `radio ${formatDistance(promo.radiusMeters)}`
                            : "radio del local"}{" "}
                          · {formatNumber(promo.sentCount)} envíos
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            promo.active
                              ? "bg-mint-500/15 text-mint-400"
                              : "bg-white/10 text-white/45"
                          }`}
                        >
                          {promo.active ? "activa" : "pausada"}
                        </span>
                        <form action={togglePromotion}>
                          <input type="hidden" name="id" value={promo.id} />
                          <button
                            type="submit"
                            className="rounded-lg border border-white/15 px-2 py-1 text-[10px] font-semibold text-white/70 hover:bg-white/10"
                          >
                            {promo.active ? "Pausar" : "Activar"}
                          </button>
                        </form>
                        <form action={deletePromotion}>
                          <input type="hidden" name="id" value={promo.id} />
                          <button type="submit" className="text-[10px] text-red-300/80 hover:text-red-300">
                            Borrar
                          </button>
                        </form>
                      </div>
                    </li>
                  ))}
                  {promoRows.length === 0 && (
                    <li className="py-4 text-sm text-white/45">
                      Aún no tienes promociones creadas.
                    </li>
                  )}
                </ul>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <p className="font-display text-sm font-bold">Nueva promoción</p>
                <div className="mt-4">
                  <AdminPromotionForm restaurants={[{ id: restaurant.id, name: restaurant.name }]} />
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="glass rounded-[28px] p-6 lg:p-8">
            <h2 className="font-display text-xl font-bold">Últimos miembros</h2>
            <p className="text-sm text-white/55">Clientes registrados en tu programa.</p>
            <ul className="mt-5 divide-y divide-white/8">
              {memberRows.map((member) => (
                <li key={member.id} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{member.name}</p>
                    <p className="font-mono text-[11px] text-white/45">{member.code}</p>
                    <p className="text-[10px] uppercase tracking-widest text-white/30">
                      {member.appleInstalled || member.googleInstalled ? "en Wallet" : "sin Wallet"}
                      {member.proximityOptIn ? " · alertas on" : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-white/[0.06] px-3 py-1 text-[11px] text-white/70">
                      {member.stamps}/{restaurant.stampsGoal}
                    </span>
                    <Link
                      href={`/pase/${member.passToken}`}
                      className="rounded-lg bg-brand-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-brand-200 hover:bg-brand-500/30"
                    >
                      Ver pase
                    </Link>
                  </div>
                </li>
              ))}
              {memberRows.length === 0 && (
                <li className="py-6 text-sm text-white/45">
                  Todavía no tienes miembros. Comparte tu enlace de alta.
                </li>
              )}
            </ul>
          </section>

          <section className="glass rounded-[28px] p-6 lg:p-8">
            <h2 className="font-display text-xl font-bold">Movimientos</h2>
            <p className="text-sm text-white/55">Sellos y canjes de tu local.</p>
            <ul className="mt-5 divide-y divide-white/8">
              {visitRows.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{item.memberName}</p>
                    <p className="truncate text-xs text-white/45">
                      {item.note ?? (item.kind === "canje" ? "Canje de premio" : "Sello")}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        item.kind === "canje"
                          ? "bg-mint-500/15 text-mint-400"
                          : "bg-brand-500/15 text-brand-300"
                      }`}
                    >
                      {item.kind === "canje" ? "CANJE" : `+${item.stamps}`}
                    </span>
                    <p className="mt-1 text-[10px] text-white/35">
                      {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
              {visitRows.length === 0 && (
                <li className="py-6 text-sm text-white/45">Sin movimientos aún.</li>
              )}
            </ul>
          </section>
        </div>

        <section className="glass rounded-[28px] p-6 lg:p-8">
          <h2 className="font-display text-xl font-bold">Alertas enviadas por cercanía</h2>
          <p className="text-sm text-white/55">
            Cada vez que un miembro entra al radio de tu local.
          </p>
          <ul className="mt-5 divide-y divide-white/8">
            {proximityRows.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-4 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{item.memberName}</p>
                  <p className="truncate text-xs text-white/45">
                    {item.promoTitle ?? "Promoción de cercanía"}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <span className="inline-block rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-bold text-sky-300">
                    a {formatDistance(item.distance)}
                  </span>
                  <p className="mt-1 text-[10px] text-white/35">
                    {item.platform} · {formatDateTime(item.createdAt)}
                  </p>
                </div>
              </li>
            ))}
            {proximityRows.length === 0 && (
              <li className="py-6 text-sm text-white/45">
                Aún no hay alertas. Guarda tu ubicación y prueba desde un pase.
              </li>
            )}
          </ul>
        </section>

        <section className="glass rounded-[28px] p-6 lg:p-8">
          <h2 className="font-display text-xl font-bold">Seguridad de mi cuenta</h2>
          <p className="text-sm text-white/55">
            Cambia la contraseña con la que ingresas a este panel.
          </p>
          <div className="mt-6 max-w-xl">
            <PasswordForm />
          </div>
        </section>
      </div>
    </main>
  );
}
