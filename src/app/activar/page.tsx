import Link from "next/link";
import SiteNav from "@/components/site-nav";
import Reveal from "@/components/reveal";
import { ActivateForm } from "@/components/forms";
import { SiteFooter } from "@/components/sections";
import { getPlan, formatMoney, IVA_RATE } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function ActivatePage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan } = await searchParams;
  const selected = getPlan(plan);

  return (
    <main className="relative min-h-screen">
      <SiteNav />
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_100%_at_50%_0%,rgba(249,115,22,0.22),transparent)]" />

      <section className="mx-auto max-w-6xl px-5 pb-24 pt-32 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
          <Reveal>
            <span className="chip !text-brand-300">Activación self-service</span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight">
              Crea tu programa de fidelización en <span className="text-gradient">5 minutos</span>
            </h1>
            <p className="mt-4 text-base leading-relaxed text-white/65">
              Completa los datos y tu restaurante queda con su propia landing de alta, pases en
              Apple Wallet y Google Wallet, y pantalla de validación para el personal.
            </p>

            <div className="mt-8 rounded-2xl border border-brand-500/60 bg-brand-500/10 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-display font-bold">
                    Plan {selected.name} · {selected.badge}
                  </p>
                  <p className="mt-1 text-xs text-white/55">
                    {selected.limits.locations} · {selected.limits.members}
                  </p>
                  <p className="mt-1 text-xs text-white/55">{selected.limits.radius}</p>
                </div>
                <div className="text-right">
                  <p className="font-display text-2xl font-extrabold">
                    {formatMoney(selected.price)}
                    <span className="text-xs font-medium text-white/45"> /mes + IVA</span>
                  </p>
                  <p className="mt-1 text-[11px] text-white/55">
                    Total {formatMoney(selected.totalPrice)} con IVA{" "}
                    {Math.round(IVA_RATE * 100)}% incluido
                  </p>
                </div>
              </div>
            </div>

            <ul className="mt-8 space-y-2.5 text-sm text-white/70">
              {[
                "7 días de prueba sin tarjeta de crédito",
                "Pases ilimitados para iOS y Android",
                "Configuras recompensa, sellos y colores",
                "Soporte en español para tu equipo",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-500/20 text-[10px] font-bold text-brand-300">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>

            <p className="mt-8 text-xs text-white/40">
              ¿Dudas? <Link href="/#contacto" className="text-brand-300 hover:underline">Escríbenos</Link>{" "}
              y lo configuramos contigo.
            </p>
          </Reveal>

          <Reveal delay={120}>
            <div className="glass rounded-[28px] p-7 lg:p-9">
              <h2 className="font-display text-xl font-bold">Datos de tu restaurante</h2>
              <p className="mt-1 text-sm text-white/55">
                Plan seleccionado: <span className="text-white">{selected.name}</span>
              </p>
              <div className="mt-6">
                <ActivateForm defaultPlan={selected.id} />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
