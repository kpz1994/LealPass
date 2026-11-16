import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { members, restaurants, walletEvents } from "@/db/schema";
import Hero from "@/components/hero";
import SiteNav from "@/components/site-nav";
import Reveal from "@/components/reveal";
import { JoinForm, LeadForm } from "@/components/forms";
import {
  DashboardPreview,
  Faq,
  Features,
  HowItWorks,
  LogoMarquee,
  Pricing,
  ProximitySection,
  SectionHeading,
  SiteFooter,
  Testimonials,
  WalletSection,
} from "@/components/sections";
import { formatNumber } from "@/lib/plans";

export const dynamic = "force-dynamic";

async function loadStats() {
  const [restaurantStats] = await db
    .select({
      total: sql<number>`cast(count(*) as int)`,
      active: sql<number>`cast(count(*) filter (where ${restaurants.status} = 'activo') as int)`,
    })
    .from(restaurants);

  const [memberStats] = await db
    .select({
      total: sql<number>`cast(count(*) as int)`,
      stamps: sql<number>`cast(coalesce(sum(${members.totalStamps}), 0) as int)`,
      rewards: sql<number>`cast(coalesce(sum(${members.rewardsClaimed}), 0) as int)`,
    })
    .from(members);

  const [walletStats] = await db
    .select({ total: sql<number>`cast(count(*) as int)` })
    .from(walletEvents);

  return {
    restaurants: restaurantStats?.total ?? 0,
    activeRestaurants: restaurantStats?.active ?? 0,
    members: memberStats?.total ?? 0,
    stamps: memberStats?.stamps ?? 0,
    rewards: memberStats?.rewards ?? 0,
    walletInstalls: walletStats?.total ?? 0,
  };
}

export default async function HomePage() {
  await ensureSeeded();

  const [stats, programList] = await Promise.all([
    loadStats(),
    db
      .select({ slug: restaurants.slug, name: restaurants.name })
      .from(restaurants)
      .where(sql`${restaurants.status} <> 'pausado'`)
      .limit(12),
  ]);

  const [firstProgram] = await db
    .select({ slug: restaurants.slug })
    .from(restaurants)
    .where(eq(restaurants.status, "activo"))
    .limit(1);

  return (
    <main className="relative">
      <SiteNav />
      <Hero
        stats={{
          restaurants: stats.restaurants,
          members: stats.members,
          stamps: stats.rewards,
          walletInstalls: stats.walletInstalls,
        }}
      />
      <LogoMarquee />
      <HowItWorks />
      <WalletSection />
      <ProximitySection />
      <Features />

      <section id="demo" className="relative py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-center">
            <Reveal>
              <SectionHeading
                align="left"
                eyebrow="Demo en vivo"
                title={
                  <>
                    Prueba el alta de un cliente <span className="text-gradient">ahora mismo</span>
                  </>
                }
                description="Así de simple se ve para tu cliente: elige el restaurante, deja su nombre y recibe un pase real con QR, código corto y su primer sello. Después puedes validarlo en la pantalla de caja."
              />
              <div className="mt-8 space-y-3 text-sm text-white/65">
                <p>
                  <span className="font-semibold text-white">1.</span> Creas el pase en 10 segundos.
                </p>
                <p>
                  <span className="font-semibold text-white">2.</span> Lo guardas en Apple o Google
                  Wallet.
                </p>
                <p>
                  <span className="font-semibold text-white">3.</span> Validas el sello en{" "}
                  <span className="text-brand-300">/validar</span> con el código corto.
                </p>
              </div>
              <div className="mt-8 grid grid-cols-3 gap-3">
                {[
                  { label: "Miembros", value: formatNumber(stats.members) },
                  { label: "Sellos", value: formatNumber(stats.stamps) },
                  { label: "Programas", value: formatNumber(stats.activeRestaurants) },
                ].map((item) => (
                  <div key={item.label} className="glass rounded-2xl p-4">
                    <p className="text-[10px] uppercase tracking-widest text-white/40">
                      {item.label}
                    </p>
                    <p className="font-display text-xl font-bold">{item.value}</p>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={120}>
              <div className="glass rounded-[28px] p-7 lg:p-9">
                <h3 className="font-display text-xl font-bold">Únete al programa demo</h3>
                <p className="mt-1 text-sm text-white/55">
                  Genera un pase real y ábrelo en tu celular.
                </p>
                <div className="mt-6">
                  <JoinForm restaurants={programList} defaultSlug={firstProgram?.slug} />
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <DashboardPreview />
      <Pricing />
      <Testimonials />
      <Faq />

      <section id="contacto" className="relative py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="glass overflow-hidden rounded-[32px] p-7 lg:p-12">
            <div className="grid gap-12 lg:grid-cols-[1fr_1.05fr]">
              <Reveal>
                <SectionHeading
                  align="left"
                  eyebrow="Hablemos en Chile"
                  title={
                    <>
                      Deja el papel y <span className="text-gradient">fideliza de verdad</span>
                    </>
                  }
                  description="Cuéntanos cómo funciona tu restaurante y te enviamos una propuesta con la geocerca sugerida para tu local y la fecha de arranque. Atendemos todo Chile."
                />
                <div className="mt-8 space-y-4 text-sm text-white/65">
                  <p>📧 hola@lealpass.cl</p>
                  <p>
                    📱{" "}
                    <a
                      href="https://wa.me/56966952909"
                      className="underline-offset-4 hover:underline"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      +56 9 6695 2909
                    </a>{" "}
                    · WhatsApp
                  </p>

                  <p>🕒 Lunes a viernes, 9:00 a 19:00 (hora de Chile)</p>
                  <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-white/55">
                    <span className="font-semibold text-white/80">Dev Media Chile</span> ·
                    Coquimbo, Chile.
                  </p>
                </div>
              </Reveal>
              <Reveal delay={120}>
                <LeadForm />
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
