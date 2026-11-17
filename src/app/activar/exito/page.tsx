import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { restaurants } from "@/db/schema";
import SiteNav from "@/components/site-nav";
import Reveal from "@/components/reveal";
import { SiteFooter } from "@/components/sections";
import QRCode from "qrcode";
import { getPlan, formatMoney } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function ActivateSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  const { slug } = await searchParams;
  if (!slug) notFound();

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.slug, slug))
    .limit(1);

  if (!restaurant) notFound();
  const plan = getPlan(restaurant.plan);

  // URL pública de alta del local + QR para imprimir y pegar en el local.
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  const joinUrl = `${proto}://${host}/j/${restaurant.slug}`;
  const qrSvg = await QRCode.toString(joinUrl, {
    type: "svg",
    margin: 1,
    width: 240,
    errorCorrectionLevel: "M",
    color: { dark: "#0b0a0f", light: "#ffffff" },
  });

  const links = [
    {
      title: "Mi panel del restaurante",
      description: "Gestiona miembros, sellos, geocerca y promociones por cercanía.",
      href: "/panel",
      label: "/panel",
    },
    {
      title: "Landing de alta de clientes",
      description: "Comparte este enlace o pon el QR en las mesas.",
      href: `/j/${restaurant.slug}`,
      label: `/j/${restaurant.slug}`,
    },
    {
      title: "Pantalla de validación",
      description: "Ábrela en la tablet del cajero para sumar sellos y canjear premios.",
      href: "/validar",
      label: "/validar",
    },
  ];

  return (
    <main className="relative min-h-screen">
      <SiteNav />
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_100%_at_50%_0%,rgba(16,185,129,0.18),transparent)]" />

      <section className="mx-auto max-w-4xl px-5 pb-24 pt-32 lg:px-8">
        <Reveal>
          <div className="glass rounded-[28px] p-8 lg:p-12">
            <span className="chip !text-mint-400">
              Cuenta creada y guardada correctamente
            </span>
            <h1 className="mt-5 font-display text-3xl font-extrabold sm:text-4xl">
              ¡Bienvenido, {restaurant.name}!
            </h1>
            <p className="mt-3 text-base text-white/65">
              Tu cuenta quedó asociada al correo{" "}
              <span className="font-semibold text-white">{restaurant.email}</span>. Ya tienes la
              sesión iniciada: entra a tu panel cuando quieras desde{" "}
              <span className="font-mono text-brand-300">/login</span>.
            </p>
            <p className="mt-2 text-base text-white/65">
              Tu plan <span className="font-semibold text-white">{plan.name}</span> está activo en
              modo prueba (7 días gratis). Después la suscripción es de{" "}
              <span className="font-semibold text-white">
                {formatMoney(restaurant.pricePerMonth)} CLP/mes
              </span>
              .
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                { label: "Meta de sellos", value: `${restaurant.stampsGoal}` },
                { label: "Recompensa", value: restaurant.rewardName },
                { label: "Estado", value: "Prueba gratuita" },
                {
                  label: "Geocerca",
                  value:
                    restaurant.latitude !== null ? `radio de ${restaurant.geofenceRadius} m` : "sin ubicación",
                },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl bg-white/[0.04] p-4">
                  <p className="text-[10px] uppercase tracking-widest text-white/40">{item.label}</p>
                  <p className="mt-1 text-sm font-semibold">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 rounded-[28px] border border-brand-500/50 bg-brand-500/10 p-6">
              <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
                <div className="mx-auto rounded-2xl bg-white p-3 shadow-lg">
                  <div
                    className="h-40 w-40 [&>svg]:h-full [&>svg]:w-full"
                    dangerouslySetInnerHTML={{ __html: qrSvg }}
                  />
                </div>
                <div className="min-w-0">
                  <span className="chip !text-brand-200">QR para tu local</span>
                  <h2 className="mt-3 font-display text-lg font-bold">
                    Imprímelo y pégalo donde atiendes
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">
                    Tus clientes escanean este código, dejan su nombre y quedan
                    registrados en tu programa con su primer sello. Funciona sin
                    descargar ninguna app.
                  </p>
                  <p className="mt-3 break-all font-mono text-xs text-brand-200">
                    {joinUrl}
                  </p>
                  <p className="mt-2 text-[11px] text-white/40">
                    Consejo: imprímelo en una cartulina para el mostrador o en la
                    carta, y guárdalo también en tu panel.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="group flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-brand-400/50 hover:bg-brand-500/5"
                >
                  <div>
                    <p className="font-display font-bold">{link.title}</p>
                    <p className="mt-1 text-xs text-white/55">{link.description}</p>
                    <p className="mt-2 font-mono text-xs text-brand-300">{link.label}</p>
                  </div>
                  <span className="text-brand-300 transition group-hover:translate-x-1">→</span>
                </Link>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      <SiteFooter />
    </main>
  );
}
