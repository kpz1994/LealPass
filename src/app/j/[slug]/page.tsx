import { notFound } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { members, restaurants } from "@/db/schema";
import Reveal from "@/components/reveal";
import { JoinForm } from "@/components/forms";
import PassVisual from "@/components/pass-visual";
import { formatNumber } from "@/lib/plans";
import { formatDistance } from "@/lib/geo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [restaurant] = await db
    .select({ name: restaurants.name, reward: restaurants.rewardName })
    .from(restaurants)
    .where(eq(restaurants.slug, slug))
    .limit(1);
  if (!restaurant) return { title: "Programa no encontrado · LealPass" };
  return {
    title: `${restaurant.name} · Únete y gana ${restaurant.reward}`,
    description: `Únete al programa de fidelización de ${restaurant.name} y guarda tu pase en Apple Wallet o Google Wallet.`,
  };
}

export default async function JoinPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.slug, slug))
    .limit(1);

  if (!restaurant) notFound();

  const [stats] = await db
    .select({ total: sql<number>`cast(count(*) as int)` })
    .from(members)
    .where(eq(members.restaurantId, restaurant.id));

  return (
    <main
      className="relative min-h-screen overflow-hidden"
      style={{
        background: `radial-gradient(90% 60% at 50% 0%, ${restaurant.brandColor}33, transparent 70%), #08060a`,
      }}
    >
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-14 lg:grid-cols-[1fr_0.95fr] lg:items-center lg:py-20 lg:px-8">
        <Reveal>
          <span className="chip">Programa de lealtad oficial</span>
          <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight sm:text-5xl">
            {restaurant.name}
          </h1>
          <p className="mt-4 text-lg text-white/70">
            Acumula <span className="font-semibold text-white">{restaurant.stampsGoal} visitas</span>{" "}
            y gana <span className="font-semibold text-white">{restaurant.rewardName}</span>. Tu
            tarjeta vive en el celular: sin papel y sin app.
            {restaurant.latitude !== null && restaurant.notifyProximity && (
              <> Además, te avisamos de promociones cuando estás a menos de{" "}
                <span className="font-semibold text-white">
                  {formatDistance(restaurant.geofenceRadius)}
                </span>{" "}
                del local.</>
            )}
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {[
              { label: "Meta", value: `${restaurant.stampsGoal} sellos` },
              { label: "Premio", value: restaurant.rewardName },
              {
                label: "Zona de alertas",
                value:
                  restaurant.latitude !== null && restaurant.notifyProximity
                    ? `a ${formatDistance(restaurant.geofenceRadius)} del local`
                    : "no disponible",
              },
              { label: "Miembros", value: formatNumber(stats?.total ?? 0) },
            ].map((item) => (
              <div key={item.label} className="glass rounded-2xl p-4">
                <p className="text-[10px] uppercase tracking-widest text-white/40">{item.label}</p>
                <p className="mt-1 text-sm font-semibold">{item.value}</p>
              </div>
            ))}
          </div>

          <ol className="mt-8 space-y-3 text-sm text-white/65">
            {[
              "Deja tu nombre y recibe tu pase al instante.",
              "Tócalo para guardarlo en Apple Wallet o Google Wallet.",
              "Cada visita suma un sello; el premio aparece solo.",
            ].map((step, index) => (
              <li key={step} className="flex items-start gap-3">
                <span
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-ink-950"
                  style={{ background: restaurant.brandColor }}
                >
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal delay={120}>
          <div className="glass rounded-[28px] p-7">
            <h2 className="font-display text-xl font-bold">Crea tu pase digital</h2>
            <p className="mt-1 text-sm text-white/55">Toma 10 segundos y sumas tu primer sello.</p>
            <div className="mt-6">
              <JoinForm restaurants={[{ slug: restaurant.slug, name: restaurant.name }]} />
            </div>
          </div>

          <div className="mx-auto mt-6 max-w-xs">
            <PassVisual
              brandColor={restaurant.brandColor}
              restaurantName={restaurant.name.split(" ")[0]}
              rewardName={restaurant.rewardName}
              memberName="Tu nombre aquí"
              code="WL-XXXXXXX"
              stamps={1}
              goal={restaurant.stampsGoal}
            />
          </div>
        </Reveal>
      </div>
    </main>
  );
}
