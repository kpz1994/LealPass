import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureSeeded } from "@/db/seed";
import {
  geofenceEvents,
  leads,
  members,
  promotions,
  restaurants,
  visits,
  walletEvents,
} from "@/db/schema";
import {
  adminAdjustStamps,
  adminLogout,
  adminSetRestaurantPassword,
  deleteLead,
  deletePromotion,
  deleteRestaurant,
  setLeadStatus,
  setRestaurantPlan,
  setRestaurantStatus,
  togglePromotion,
} from "@/app/actions";
import AdminNewRestaurant from "@/components/admin-new-restaurant";
import {
  AdminGeofenceForm,
  AdminPromotionForm,
} from "@/components/admin-geofence";
import { isAdmin } from "@/lib/auth";
import {
  formatDateTime,
  formatMoney,
  formatNumber,
  getPlan,
} from "@/lib/plans";
import { formatDistance } from "@/lib/geo";

export const dynamic = "force-dynamic";

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    activo: "bg-mint-500/15 text-mint-400",
    prueba: "bg-brand-500/15 text-brand-300",
    pausado: "bg-white/10 text-white/50",
    nuevo: "bg-brand-500/15 text-brand-300",
    contactado: "bg-sky-500/15 text-sky-300",
    ganado: "bg-mint-500/15 text-mint-400",
    perdido: "bg-red-500/15 text-red-300",
  };
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
        styles[status] ?? "bg-white/10 text-white/60"
      }`}
    >
      {status}
    </span>
  );
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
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

export default async function AdminPanelPage() {
  if (!(await isAdmin())) redirect("/admin");
  await ensureSeeded();

  /**
   * Ejecuta una consulta y, si falla (por ejemplo un corte con Supabase),
   * devuelve el valor por defecto en lugar de tumbar toda la página.
   */
  async function safeQuery<T>(fallback: T, run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      console.error(
        "[admin/panel] consulta con error, usando valores por defecto:",
        error,
      );
      return fallback;
    }
  }

  const [restaurantKpi] = await safeQuery(
    [{ total: 0, activos: 0, prueba: 0, mrr: 0 }],
    async () => {
      return db
        .select({
          total: sql<number>`cast(count(*) as int)`,
          activos: sql<number>`cast(count(*) filter (where ${restaurants.status} = 'activo') as int)`,
          prueba: sql<number>`cast(count(*) filter (where ${restaurants.status} = 'prueba') as int)`,
          mrr: sql<number>`cast(coalesce(sum(${restaurants.pricePerMonth}) filter (where ${restaurants.status} = 'activo'), 0) as int)`,
        })
        .from(restaurants);
    },
  );

  const [memberKpi] = await safeQuery(
    [{ total: 0, nuevos: 0, wallet: 0, premios: 0 }],
    async () => {
      return db
        .select({
          total: sql<number>`cast(count(*) as int)`,
          nuevos: sql<number>`cast(count(*) filter (where ${members.createdAt} > now() - interval '30 days') as int)`,
          wallet: sql<number>`cast(count(*) filter (where ${members.appleInstalled} or ${members.googleInstalled}) as int)`,
          premios: sql<number>`cast(coalesce(sum(${members.rewardsClaimed}), 0) as int)`,
        })
        .from(members);
    },
  );

  const [visitKpi] = await safeQuery(
    [{ total: 0, mes: 0, canjes: 0 }],
    async () => {
      return db
        .select({
          total: sql<number>`cast(count(*) as int)`,
          mes: sql<number>`cast(count(*) filter (where ${visits.createdAt} > now() - interval '30 days') as int)`,
          canjes: sql<number>`cast(count(*) filter (where ${visits.kind} = 'canje') as int)`,
        })
        .from(visits);
    },
  );

  const [leadKpi] = await safeQuery([{ total: 0, nuevos: 0 }], async () => {
    return db
      .select({
        total: sql<number>`cast(count(*) as int)`,
        nuevos: sql<number>`cast(count(*) filter (where ${leads.status} = 'nuevo') as int)`,
      })
      .from(leads);
  });

  const walletPlatform = await safeQuery([], async () => {
    return db
      .select({
        platform: walletEvents.platform,
        total: sql<number>`cast(count(*) as int)`,
      })
      .from(walletEvents)
      .groupBy(walletEvents.platform);
  });

  const restaurantRows = await safeQuery([], async () => {
    return db
      .select({
        restaurant: restaurants,
        memberCount: sql<number>`cast(count(${members.id}) as int)`,
        sellos: sql<number>`cast(coalesce(sum(${members.totalStamps}), 0) as int)`,
        conWallet: sql<number>`cast(count(${members.id}) filter (where ${members.appleInstalled} or ${members.googleInstalled}) as int)`,
        conAlertas: sql<number>`cast(count(${members.id}) filter (where ${members.proximityOptIn}) as int)`,
        premios: sql<number>`cast(coalesce(sum(${members.rewardsClaimed}), 0) as int)`,
        ultimoCliente: sql<string | null>`max(${members.createdAt})`,
      })
      .from(restaurants)
      .leftJoin(members, eq(members.restaurantId, restaurants.id))
      .groupBy(restaurants.id)
      .orderBy(desc(restaurants.createdAt));
  });

  const memberRows = await safeQuery([], async () => {
    return db
      .select({ member: members, restaurant: restaurants })
      .from(members)
      .innerJoin(restaurants, eq(members.restaurantId, restaurants.id))
      .orderBy(desc(members.createdAt))
      .limit(12);
  });

  const visitRows = await safeQuery([], async () => {
    return db
      .select({
        id: visits.id,
        kind: visits.kind,
        stamps: visits.stamps,
        note: visits.note,
        createdAt: visits.createdAt,
        memberName: members.name,
        code: members.code,
        restaurantName: restaurants.name,
      })
      .from(visits)
      .innerJoin(members, eq(visits.memberId, members.id))
      .innerJoin(restaurants, eq(visits.restaurantId, restaurants.id))
      .orderBy(desc(visits.createdAt))
      .limit(10);
  });

  const leadRows = await safeQuery([], async () => {
    return db.select().from(leads).orderBy(desc(leads.createdAt)).limit(10);
  });

  const [geofenceKpi] = await safeQuery(
    [{ total: 0, ultimas24: 0 }],
    async () => {
      return db
        .select({
          total: sql<number>`cast(count(*) as int)`,
          ultimas24: sql<number>`cast(count(*) filter (where ${geofenceEvents.createdAt} > now() - interval '24 hours') as int)`,
        })
        .from(geofenceEvents);
    },
  );

  const [optInKpi] = await safeQuery([{ total: 0 }], async () => {
    return db
      .select({
        total: sql<number>`cast(count(*) filter (where ${members.proximityOptIn}) as int)`,
      })
      .from(members);
  });

  const [geofenceConfigKpi] = await safeQuery(
    [{ conUbicacion: 0, notificando: 0 }],
    async () => {
      return db
        .select({
          conUbicacion: sql<number>`cast(count(*) filter (where ${restaurants.latitude} is not null) as int)`,
          notificando: sql<number>`cast(count(*) filter (where ${restaurants.promoActive} and ${restaurants.notifyProximity}) as int)`,
        })
        .from(restaurants);
    },
  );

  const promotionRows = await safeQuery([], async () => {
    return db
      .select({ promotion: promotions, restaurantName: restaurants.name })
      .from(promotions)
      .innerJoin(restaurants, eq(promotions.restaurantId, restaurants.id))
      .orderBy(desc(promotions.id))
      .limit(12);
  });

  const proximityRows = await safeQuery([], async () => {
    return db
      .select({
        id: geofenceEvents.id,
        distance: geofenceEvents.distanceMeters,
        platform: geofenceEvents.platform,
        createdAt: geofenceEvents.createdAt,
        notified: geofenceEvents.notified,
        memberName: members.name,
        restaurantName: restaurants.name,
        promoTitle: promotions.title,
      })
      .from(geofenceEvents)
      .innerJoin(members, eq(geofenceEvents.memberId, members.id))
      .innerJoin(restaurants, eq(geofenceEvents.restaurantId, restaurants.id))
      .leftJoin(promotions, eq(geofenceEvents.promotionId, promotions.id))
      .orderBy(desc(geofenceEvents.createdAt))
      .limit(10);
  });

  const configured = await safeQuery([], async () => {
    return db
      .select({
        id: restaurants.id,
        name: restaurants.name,
        plan: restaurants.plan,
        address: restaurants.address,
        city: restaurants.city,
        region: restaurants.region,
        latitude: restaurants.latitude,
        longitude: restaurants.longitude,
        geofenceRadius: restaurants.geofenceRadius,
        notifyProximity: restaurants.notifyProximity,
        promoTitle: restaurants.promoTitle,
        promoMessage: restaurants.promoMessage,
        promoActive: restaurants.promoActive,
      })
      .from(restaurants)
      .orderBy(desc(restaurants.createdAt));
  });

  const appleInstalls =
    walletPlatform.find((item) => item.platform === "apple")?.total ?? 0;
  const googleInstalls =
    walletPlatform.find((item) => item.platform === "google")?.total ?? 0;

  return (
    <main className="min-h-screen bg-ink-950">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-300 via-brand-500 to-brand-700 text-sm font-black text-ink-950">
              L
            </span>
            <div>
              <p className="font-display text-sm font-bold">
                Panel de administración
              </p>
              <p className="text-[11px] text-white/45">
                LealPass · operación y ventas
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/" className="btn-ghost !px-4 !py-2 !text-xs">
              Ver sitio
            </Link>
            <Link href="/validar" className="btn-ghost !px-4 !py-2 !text-xs">
              Validar sello
            </Link>
            <form action={adminLogout}>
              <button
                type="submit"
                className="btn-primary !px-4 !py-2 !text-xs"
              >
                Salir
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-10 px-5 py-10 lg:px-8">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="MRR"
            value={formatMoney(restaurantKpi?.mrr ?? 0)}
            hint={`${restaurantKpi?.activos ?? 0} restaurantes activos`}
          />
          <StatCard
            label="Restaurantes registrados"
            value={formatNumber(restaurantKpi?.total ?? 0)}
            hint={`${restaurantKpi?.activos ?? 0} activos · ${restaurantKpi?.prueba ?? 0} en prueba`}
          />
          <StatCard
            label="Clientes totales"
            value={formatNumber(memberKpi?.total ?? 0)}
            hint={`${memberKpi?.nuevos ?? 0} nuevos en 30 días`}
          />
          <StatCard
            label="Registros 30 días"
            value={formatNumber(
              restaurantRows.filter(
                (row) =>
                  Date.now() - new Date(row.restaurant.createdAt).getTime() <
                  30 * 86_400_000,
              ).length,
            )}
            hint="Restaurantes activados este mes"
          />
          <StatCard
            label="Pases en Wallet"
            value={formatNumber(memberKpi?.wallet ?? 0)}
            hint={`Apple ${appleInstalls} · Google ${googleInstalls}`}
          />
          <StatCard
            label="Sellos 30 días"
            value={formatNumber(visitKpi?.mes ?? 0)}
            hint={`${formatNumber(visitKpi?.total ?? 0)} históricos`}
          />
          <StatCard
            label="Premios canjeados"
            value={formatNumber(visitKpi?.canjes ?? 0)}
            hint={`${formatNumber(memberKpi?.premios ?? 0)} por miembros`}
          />
          <StatCard
            label="Leads"
            value={formatNumber(leadKpi?.total ?? 0)}
            hint={`${leadKpi?.nuevos ?? 0} sin contactar`}
          />
          <StatCard
            label="Ticket promedio"
            value={formatMoney(
              restaurantKpi && restaurantKpi.total > 0
                ? Math.round(
                    (restaurantKpi.mrr +
                      restaurantRows
                        .filter((row) => row.restaurant.status === "prueba")
                        .reduce(
                          (sum, row) => sum + row.restaurant.pricePerMonth,
                          0,
                        )) /
                      restaurantKpi.total,
                  )
                : 0,
            )}
            hint="Por restaurante suscrito"
          />
          <StatCard
            label="Geocercas activas"
            value={formatNumber(geofenceConfigKpi?.notificando ?? 0)}
            hint={`${geofenceConfigKpi?.conUbicacion ?? 0} locales con ubicación`}
          />
          <StatCard
            label="Alertas por cercanía"
            value={formatNumber(geofenceKpi?.total ?? 0)}
            hint={`${geofenceKpi?.ultimas24 ?? 0} en las últimas 24 h`}
          />
          <StatCard
            label="Clientes con alertas"
            value={formatNumber(optInKpi?.total ?? 0)}
            hint="Aceptaron notificaciones de cercanía"
          />
        </section>

        <section className="glass rounded-[28px] p-6 lg:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold">
                Geocercas y notificaciones por cercanía
              </h2>
              <p className="text-sm text-white/55">
                Define el radio alrededor de cada local. El pase en Wallet
                muestra la promoción en la pantalla de bloqueo cuando el cliente
                entra al área.
              </p>
            </div>
            <span className="chip">
              {geofenceConfigKpi?.notificando ?? 0} notificando ahora
            </span>
          </div>
          <div className="mt-6 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {configured.map((restaurant) => (
              <AdminGeofenceForm key={restaurant.id} restaurant={restaurant} />
            ))}
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="glass rounded-[28px] p-6 lg:p-8">
            <h2 className="font-display text-xl font-bold">
              Promociones por cercanía
            </h2>
            <p className="text-sm text-white/55">
              Mensajes que se disparan al entrar en el radio del local.
            </p>
            <ul className="mt-6 divide-y divide-white/8">
              {promotionRows.map((row) => (
                <li
                  key={row.promotion.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">
                      {row.promotion.title}
                    </p>
                    <p className="text-xs text-white/45">
                      {row.restaurantName}
                    </p>
                    <p className="mt-1 max-w-md text-xs italic text-white/50">
                      “{row.promotion.message}”
                    </p>
                    <p className="mt-1 text-[10px] uppercase tracking-widest text-white/30">
                      {row.promotion.radiusMeters
                        ? `radio propio ${formatDistance(row.promotion.radiusMeters)}`
                        : "radio del local"}{" "}
                      · {formatNumber(row.promotion.sentCount)} envíos
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge
                      status={row.promotion.active ? "activo" : "pausado"}
                    />
                    <form action={togglePromotion}>
                      <input type="hidden" name="id" value={row.promotion.id} />
                      <button
                        type="submit"
                        className="rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white/70 hover:bg-white/10"
                      >
                        {row.promotion.active ? "Pausar" : "Activar"}
                      </button>
                    </form>
                    <form action={deletePromotion}>
                      <input type="hidden" name="id" value={row.promotion.id} />
                      <button
                        type="submit"
                        className="text-[11px] text-red-300/80 hover:text-red-300"
                      >
                        Borrar
                      </button>
                    </form>
                  </div>
                </li>
              ))}
              {promotionRows.length === 0 && (
                <li className="py-6 text-sm text-white/45">
                  Aún no hay promociones creadas.
                </li>
              )}
            </ul>
          </section>

          <section className="glass rounded-[28px] p-6 lg:p-8">
            <h2 className="font-display text-xl font-bold">Nueva promoción</h2>
            <p className="text-sm text-white/55">
              Se dispara automáticamente por geocerca.
            </p>
            <div className="mt-6">
              <AdminPromotionForm
                restaurants={configured.map((item) => ({
                  id: item.id,
                  name: item.name,
                }))}
              />
            </div>
          </section>
        </div>

        <section className="glass rounded-[28px] p-6 lg:p-8">
          <h2 className="font-display text-xl font-bold">
            Alertas enviadas recientemente
          </h2>
          <p className="text-sm text-white/55">
            Cada vez que un miembro entra al radio del local con notificaciones
            activas.
          </p>
          <ul className="mt-6 divide-y divide-white/8">
            {proximityRows.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white/90">
                    {item.memberName}
                  </p>
                  <p className="truncate text-xs text-white/45">
                    {item.restaurantName} ·{" "}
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
                Todavía no se disparan alertas: define la ubicación de un local
                y prueba desde un pase.
              </li>
            )}
          </ul>
        </section>

        <section className="glass rounded-[28px] p-6 lg:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold">
                Todos mis restaurantes registrados
              </h2>
              <p className="text-sm text-white/55">
                Cada cuenta activada queda guardada aquí con su totalidad de
                clientes. Entra a «Clientes» para ver el detalle completo de
                cada local.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="chip">{restaurantRows.length} cuentas</span>
              <span className="chip !text-brand-300">
                {formatNumber(
                  restaurantRows.reduce((sum, row) => sum + row.memberCount, 0),
                )}{" "}
                clientes en total
              </span>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="text-[10px] uppercase tracking-[0.16em] text-white/40">
                <tr>
                  <th className="pb-3">Restaurante</th>
                  <th className="pb-3">Acceso</th>
                  <th className="pb-3">Plan</th>
                  <th className="pb-3">Estado</th>
                  <th className="pb-3">Clientes</th>
                  <th className="pb-3">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {restaurantRows.map((row) => (
                  <tr key={row.restaurant.id} className="align-top">
                    <td className="py-4 pr-4">
                      <p className="font-semibold">{row.restaurant.name}</p>
                      <p className="text-xs text-white/45">
                        {row.restaurant.city ?? "—"} ·{" "}
                        {row.restaurant.contactName ?? "—"}
                      </p>
                      <Link
                        href={`/j/${row.restaurant.slug}`}
                        className="font-mono text-[11px] text-brand-300 hover:underline"
                      >
                        /j/{row.restaurant.slug}
                      </Link>
                    </td>
                    <td className="py-4 pr-4">
                      <p className="text-xs text-white/70">
                        {row.restaurant.email ?? "sin correo"}
                      </p>
                      <p
                        className={`text-[10px] font-semibold uppercase tracking-wide ${
                          row.restaurant.passwordHash
                            ? "text-mint-400"
                            : "text-white/35"
                        }`}
                      >
                        {row.restaurant.passwordHash
                          ? "puede ingresar"
                          : "sin contraseña"}
                      </p>
                      <form
                        action={adminSetRestaurantPassword}
                        className="mt-2 flex items-center gap-1.5"
                      >
                        <input
                          type="hidden"
                          name="id"
                          value={row.restaurant.id}
                        />
                        <input
                          name="password"
                          type="text"
                          minLength={8}
                          placeholder="nueva clave"
                          className="field !w-auto !px-2 !py-1.5 !text-[11px]"
                        />
                        <button
                          type="submit"
                          className="rounded-lg border border-white/15 px-2 py-1.5 text-[11px] font-semibold text-white/70 hover:bg-white/10"
                        >
                          Fijar
                        </button>
                      </form>
                    </td>
                    <td className="py-4 pr-4">
                      <form
                        action={setRestaurantPlan}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="hidden"
                          name="id"
                          value={row.restaurant.id}
                        />
                        <select
                          name="plan"
                          defaultValue={row.restaurant.plan}
                          className="field !w-auto !px-2 !py-1.5 !text-xs"
                        >
                          <option value="esencial" className="bg-ink-900">
                            Esencial
                          </option>
                          <option value="pro" className="bg-ink-900">
                            Pro
                          </option>
                        </select>
                        <button
                          type="submit"
                          className="rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white/70 hover:bg-white/10"
                        >
                          OK
                        </button>
                      </form>
                      <p className="mt-1 text-[11px] text-white/45">
                        {formatMoney(row.restaurant.pricePerMonth)}/mes
                      </p>
                    </td>
                    <td className="py-4 pr-4">
                      <StatusBadge status={row.restaurant.status} />
                      <form
                        action={setRestaurantStatus}
                        className="mt-2 flex items-center gap-2"
                      >
                        <input
                          type="hidden"
                          name="id"
                          value={row.restaurant.id}
                        />
                        <select
                          name="status"
                          defaultValue={row.restaurant.status}
                          className="field !w-auto !px-2 !py-1.5 !text-xs"
                        >
                          {["prueba", "activo", "pausado"].map((status) => (
                            <option
                              key={status}
                              value={status}
                              className="bg-ink-900"
                            >
                              {status}
                            </option>
                          ))}
                        </select>
                        <button
                          type="submit"
                          className="rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white/70 hover:bg-white/10"
                        >
                          OK
                        </button>
                      </form>
                    </td>
                    <td className="py-4 pr-4">
                      <p className="font-display text-lg font-bold">
                        {formatNumber(row.memberCount)}
                      </p>
                      <p className="text-[10px] leading-relaxed text-white/40">
                        {formatNumber(row.conWallet)} con Wallet
                        <br />
                        {formatNumber(row.conAlertas)} con alertas
                        <br />
                        {formatNumber(row.premios)} premios
                      </p>
                      <p className="mt-1 text-[10px] text-white/35">
                        Último: {formatDateTime(row.ultimoCliente)}
                      </p>
                    </td>
                    <td className="py-4 pr-4">
                      <div className="flex flex-col items-start gap-1.5">
                        <Link
                          href={`/admin/panel/${row.restaurant.id}`}
                          className="rounded-lg bg-brand-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-brand-200 hover:bg-brand-500/30"
                        >
                          Ver clientes ({formatNumber(row.memberCount)})
                        </Link>
                        <a
                          href={`/api/admin/restaurantes/${row.restaurant.id}/clientes.csv`}
                          className="rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white/70 hover:bg-white/10"
                        >
                          Exportar CSV
                        </a>
                        <form action={deleteRestaurant}>
                          <input
                            type="hidden"
                            name="id"
                            value={row.restaurant.id}
                          />
                          <button
                            type="submit"
                            className="rounded-lg border border-red-500/30 px-2.5 py-1.5 text-[11px] font-semibold text-red-300 hover:bg-red-500/10"
                          >
                            Eliminar
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="glass rounded-[28px] p-6 lg:p-8">
            <h2 className="font-display text-xl font-bold">
              Leads comerciales
            </h2>
            <p className="text-sm text-white/55">
              Contactos que llegan desde la landing.
            </p>
            <ul className="mt-6 divide-y divide-white/8">
              {leadRows.map((lead) => (
                <li
                  key={lead.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">
                      {lead.name} ·{" "}
                      <span className="text-white/70">
                        {lead.restaurantName}
                      </span>
                    </p>
                    <p className="text-xs text-white/45">
                      {lead.email} {lead.phone ? `· ${lead.phone}` : ""}{" "}
                      {lead.city ? `· ${lead.city}` : ""}
                    </p>
                    {lead.message && (
                      <p className="mt-1 max-w-md text-xs italic text-white/50">
                        “{lead.message}”
                      </p>
                    )}
                    <p className="mt-1 text-[10px] uppercase tracking-widest text-white/30">
                      {getPlan(lead.plan).name} ·{" "}
                      {formatDateTime(lead.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={lead.status} />
                    <form
                      action={setLeadStatus}
                      className="flex items-center gap-2"
                    >
                      <input type="hidden" name="id" value={lead.id} />
                      <select
                        name="status"
                        defaultValue={lead.status}
                        className="field !w-auto !px-2 !py-1.5 !text-xs"
                      >
                        {["nuevo", "contactado", "ganado", "perdido"].map(
                          (status) => (
                            <option
                              key={status}
                              value={status}
                              className="bg-ink-900"
                            >
                              {status}
                            </option>
                          ),
                        )}
                      </select>
                      <button
                        type="submit"
                        className="rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white/70 hover:bg-white/10"
                      >
                        OK
                      </button>
                    </form>
                    <form action={deleteLead}>
                      <input type="hidden" name="id" value={lead.id} />
                      <button
                        type="submit"
                        className="text-[11px] text-red-300/80 hover:text-red-300"
                      >
                        Borrar
                      </button>
                    </form>
                  </div>
                </li>
              ))}
              {leadRows.length === 0 && (
                <li className="py-6 text-sm text-white/45">
                  Aún no hay leads.
                </li>
              )}
            </ul>
          </section>

          <section className="glass rounded-[28px] p-6 lg:p-8">
            <h2 className="font-display text-xl font-bold">
              Nuevo restaurante
            </h2>
            <p className="text-sm text-white/55">
              Alta manual desde el equipo comercial.
            </p>
            <div className="mt-6">
              <AdminNewRestaurant />
            </div>
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="glass rounded-[28px] p-6 lg:p-8">
            <h2 className="font-display text-xl font-bold">Últimos miembros</h2>
            <p className="text-sm text-white/55">
              Ajusta sellos o abre el pase digital.
            </p>
            <ul className="mt-6 divide-y divide-white/8">
              {memberRows.map((row) => (
                <li key={row.member.id} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{row.member.name}</p>
                      <p className="text-xs text-white/45">
                        {row.restaurant.name} ·{" "}
                        <span className="font-mono">{row.member.code}</span>
                      </p>
                      <p className="mt-1 text-[10px] uppercase tracking-widest text-white/30">
                        {formatDateTime(row.member.createdAt)} ·{" "}
                        {row.member.appleInstalled ? "Apple" : ""}
                        {row.member.appleInstalled && row.member.googleInstalled
                          ? " / "
                          : ""}
                        {row.member.googleInstalled ? "Google" : ""}
                        {!row.member.appleInstalled &&
                        !row.member.googleInstalled
                          ? "sin Wallet"
                          : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-white/[0.06] px-3 py-1 text-[11px] text-white/70">
                        {row.member.stamps}/{row.restaurant.stampsGoal} sellos
                      </span>
                      <form
                        action={adminAdjustStamps}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="hidden"
                          name="memberId"
                          value={row.member.id}
                        />
                        <input type="hidden" name="delta" value="1" />
                        <button
                          type="submit"
                          className="rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white/75 hover:bg-white/10"
                        >
                          +1
                        </button>
                      </form>
                      <form
                        action={adminAdjustStamps}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="hidden"
                          name="memberId"
                          value={row.member.id}
                        />
                        <input type="hidden" name="delta" value="-1" />
                        <button
                          type="submit"
                          className="rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white/75 hover:bg-white/10"
                        >
                          -1
                        </button>
                      </form>
                      <Link
                        href={`/pase/${row.member.passToken}`}
                        className="rounded-lg bg-brand-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-brand-200 hover:bg-brand-500/30"
                      >
                        Ver pase
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="glass rounded-[28px] p-6 lg:p-8">
            <h2 className="font-display text-xl font-bold">
              Movimientos recientes
            </h2>
            <p className="text-sm text-white/55">
              Sellos y canjes en todos los restaurantes.
            </p>
            <ul className="mt-6 divide-y divide-white/8">
              {visitRows.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white/90">
                      {item.memberName}
                    </p>
                    <p className="truncate text-xs text-white/45">
                      {item.restaurantName} ·{" "}
                      {item.note ??
                        (item.kind === "canje" ? "Canje de premio" : "Sello")}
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
                <li className="py-6 text-sm text-white/45">
                  Sin movimientos aún.
                </li>
              )}
            </ul>
          </section>
        </div>

        <section className="glass rounded-[28px] p-6 lg:p-8">
          <h2 className="font-display text-xl font-bold">
            Integraciones de Wallet
          </h2>
          <p className="text-sm text-white/55">
            Estado de los certificados que permiten firmar los pases en
            producción.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <p className="font-display font-bold">Apple Wallet</p>
              <p className="mt-1 text-xs text-white/50">
                Variables: <span className="font-mono">APPLE_WALLET_CERT</span>,{" "}
                <span className="font-mono">APPLE_WALLET_KEY</span>,{" "}
                <span className="font-mono">APPLE_WALLET_PASS_ID</span>
              </p>
              <p
                className={`mt-3 text-xs font-semibold ${
                  process.env.APPLE_WALLET_CERT
                    ? "text-mint-400"
                    : "text-brand-300"
                }`}
              >
                {process.env.APPLE_WALLET_CERT
                  ? "Certificado cargado"
                  : "Modo demo (sin certificado)"}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <p className="font-display font-bold">Google Wallet</p>
              <p className="mt-1 text-xs text-white/50">
                Variables:{" "}
                <span className="font-mono">GOOGLE_WALLET_ISSUER_ID</span>,{" "}
                <span className="font-mono">GOOGLE_WALLET_SA_JSON</span>
              </p>
              <p
                className={`mt-3 text-xs font-semibold ${
                  process.env.GOOGLE_WALLET_ISSUER_ID
                    ? "text-mint-400"
                    : "text-brand-300"
                }`}
              >
                {process.env.GOOGLE_WALLET_ISSUER_ID
                  ? "ID de emisor configurado"
                  : "Modo demo (sin ID de emisor)"}
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
