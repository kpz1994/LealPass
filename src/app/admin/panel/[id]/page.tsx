import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  geofenceEvents,
  members,
  promotions,
  restaurants,
  visits,
  walletEvents,
} from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
  getPlan,
} from "@/lib/plans";
import { formatDistance } from "@/lib/geo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Clientes del restaurante · Panel admin LealPass",
};

export default async function AdminRestaurantDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  if (!(await isAdmin())) redirect("/admin");

  const { id } = await params;
  const { q } = await searchParams;
  const restaurantId = Number(id);
  if (!Number.isInteger(restaurantId) || restaurantId <= 0) notFound();

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, restaurantId))
    .limit(1);

  if (!restaurant) notFound();

  const search = (q ?? "").trim();
  const filter = search
    ? or(
        ilike(members.name, `%${search}%`),
        ilike(members.code, `%${search}%`),
        ilike(members.email, `%${search}%`),
        ilike(members.phone, `%${search}%`),
      )
    : undefined;

  const [kpi] = await db
    .select({
      total: sql<number>`cast(count(*) as int)`,
      wallet: sql<number>`cast(count(*) filter (where ${members.appleInstalled} or ${members.googleInstalled}) as int)`,
      apple: sql<number>`cast(count(*) filter (where ${members.appleInstalled}) as int)`,
      google: sql<number>`cast(count(*) filter (where ${members.googleInstalled}) as int)`,
      alertas: sql<number>`cast(count(*) filter (where ${members.proximityOptIn}) as int)`,
      premios: sql<number>`cast(coalesce(sum(${members.rewardsClaimed}), 0) as int)`,
      sellos: sql<number>`cast(coalesce(sum(${members.totalStamps}), 0) as int)`,
      nuevos30: sql<number>`cast(count(*) filter (where ${members.createdAt} > now() - interval '30 days') as int)`,
    })
    .from(members)
    .where(eq(members.restaurantId, restaurantId));

  const customerRows = await db
    .select()
    .from(members)
    .where(and(eq(members.restaurantId, restaurantId), filter))
    .orderBy(desc(members.createdAt))
    .limit(300);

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
    })
    .from(geofenceEvents)
    .where(eq(geofenceEvents.restaurantId, restaurantId));

  const [walletKpi] = await db
    .select({ total: sql<number>`cast(count(*) as int)` })
    .from(walletEvents)
    .where(eq(walletEvents.restaurantId, restaurantId));

  const promoRows = await db
    .select()
    .from(promotions)
    .where(eq(promotions.restaurantId, restaurantId))
    .orderBy(desc(promotions.id));

  const recentVisits = await db
    .select({
      id: visits.id,
      kind: visits.kind,
      stamps: visits.stamps,
      note: visits.note,
      createdAt: visits.createdAt,
      memberName: members.name,
    })
    .from(visits)
    .innerJoin(members, eq(visits.memberId, members.id))
    .where(eq(visits.restaurantId, restaurantId))
    .orderBy(desc(visits.createdAt))
    .limit(12);

  const plan = getPlan(restaurant.plan);
  const goal = restaurant.stampsGoal;

  return (
    <main className="min-h-screen bg-ink-950">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4 lg:px-8">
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
                {restaurant.email ?? "sin correo"} · plan {plan.name} · estado {restaurant.status}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`/api/admin/restaurantes/${restaurant.id}/clientes.csv`}
              className="btn-ghost !px-4 !py-2 !text-xs"
            >
              Exportar CSV
            </a>
            <Link href="/admin/panel" className="btn-primary !px-4 !py-2 !text-xs">
              ← Volver al panel
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-5 py-8 lg:px-8">
        <section className="glass rounded-[28px] p-6 lg:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="chip !text-brand-300">Ficha del local</span>
              <h1 className="mt-3 font-display text-2xl font-extrabold">{restaurant.name}</h1>
              <p className="mt-2 text-sm text-white/60">
                {restaurant.address ?? "Sin dirección"}
                {restaurant.city ? ` · ${restaurant.city}` : ""}
                {restaurant.region ? ` · ${restaurant.region}` : ""}
              </p>
              <p className="mt-1 text-xs text-white/45">
                Registrado el {formatDate(restaurant.createdAt)} · contacto{" "}
                {restaurant.contactName ?? "—"}
                {restaurant.phone ? ` · ${restaurant.phone}` : ""}
              </p>
              <Link
                href={`/j/${restaurant.slug}`}
                className="mt-2 inline-block font-mono text-xs text-brand-300 hover:underline"
              >
                /j/{restaurant.slug}
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-2xl bg-white/[0.04] p-3">
                <p className="text-[10px] uppercase tracking-widest text-white/40">Geocerca</p>
                <p className="font-display text-base font-bold">
                  {restaurant.latitude !== null
                    ? formatDistance(restaurant.geofenceRadius)
                    : "—"}
                </p>
              </div>
              <div className="rounded-2xl bg-white/[0.04] p-3">
                <p className="text-[10px] uppercase tracking-widest text-white/40">Meta sellos</p>
                <p className="font-display text-base font-bold">{goal}</p>
              </div>
              <div className="rounded-2xl bg-white/[0.04] p-3">
                <p className="text-[10px] uppercase tracking-widest text-white/40">Suscripción</p>
                <p className="font-display text-base font-bold">
                  {formatMoney(restaurant.pricePerMonth)}
                  <span className="block text-[10px] font-medium text-white/45">
                    neto + IVA 19%
                  </span>
                </p>
              </div>
              <div className="col-span-2 rounded-2xl bg-white/[0.04] p-3 sm:col-span-3">
                <p className="text-[10px] uppercase tracking-widest text-white/40">Recompensa</p>
                <p className="text-sm font-semibold">{restaurant.rewardName}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Clientes totales", value: formatNumber(kpi?.total ?? 0), hint: `${formatNumber(kpi?.nuevos30 ?? 0)} nuevos en 30 días` },
            {
              label: "Pases en Wallet",
              value: formatNumber(kpi?.wallet ?? 0),
              hint: `Apple ${formatNumber(kpi?.apple ?? 0)} · Google ${formatNumber(kpi?.google ?? 0)}`,
            },
            {
              label: "Con alertas por cercanía",
              value: formatNumber(kpi?.alertas ?? 0),
              hint: `${formatNumber(geoKpi?.total ?? 0)} alertas enviadas`,
            },
            {
              label: "Sellos acumulados",
              value: formatNumber(kpi?.sellos ?? 0),
              hint: `${formatNumber(kpi?.premios ?? 0)} premios canjeados`,
            },
          ].map((item) => (
            <div key={item.label} className="glass rounded-2xl p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
                {item.label}
              </p>
              <p className="mt-2 font-display text-2xl font-extrabold">{item.value}</p>
              <p className="mt-1 text-xs text-white/45">{item.hint}</p>
            </div>
          ))}
        </section>

        <section className="glass rounded-[28px] p-6 lg:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold">
                Clientes registrados ({formatNumber(kpi?.total ?? 0)})
              </h2>
              <p className="text-sm text-white/55">
                Totalidad de clientes de este local, con sus sellos y su pase.
              </p>
            </div>
            <form className="flex items-end gap-2">
              <div>
                <label className="label" htmlFor="q">
                  Buscar cliente
                </label>
                <input
                  id="q"
                  name="q"
                  defaultValue={search}
                  className="field !w-56 !py-2 !text-sm"
                  placeholder="Nombre, código, correo o teléfono"
                />
              </div>
              <button type="submit" className="btn-ghost !px-4 !py-2 !text-xs">
                Buscar
              </button>
              {search && (
                <Link href={`/admin/panel/${restaurant.id}`} className="text-xs text-white/45 hover:text-white">
                  Limpiar
                </Link>
              )}
            </form>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="text-[10px] uppercase tracking-[0.16em] text-white/40">
                <tr>
                  <th className="pb-3">Cliente</th>
                  <th className="pb-3">Contacto</th>
                  <th className="pb-3">Código</th>
                  <th className="pb-3">Sellos</th>
                  <th className="pb-3">Wallet</th>
                  <th className="pb-3">Registrado</th>
                  <th className="pb-3">Pase</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {customerRows.map((member) => (
                  <tr key={member.id}>
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold">{member.name}</p>
                      <p className="text-[10px] uppercase tracking-widest text-white/30">
                        {member.totalStamps} visitas · {member.rewardsClaimed} premios
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-white/60">
                      <p>{member.email ?? "—"}</p>
                      <p className="text-white/40">{member.phone ?? "—"}</p>
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-[11px] text-white/70">
                      {member.code}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] text-white/80">
                        {member.stamps}/{goal}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 text-[11px]">
                      <span className={member.appleInstalled ? "text-white/80" : "text-white/30"}>
                        Apple
                      </span>
                      {" · "}
                      <span className={member.googleInstalled ? "text-white/80" : "text-white/30"}>
                        Google
                      </span>
                      {member.proximityOptIn && (
                        <span className="ml-1 text-mint-400"> · alertas</span>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 text-[11px] text-white/50">
                      {formatDate(member.createdAt)}
                      <br />
                      <span className="text-white/35">
                        última visita {formatDateTime(member.lastVisitAt)}
                      </span>
                    </td>
                    <td className="py-3.5">
                      <Link
                        href={`/pase/${member.passToken}`}
                        className="rounded-lg bg-brand-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-brand-200 hover:bg-brand-500/30"
                      >
                        Ver pase
                      </Link>
                    </td>
                  </tr>
                ))}
                {customerRows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-sm text-white/45">
                      {search
                        ? `Sin resultados para “${search}”.`
                        : "Este local todavía no tiene clientes registrados."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {(kpi?.total ?? 0) > customerRows.length && (
            <p className="mt-4 text-xs text-white/40">
              Mostrando {customerRows.length} de {formatNumber(kpi?.total ?? 0)} clientes. Usa el
              buscador o exporta el CSV para verlos todos.
            </p>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="glass rounded-[28px] p-6 lg:p-8">
            <h2 className="font-display text-xl font-bold">Promociones del local</h2>
            <p className="text-sm text-white/55">
              {restaurant.promoActive
                ? `Notificación activa: “${restaurant.promoTitle ?? "—"}”`
                : "Sin notificación por cercanía activa."}
            </p>
            <ul className="mt-5 divide-y divide-white/8">
              {promoRows.map((promo) => (
                <li key={promo.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{promo.title}</p>
                    <p className="text-[11px] text-white/45">
                      {promo.radiusMeters
                        ? `radio propio ${formatDistance(promo.radiusMeters)}`
                        : "radio del local"}{" "}
                      · {formatNumber(promo.sentCount)} envíos
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      promo.active ? "bg-mint-500/15 text-mint-400" : "bg-white/10 text-white/45"
                    }`}
                  >
                    {promo.active ? "activa" : "pausada"}
                  </span>
                </li>
              ))}
              {promoRows.length === 0 && (
                <li className="py-4 text-sm text-white/45">Sin promociones creadas.</li>
              )}
            </ul>
          </section>

          <section className="glass rounded-[28px] p-6 lg:p-8">
            <h2 className="font-display text-xl font-bold">Movimientos recientes</h2>
            <p className="text-sm text-white/55">
              {formatNumber(visitKpi?.total ?? 0)} sellos y canjes ·{" "}
              {formatNumber(visitKpi?.mes ?? 0)} en 30 días
            </p>
            <ul className="mt-5 divide-y divide-white/8">
              {recentVisits.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{item.memberName}</p>
                    <p className="truncate text-xs text-white/45">
                      {item.note ?? (item.kind === "canje" ? "Canje de premio" : "Sello")}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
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
              {recentVisits.length === 0 && (
                <li className="py-4 text-sm text-white/45">Sin movimientos aún.</li>
              )}
            </ul>
          </section>
        </div>

        <p className="text-center text-xs text-white/35">
          Instalaciones de pase registradas: {formatNumber(walletKpi?.total ?? 0)}
        </p>
      </div>
    </main>
  );
}
