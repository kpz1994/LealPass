import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { members, restaurants, visits } from "@/db/schema";
import SiteNav from "@/components/site-nav";
import Reveal from "@/components/reveal";
import { ValidateForm } from "@/components/forms";
import { formatDateTime } from "@/lib/plans";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Validar sello · LealPass",
  description: "Pantalla para que el personal sume sellos y canjee premios.",
};

export default async function ValidatePage() {
  const recent = await db
    .select({
      id: visits.id,
      kind: visits.kind,
      stamps: visits.stamps,
      createdAt: visits.createdAt,
      note: visits.note,
      memberName: members.name,
      code: members.code,
      restaurantName: restaurants.name,
    })
    .from(visits)
    .innerJoin(members, eq(visits.memberId, members.id))
    .innerJoin(restaurants, eq(visits.restaurantId, restaurants.id))
    .orderBy(desc(visits.createdAt))
    .limit(8);

  return (
    <main className="relative min-h-screen">
      <SiteNav />
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[380px] bg-[radial-gradient(55%_100%_at_50%_0%,rgba(249,115,22,0.2),transparent)]" />

      <section className="mx-auto max-w-6xl px-5 pb-24 pt-32 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-start">
          <Reveal>
            <span className="chip !text-brand-300">Pantalla del personal</span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight">
              Validación en <span className="text-gradient">3 segundos</span>
            </h1>
            <p className="mt-4 text-base leading-relaxed text-white/65">
              Escribe el código corto impreso en el pase del cliente (o escanea su QR) y suma el
              sello. Cuando completa la meta, el sistema te indica que entregues la recompensa.
            </p>

            <div className="glass mt-8 rounded-[28px] p-7">
              <ValidateForm />
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                {
                  title: "Un sello por visita",
                  body: "El sistema guarda quién validó y cuándo, así evitas sellos dobles.",
                },
                {
                  title: "Canje controlado",
                  body: "Solo canjea si la meta está completa y reinicia el contador automáticamente.",
                },
              ].map((item) => (
                <div key={item.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                  <p className="font-display text-sm font-bold">{item.title}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/55">{item.body}</p>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="glass rounded-[28px] p-7">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">Actividad reciente</h2>
                <Link href="/" className="text-xs text-white/50 hover:text-white">
                  Ver sitio
                </Link>
              </div>
              <ul className="mt-5 divide-y divide-white/8">
                {recent.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-4 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white/90">
                        {item.memberName}
                      </p>
                      <p className="truncate text-xs text-white/45">
                        {item.restaurantName} · <span className="font-mono">{item.code}</span>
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
                {recent.length === 0 && (
                  <li className="py-6 text-sm text-white/45">
                    Todavía no hay validaciones registradas.
                  </li>
                )}
              </ul>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
