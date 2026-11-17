import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import QRCode from "qrcode";
import { db } from "@/db";
import { members, restaurants, visits } from "@/db/schema";
import PassVisual from "@/components/pass-visual";
import WalletButtons from "@/components/wallet-buttons";
import ProximityCheck from "@/components/proximity-check";
import { formatDate, formatDateTime } from "@/lib/plans";
import { formatDistance } from "@/lib/geo";
import { initials } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [row] = await db
    .select({ name: members.name, restaurant: restaurants.name })
    .from(members)
    .innerJoin(restaurants, eq(members.restaurantId, restaurants.id))
    .where(eq(members.passToken, token))
    .limit(1);
  return {
    title: row ? `Pase de ${row.name} · ${row.restaurant}` : "Pase · LealPass",
    description: "Tarjeta de sellos digital con pase en Apple Wallet y Google Wallet.",
  };
}

export default async function PassPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ add?: string }>;
}) {
  const { token } = await params;
  const { add } = await searchParams;
  const autoPlatform = add === "apple" || add === "google" ? add : undefined;

  const [row] = await db
    .select({ member: members, restaurant: restaurants })
    .from(members)
    .innerJoin(restaurants, eq(members.restaurantId, restaurants.id))
    .where(eq(members.passToken, token))
    .limit(1);

  if (!row) notFound();

  const { member, restaurant } = row;
  const goal = restaurant.stampsGoal;
  const filled = member.stamps % goal === 0 && member.stamps > 0 ? goal : member.stamps % goal;
  const ready = filled >= goal;

  const history = await db
    .select()
    .from(visits)
    .where(eq(visits.memberId, member.id))
    .orderBy(desc(visits.createdAt))
    .limit(6);

  const qrSvg = await QRCode.toString(member.code, {
    type: "svg",
    margin: 0,
    width: 180,
    errorCorrectionLevel: "M",
    color: { dark: "#0b0a0f", light: "#ffffff" },
  });

  return (
    <main
      className="relative min-h-screen overflow-hidden pb-20"
      style={{
        background: `radial-gradient(90% 55% at 50% 0%, ${restaurant.brandColor}2e, transparent 70%), #08060a`,
      }}
    >
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 pt-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 text-sm text-white/60 hover:text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-300 via-brand-500 to-brand-700 text-xs font-black text-ink-950">
            L
          </span>
          LealPass
        </Link>
        <Link href={`/j/${restaurant.slug}`} className="text-sm text-white/50 hover:text-white">
          {restaurant.name}
        </Link>
      </header>

      <section className="mx-auto grid max-w-5xl gap-8 px-5 pt-8 lg:grid-cols-[1fr_1fr] lg:px-8">
        <div className="space-y-5">
          <div>
            <span className="chip">Pase digital</span>
            <h1 className="mt-4 font-display text-3xl font-extrabold sm:text-4xl">
              Hola, {member.name.split(" ")[0]} 👋
            </h1>
            <p className="mt-2 text-sm text-white/60">
              {ready
                ? `¡Listo! Reclama ${restaurant.rewardName} en tu próxima visita.`
                : `Te faltan ${goal - filled} visitas para ${restaurant.rewardName}.`}
            </p>
          </div>

          <div className="rounded-[26px] border border-white/12 bg-ink-900/70 p-6 backdrop-blur">
            <div className="flex items-center gap-3">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-2xl text-sm font-bold text-ink-950"
                style={{ background: restaurant.brandColor }}
              >
                {initials(member.name)}
              </span>
              <div>
                <p className="font-display text-lg font-bold">{member.name}</p>
                <p className="font-mono text-xs tracking-[0.2em] text-white/45">{member.code}</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                { label: "Sellos actuales", value: `${member.stamps}/${goal}` },
                { label: "Visitas totales", value: `${member.totalStamps}` },
                { label: "Premios", value: `${member.rewardsClaimed}` },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl bg-white/[0.05] p-3">
                  <p className="text-[10px] uppercase tracking-widest text-white/40">{item.label}</p>
                  <p className="font-display text-lg font-bold">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between text-xs text-white/50">
                <span>Progreso del premio</span>
                <span>{Math.round((filled / goal) * 100)}%</span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${(filled / goal) * 100}%`,
                    background: `linear-gradient(90deg, ${restaurant.brandColor}, #fbbf24)`,
                  }}
                />
              </div>
            </div>

            {restaurant.latitude !== null && restaurant.longitude !== null && (
              <p className="mt-4 flex items-center gap-2 text-[11px] text-white/50">
                <span aria-hidden>📍</span>
                {restaurant.address ?? restaurant.city ?? "Local"} · alertas dentro de{" "}
                {formatDistance(restaurant.geofenceRadius)}
              </p>
            )}
          </div>

          <WalletButtons
              token={member.passToken}
              brandColor={restaurant.brandColor}
              autoPlatform={autoPlatform}
            />

          <ProximityCheck
            token={member.passToken}
            restaurantName={restaurant.name}
            brandColor={restaurant.brandColor}
            latitude={restaurant.latitude}
            longitude={restaurant.longitude}
            radiusMeters={restaurant.geofenceRadius}
            promoTitle={restaurant.promoTitle ?? "Promoción de cercanía"}
            promoMessage={
              restaurant.promoMessage ??
              "Muestra tu pase en caja y acumula el sello de hoy."
            }
          />

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-xs leading-relaxed text-white/55">
            <p className="font-semibold text-white/80">¿Cómo uso mi pase?</p>
            <p className="mt-2">
              Muestra el código <span className="font-mono text-white">{member.code}</span> al
              pagar. El equipo suma el sello y este pase se actualiza automáticamente en tu Wallet.
            </p>
            <p className="mt-2">
              En iPhone: toca «Añadir a Apple Wallet». En Android: toca «Añadir a Google Wallet». Si
              prefieres no usar la Wallet, guarda esta página en tu pantalla de inicio.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div className="sticky top-6 space-y-5">
            <PassVisual
              brandColor={restaurant.brandColor}
              restaurantName={restaurant.name}
              rewardName={restaurant.rewardName}
              memberName={member.name}
              code={member.code}
              stamps={member.stamps}
              goal={goal}
              qrSvg={qrSvg}
            />

            <div className="rounded-[26px] border border-white/12 bg-ink-900/70 p-6 backdrop-blur">
              <p className="text-sm font-semibold text-white">Tu actividad</p>
              <ul className="mt-4 space-y-3">
                {history.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-4 text-xs">
                    <span className="flex items-start gap-2.5">
                      <span
                        className={`mt-1 h-2 w-2 rounded-full ${
                          item.kind === "canje" ? "bg-mint-400" : restaurant.brandColor
                        }`}
                      />
                      <span>
                        <span className="block font-semibold text-white/85">
                          {item.kind === "canje" ? "Premio canjeado" : `+${item.stamps} sello`}
                        </span>
                        {item.note && <span className="text-white/45">{item.note}</span>}
                      </span>
                    </span>
                    <span className="shrink-0 text-white/40">{formatDateTime(item.createdAt)}</span>
                  </li>
                ))}
                {history.length === 0 && (
                  <li className="text-xs text-white/45">Aún no tienes movimientos registrados.</li>
                )}
              </ul>
              <p className="mt-5 border-t border-white/10 pt-4 text-[11px] text-white/40">
                Miembro desde {formatDate(member.createdAt)} ·{" "}
                {member.appleInstalled || member.googleInstalled
                  ? "Pase instalado en Wallet"
                  : "Aún no instalas el pase"}
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
