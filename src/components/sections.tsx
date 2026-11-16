import Link from "next/link";
import Reveal from "@/components/reveal";
import PassVisual from "@/components/pass-visual";
import { formatMoney, PLAN_LIST } from "@/lib/plans";

const SECTION_VIDEO =
  "https://videos.pexels.com/video-files/852299/852299-hd_1920_1080_30fps.mp4";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  align?: "center" | "left";
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-2xl"}>
      <span className="chip !text-brand-300">{eyebrow}</span>
      <h2 className="mt-5 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base leading-relaxed text-white/65">{description}</p>
      )}
    </div>
  );
}

export function LogoMarquee() {
  const names = [
    "Casa Fuego",
    "Ramen Ichiban",
    "Verde Cruz",
    "Bruma Pizza",
    "La Molienda",
    "Sabor & Arte",
    "Piqueo Bar",
    "Terraza 47",
  ];
  return (
    <section className="border-y border-white/10 bg-ink-900/60 py-6">
      <div className="mx-auto flex max-w-7xl items-center gap-6 overflow-hidden px-5 lg:px-8">
        <span className="hidden shrink-0 text-[11px] font-semibold uppercase tracking-[0.24em] text-white/35 sm:block">
          Ya fidelizan con LealPass
        </span>
        <div className="relative flex-1 overflow-hidden">
          <div className="flex w-max animate-marquee gap-10">
            {[...names, ...names].map((name, index) => (
              <span
                key={`${name}-${index}`}
                className="font-display text-lg font-semibold text-white/30"
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    n: "01",
    title: "Configura tu programa en 5 minutos",
    body: "Elige cuántos sellos necesita el cliente, cuál es la recompensa, los colores de tu marca y listo. Sin desarrolladores ni integraciones complicadas.",
  },
  {
    n: "02",
    title: "Tu cliente guarda el pase en su Wallet",
    body: "Escanea el QR de la mesa o del mostrador, el cliente deja su nombre y el pase se instala en Apple Wallet o Google Wallet en un toque.",
  },
  {
    n: "03",
    title: "Sella, canjea y fideliza",
    body: "El cajero valida con el código corto o el QR. El pase se actualiza solo y puedes avisar a tus clientes con las novedades de la Wallet.",
  },
];

export function HowItWorks() {
  return (
    <section id="como-funciona" className="relative py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Cómo funciona"
            title={
              <>
                Un programa de lealtad <span className="text-gradient">funcionando hoy</span>
              </>
            }
            description="Tres pasos, cero fricción. Tus clientes ya cargan la Wallet en el bolsillo: solo tienes que llenarla con tu marca."
          />
        </Reveal>

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {STEPS.map((step, index) => (
            <Reveal key={step.n} delay={index * 110}>
              <article className="glass group h-full rounded-3xl p-7 transition duration-300 hover:-translate-y-1.5 hover:border-brand-400/40">
                <span className="font-display text-5xl font-extrabold text-white/10 transition group-hover:text-brand-500/40">
                  {step.n}
                </span>
                <h3 className="mt-3 font-display text-xl font-bold">{step.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/60">{step.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const WALLET_FEATURES = [
  {
    title: "Apple Wallet",
    body: "Pase firmado con certificados de Apple. Se actualiza en tiempo real y aparece en pantalla de bloqueo al llegar a tu restaurante.",
    points: ["Actualización push", "Notificaciones por geolocalización", "Diseño nativo de iOS"],
  },
  {
    title: "Google Wallet",
    body: "Tarjeta de lealtad de Google con enlaces de guardado universal para Android. Compatible con cualquier teléfono con Google Play Services.",
    points: ["Guardado en un toque", "Clases y objetos gestionados por API", "Sin app adicional"],
  },
  {
    title: "Respaldo web",
    body: "Si un cliente no quiere usar la Wallet, conserva su pase en una URL propia con QR y código corto. Nadie se queda por fuera.",
    points: ["URL pública del pase", "QR para validar en caja", "Código corto para el cajero"],
  },
];

export function WalletSection() {
  return (
    <section id="wallet" className="relative overflow-hidden py-24 lg:py-32">
      <video
        className="absolute inset-0 -z-20 h-full w-full object-cover opacity-30"
        autoPlay
        loop
        muted
        playsInline
        preload="none"
      >
        <source src={SECTION_VIDEO} type="video/mp4" />
      </video>
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink-950 via-ink-950/92 to-ink-950" />

      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <div className="relative mx-auto w-full max-w-[300px]">
              <div className="absolute -inset-8 -z-10 rounded-full bg-brand-600/20 blur-3xl" />
              <div className="rounded-[42px] border border-white/15 bg-ink-900/80 p-3 shadow-[0_50px_120px_-50px_rgba(0,0,0,1)] backdrop-blur">
                <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-white/20" />
                <PassVisual
                  restaurantName="Ramen Ichiban"
                  rewardName="Ramen clásico gratis"
                  memberName="Andrés Gómez"
                  code="WL-2M8Q4T"
                  stamps={4}
                  goal={6}
                />
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-white px-3 py-2.5 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-ink-900/60">
                      Añadir a
                    </p>
                    <p className="text-xs font-bold text-ink-900">Apple Wallet</p>
                  </div>
                  <div className="rounded-xl bg-[#1f1f1f] px-3 py-2.5 text-center ring-1 ring-white/20">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-white/50">
                      Añadir a
                    </p>
                    <p className="text-xs font-bold text-white">Google Wallet</p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <SectionHeading
              align="left"
              eyebrow="Pases en la wallet"
              title={
                <>
                  Tu marca viviendo en la <span className="text-gradient">pantalla de bloqueo</span>
                </>
              }
              description="El 92% de los teléfonos ya tiene Wallet instalada. LealPass genera pases nativos para iOS y Android, con sellos, nivel de membresía y recompensa visibles sin abrir ninguna app."
            />
            <div className="mt-10 space-y-4">
              {WALLET_FEATURES.map((item) => (
                <div
                  key={item.title}
                  className="glass rounded-2xl p-5 transition hover:border-brand-400/40"
                >
                  <h3 className="font-display text-lg font-bold">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/60">{item.body}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.points.map((point) => (
                      <span
                        key={point}
                        className="rounded-full bg-white/[0.06] px-3 py-1 text-[11px] text-white/70"
                      >
                        {point}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function ProximitySection() {
  const pins = [
    { cx: 100, cy: 100, label: "Tu local", main: true },
    { cx: 138, cy: 76, label: "Cliente a 120 m", main: false },
    { cx: 66, cy: 132, label: "Cliente a 240 m", main: false },
  ];
  return (
    <section id="cercania" className="relative overflow-hidden py-24 lg:py-32">
      <div className="absolute right-0 top-24 -z-10 h-72 w-72 rounded-full bg-mint-500/10 blur-[130px]" />
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
          <Reveal>
            <SectionHeading
              align="left"
              eyebrow="Notificaciones por cercanía"
              title={
                <>
                  Elige un radio alrededor de tu local y{" "}
                  <span className="text-gradient">avisa solo a quien pasa cerca</span>
                </>
              }
              description="Fija la geocerca en el mapa (desde 50 m hasta 5 km según tu plan). Cuando un cliente que ya te visitó y tiene tu pase camina dentro de ese radio, recibe la promoción en la pantalla de bloqueo de su Wallet. Sin app, sin SMS, sin pagar por envío."
            />

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                { label: "Radio mínimo", value: "50 m" },
                { label: "Radio Pro", value: "5 km" },
                { label: "Envío por aviso", value: "$0" },
              ].map((item) => (
                <div key={item.label} className="glass rounded-2xl p-4">
                  <p className="text-[10px] uppercase tracking-widest text-white/40">
                    {item.label}
                  </p>
                  <p className="font-display text-lg font-bold">{item.value}</p>
                </div>
              ))}
            </div>

            <ul className="mt-8 space-y-3 text-sm text-white/70">
              {[
                "Solo se avisa a miembros registrados en LealPass, nunca a desconocidos.",
                "Anti-spam: cada local notifica como máximo una vez por hora al mismo cliente.",
                "Configuras el título y el mensaje desde el panel, se publica al instante.",
                "Reporte de cuántas alertas se dispararon y a qué distancia.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-1 flex h-4 w-4 items-center justify-center rounded-full bg-mint-500/20 text-[9px] text-mint-400">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={120}>
            <div className="glass rounded-[32px] p-6 lg:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-white/40">
                    Geocerca configurada
                  </p>
                  <p className="font-display text-2xl font-bold">400 m</p>
                </div>
                <span className="chip !text-mint-400">Av. Providencia 1234</span>
              </div>

              <div className="mt-6 flex justify-center">
                <svg viewBox="0 0 200 200" className="h-64 w-64" role="img" aria-label="Radio de geocerca con clientes detectados">
                  <defs>
                    <radialGradient id="glowGeo" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#f97316" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <circle cx="100" cy="100" r="95" fill="url(#glowGeo)" />
                  {[95, 76, 57, 38, 19].map((r) => (
                    <circle
                      key={r}
                      cx="100"
                      cy="100"
                      r={r}
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeDasharray="3 4"
                    />
                  ))}
                  <circle cx="100" cy="100" r="76" fill="#f97316" fillOpacity="0.16" stroke="#f97316" strokeWidth="2" />
                  {pins.map((pin) => (
                    <g key={pin.label}>
                      {pin.main ? (
                        <>
                          <circle cx={pin.cx} cy={pin.cy} r="7" fill="#f97316" />
                          <circle cx={pin.cx} cy={pin.cy} r="13" fill="none" stroke="#f97316" strokeOpacity="0.5" />
                        </>
                      ) : (
                        <circle cx={pin.cx} cy={pin.cy} r="4.5" fill="#34d399" />
                      )}
                    </g>
                  ))}
                  <text x="100" y="52" textAnchor="middle" fill="rgba(255,255,255,0.8)" fontSize="11">
                    radio 400 m
                  </text>
                </svg>
              </div>

              <div className="mt-6 space-y-2.5">
                {[
                  { name: "Camila R.", detail: "Entró al radio a las 13:02 · pisco sour enviado", color: "#34d399" },
                  { name: "Matías S.", detail: "A 120 m · sellos 5/8 · recordatorio enviado", color: "#34d399" },
                  { name: "Daniela O.", detail: "A 610 m · fuera del radio, sin aviso", color: "rgba(255,255,255,0.35)" },
                ].map((row) => (
                  <div
                    key={row.name}
                    className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3"
                  >
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: row.color }} />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">{row.name}</p>
                      <p className="truncate text-[11px] text-white/50">{row.detail}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-2xl bg-white/[0.05] p-4">
                <p className="text-xs leading-relaxed text-white/65">
                  <span className="font-semibold text-white">Tecnología nativa:</span> usamos las
                  ubicaciones relevantes de Apple Wallet (<span className="font-mono">locations</span>{" "}
                  + <span className="font-mono">maxDistance</span>) y los lugares de Google Wallet
                  para que el aviso aparezca aunque el teléfono esté bloqueado.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

const FEATURES = [
  {
    icon: "🎯",
    title: "Segmentación por visita",
    body: "Detecta quién dejó de venir y actívalo con una campaña antes de que se enfríe.",
  },
  {
    icon: "⚡",
    title: "Validación en 3 segundos",
    body: "Código corto o escaneo de QR. Funciona igual en el POS, en una tablet o en el celular del mesero.",
  },
  {
    icon: "🏆",
    title: "Recompensas que fidelizan",
    body: "Define el premio que quieras dar: un postre, un café o un plato. Sirve igual para el cliente de la esquina que para el que viene cada semana.",
  },
  {
    icon: "📈",
    title: "Métricas que importan",
    body: "Frecuencia, ticket promedio, reactivación y canjes por sede, exportables a CSV.",
  },
  {
    icon: "🔔",
    title: "Notificaciones del pase",
    body: "Avisos en la Wallet para cumpleaños, 2x1 o el estreno del menú, sin costo por SMS.",
  },
  {
    icon: "🛡️",
    title: "Antifraude",
    body: "Un sello por visita validado por el staff, con historial completo y auditoría de canjes.",
  },
];

export function Features() {
  return (
    <section className="relative py-24 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Todo incluido"
            title={
              <>
                Mucho más que una <span className="text-gradient">tarjeta de sellos</span>
              </>
            }
            description="Diseñado con dueños de restaurantes: lo que necesitás para que el cliente regrese, sin tecnología que frene al servicio."
          />
        </Reveal>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <Reveal key={feature.title} delay={index * 70}>
              <div className="glass h-full rounded-2xl p-6 transition hover:-translate-y-1 hover:border-brand-400/40">
                <span className="text-2xl" aria-hidden>
                  {feature.icon}
                </span>
                <h3 className="mt-4 font-display text-lg font-bold">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{feature.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function DashboardPreview() {
  const bars = [38, 52, 44, 68, 61, 79, 72, 88, 81, 95];
  return (
    <section className="relative py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="glass overflow-hidden rounded-[32px] p-6 lg:p-10">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <Reveal>
              <SectionHeading
                align="left"
                eyebrow="Panel de control"
                title={
                  <>
                    Mira el negocio, no las <span className="text-gradient">hojas de cálculo</span>
                  </>
                }
                description="Miembros, sellos, canjes y reactivación por sede en una sola pantalla. El equipo de sala ve solo lo que necesita; la gerencia ve todo."
              />
              <ul className="mt-8 space-y-3 text-sm text-white/70">
                {[
                  "Ranking de clientes frecuentes por sede",
                  "Alertas de clientes inactivos a 30 días",
                  "Roles para administrador, gerente y cajero",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500/20 text-[9px] text-brand-300">
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal delay={120}>
              <div className="rounded-3xl border border-white/10 bg-ink-900/80 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-white/40">
                      Visitas repetidas
                    </p>
                    <p className="font-display text-3xl font-bold">+38,4%</p>
                  </div>
                  <span className="rounded-full bg-mint-500/15 px-3 py-1 text-xs font-semibold text-mint-400">
                    últimos 10 meses
                  </span>
                </div>
                <div className="mt-6 flex h-40 items-end gap-2">
                  {bars.map((height, index) => (
                    <div key={index} className="flex-1">
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-brand-700/40 to-brand-400"
                        style={{ height: `${height}%` }}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-6 grid grid-cols-3 gap-3">
                  {[
                    { label: "Miembros", value: "12.480" },
                    { label: "Canjes", value: "1.932" },
                    { label: "Reactivados", value: "746" },
                  ].map((item) => (
                    <div key={item.label} className="rounded-2xl bg-white/[0.04] p-3">
                      <p className="text-[10px] uppercase tracking-widest text-white/40">
                        {item.label}
                      </p>
                      <p className="font-display text-lg font-bold">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section id="planes" className="relative py-24 lg:py-32">
      <div className="absolute left-1/2 top-20 -z-10 h-72 w-[38rem] -translate-x-1/2 rounded-full bg-brand-600/15 blur-[130px]" />
      <div className="mx-auto max-w-6xl px-5 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Planes"
            title={
              <>
                Un plan, <span className="text-gradient">todo incluido</span>
              </>
            }
            description="Un solo precio de $30.000 CLP al mes con todas las funciones activadas. Sin costo de instalación, sin cobros por miembro y sin permanencia."
          />
        </Reveal>

        <div className="mt-14 grid gap-6">
          {PLAN_LIST.map((plan) => (
            <Reveal key={plan.id}>
              <div className="relative flex h-full flex-col rounded-[28px] border-2 border-brand-500/60 bg-gradient-to-b from-brand-600/15 to-ink-900/70 p-8 shadow-[0_40px_100px_-45px_rgba(249,115,22,0.75)] transition duration-300 hover:-translate-y-1.5">
                {plan.badge && (
                  <span className="absolute -top-3 left-8 rounded-full bg-gradient-to-r from-brand-400 to-brand-600 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-950">
                    {plan.badge}
                  </span>
                )}
                <div className="flex flex-wrap items-start justify-between gap-6">
                  <div className="min-w-0">
                    <h3 className="font-display text-2xl font-bold">{plan.name}</h3>
                    <p className="mt-2 max-w-md text-sm text-white/60">{plan.tagline}</p>
                    <div className="mt-7 flex items-end gap-2">
                      <span className="font-display text-5xl font-extrabold tracking-tight">
                        {formatMoney(plan.price)}
                      </span>
                      <span className="pb-2 text-sm text-white/50">CLP / mes</span>
                    </div>
                    <p className="mt-2 text-xs text-white/45">
                      + IVA cuando aplique · sin costo de instalación · cancela cuando quieras
                    </p>
                    <div className="mt-6 flex flex-wrap gap-2">
                      {Object.values(plan.limits).map((limit) => (
                        <span key={limit} className="chip !text-brand-200">
                          {limit}
                        </span>
                      ))}
                    </div>
                    <Link href="/activar" className="btn-primary mt-8 w-full sm:w-auto sm:!px-10">
                      Activar mi restaurante
                    </Link>
                  </div>

                  <ul className="w-full space-y-2.5 text-sm sm:w-auto sm:min-w-[19rem]">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-3 text-white/75">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-500 text-[10px] font-bold text-ink-950">
                          ✓
                        </span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <p className="mt-10 text-center text-sm text-white/50">
            ¿Cadena o franquicia con más de 5 locales?{" "}
            <a href="#contacto" className="font-semibold text-brand-300 underline-offset-4 hover:underline">
              Pide una propuesta a la medida
            </a>
            .
          </p>
        </Reveal>
      </div>
    </section>
  );
}

const TESTIMONIALS = [
  {
    quote:
      "Pasamos de 900 tarjetas de cartón al pase en Wallet. En 4 meses los clientes frecuentes subieron 31% y dejamos de imprimir nada.",
    name: "Mariana Duarte",
    role: "Gerente · Casa Fuego, Bogotá",
  },
  {
    quote:
      "El cajero escribe el código corto y ya está. Ni un segundo de espera en fila, y los clientes aman ver el sello aparecer en el celular.",
    name: "Kenji Sato",
    role: "Dueño · Ramen Ichiban, Medellín",
  },
  {
    quote:
      "Con las campañas por cumpleaños recuperamos a 240 clientes que no volvían en 60 días. Todo va incluido en el precio.",
    name: "Laura Pardo",
    role: "Marketing · Verde Cruz, Cali",
  },
];

export function Testimonials() {
  return (
    <section className="relative py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="grid gap-5 lg:grid-cols-3">
          {TESTIMONIALS.map((item, index) => (
            <Reveal key={item.name} delay={index * 100}>
              <figure className="glass flex h-full flex-col justify-between rounded-3xl p-7">
                <div className="text-brand-400">★★★★★</div>
                <blockquote className="mt-4 text-sm leading-relaxed text-white/80">
                  “{item.quote}”
                </blockquote>
                <figcaption className="mt-6 border-t border-white/10 pt-4">
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-xs text-white/50">{item.role}</p>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const FAQS = [
  {
    q: "¿Cómo funcionan las notificaciones por cercanía?",
    a: "En el panel defines el radio alrededor de cada local (desde 50 m y hasta 5 km). Cuando un cliente registrado con tu pase entra a ese radio, Apple Wallet o Google Wallet muestran la promoción en la pantalla de bloqueo y LealPass registra el aviso con la distancia. Funciona sin abrir ninguna app.",
  },
  {
    q: "¿A quién se le envía la notificación?",
    a: "Solo a miembros que se registraron en tu programa y tienen tu pase instalado, sea en Apple Wallet o Google Wallet. Nunca contactamos a personas que no son clientes tuyos y el cliente puede desactivar las alertas cuando quiera desde su pase.",
  },
  {
    q: "¿Puedo tener promociones distintas para cada local?",
    a: "Sí. Cada local tiene su propia ubicación, su propio radio y sus promociones. Puedes crear campañas ilimitadas por cercanía, fecha o nivel de membresía, todo incluido en el plan."
  },
  {
    q: "¿Mis clientes necesitan descargar una app?",
    a: "No. El pase se guarda directo en Apple Wallet (iPhone) o Google Wallet (Android) desde un QR o un enlace. Quien no quiera usar la Wallet conserva su pase en una URL web con su QR personal.",
  },
  {
    q: "¿Cómo se llenan los sellos en el restaurante?",
    a: "Cada pase tiene un código corto (por ejemplo WL-7KD9P2) y un QR. El cajero lo ingresa en la pantalla de validación de LealPass, suma el sello y el pase del cliente se actualiza al instante en su Wallet.",
  },
  {
    q: "¿Qué incluye cada plan exactamente?",
    a: "El plan LealPass ($30.000 al mes) incluye todo: pases para Apple y Google Wallet, hasta 5 locales, miembros ilimitados, geocercas de hasta 5 km, notificaciones por cercanía, campañas ilimitadas, validación en caja, landing de alta y reportes de visitas y canjes. No hay funciones bloqueadas ni extras por pagar.",
  },
  {
    q: "¿Hay permanencia mínima?",
    a: "No. El plan es mes a mes, se paga por anticipado y puedes cancelar cuando quieras desde el panel. Todas las funciones están incluidas desde el primer día."
  },
  {
    q: "¿Puedo usar mi propia marca?",
    a: "Sí. Cargues tu logo, colores, nombre de la recompensa y el texto del pase. El pase se ve como una tarjeta de tu restaurante, no de LealPass.",
  },
  {
    q: "¿Cómo activan los certificados de Wallet?",
    a: "Para Apple Wallet cargamos tu certificado de pase (o el nuestro como agencia) y para Google Wallet conectamos tu ID de emisor. El panel te muestra el estado de cada certificado y avisa cuando están por vencer.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="relative py-24 lg:py-28">
      <div className="mx-auto max-w-4xl px-5 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Preguntas frecuentes"
            title="Lo que preguntan los dueños de restaurantes"
          />
        </Reveal>
        <div className="mt-12 space-y-3">
          {FAQS.map((item, index) => (
            <Reveal key={item.q} delay={index * 60}>
              <details className="group glass rounded-2xl px-6 py-5 open:border-brand-400/40">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-base font-semibold">
                  {item.q}
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/60 transition group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-4 text-sm leading-relaxed text-white/65">{item.a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-ink-900/60 py-12">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-300 via-brand-500 to-brand-700 font-black text-ink-950">
              L
            </span>
            <span className="font-display text-lg font-bold">
              Leal<span className="text-gradient">Pass</span>
            </span>
          </div>
          <p className="mt-4 max-w-xs text-sm text-white/50">
            Fidelización digital para restaurantes con pases en Apple Wallet y Google Wallet.
            Hecho en Chile para el comercio local.
          </p>
          <p className="mt-4 text-xs text-white/40">
            Un producto de{" "}
            <span className="font-semibold text-white/70">Dev Media Chile</span> 🇨🇱
          </p>
          <p className="mt-1 text-xs text-white/35">Dev Media Chile · Coquimbo, Chile</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/40">Producto</p>
          <ul className="mt-4 space-y-2 text-sm text-white/60">
            <li><a href="#como-funciona" className="hover:text-white">Cómo funciona</a></li>
            <li><a href="#wallet" className="hover:text-white">Pases en Wallet</a></li>
            <li><a href="#cercania" className="hover:text-white">Notificaciones por cercanía</a></li>
            <li><a href="#planes" className="hover:text-white">Planes y precios</a></li>
            <li><Link href="/validar" className="hover:text-white">Validar sello</Link></li>
            <li><Link href="/login" className="hover:text-white">Ingresar a mi panel</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/40">Demo</p>
          <ul className="mt-4 space-y-2 text-sm text-white/60">
            <li><Link href="/j/casa-fuego" className="hover:text-white">Alta de cliente demo</Link></li>
            <li><Link href="/admin" className="hover:text-white">Panel de administración</Link></li>
            <li><Link href="/activar" className="hover:text-white">Activar restaurante</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/40">Contacto Chile</p>
          <ul className="mt-4 space-y-2 text-sm text-white/60">
            <li>hola@lealpass.cl</li>
            <li>
              <a
                href="https://wa.me/56966952909"
                className="hover:text-white"
                target="_blank"
                rel="noopener noreferrer"
              >
                +56 9 6695 2909 (WhatsApp)
              </a>
            </li>
            <li>Coquimbo · La Serena · Región de Coquimbo</li>
            <li>Lun a Vie 9:00 a 19:00 (hora de Chile)</li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-7xl flex-col gap-2 border-t border-white/10 px-5 pt-6 text-xs text-white/35 sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <p>
          © {new Date().getFullYear()} LealPass · Dev Media Chile. Todos los derechos reservados.
        </p>
        <p>Desarrollado por Dev Media Chile · Coquimbo, Chile</p>
      </div>
    </footer>
  );
}
