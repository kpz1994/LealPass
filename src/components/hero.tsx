import Link from "next/link";
import PassVisual from "@/components/pass-visual";

const HERO_VIDEO =
  "https://videos.pexels.com/video-files/3769032/3769032-hd_1920_1080_25fps.mp4";
const HERO_POSTER =
  "https://images.pexels.com/videos/3769032/pexels-photo-3769032.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1600";

export default function Hero() {
  return (
    <section className="relative isolate min-h-[100svh] overflow-hidden">
      <video
        className="absolute inset-0 -z-20 h-full w-full object-cover"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        poster={HERO_POSTER}
      >
        <source src={HERO_VIDEO} type="video/mp4" />
      </video>

      <div className="absolute inset-0 -z-10 bg-[radial-gradient(120%_90%_at_15%_10%,rgba(8,6,10,0.72)_0%,rgba(8,6,10,0.9)_45%,rgba(8,6,10,0.98)_100%)]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-ink-950/40 to-ink-950/70" />
      <div className="absolute -left-24 top-40 -z-10 h-72 w-72 rounded-full bg-brand-600/25 blur-[120px]" />
      <div className="absolute -right-16 bottom-10 -z-10 h-80 w-80 rounded-full bg-mint-500/15 blur-[130px]" />

      <div className="mx-auto grid max-w-7xl gap-14 px-5 pb-24 pt-32 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-8 lg:pt-40">
        <div>
          <span className="chip animate-float">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-mint-400" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-mint-400" />
            </span>
            Pases nativos · Apple Wallet + Google Wallet
          </span>

          <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-[3.9rem]">
            Convierte cada visita en un cliente que{" "}
            <span className="text-gradient">vuelve siempre</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/70">
            LealPass reemplaza las tarjetas de papel por un pase digital que vive en la
            Wallet del celular de tus clientes. Sellos, recompensas y notificaciones sin
            desarrollar una app y sin fricción en caja.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/activar" className="btn-primary">
              Activar mi restaurante
              <span aria-hidden>→</span>
            </Link>
            <a href="#demo" className="btn-ghost">
              Ver demo en vivo
            </a>
          </div>

          <p className="mt-10 text-sm text-white/45">
            <span className="font-semibold text-white/80">$30.000 CLP/mes + IVA</span>{" "}
            (total $35.700 con IVA incluido). Sin contratos, cancela cuando quieras.{" "}
            <span className="text-white/35">
              Producto chileno creado por Dev Media Chile · Coquimbo 🇨🇱
            </span>
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-sm lg:max-w-md">
          <div className="absolute -inset-6 -z-10 rounded-[40px] bg-gradient-to-br from-brand-500/25 via-transparent to-mint-500/20 blur-2xl" />
          <PassVisual
            restaurantName="Casa Fuego"
            rewardName="Postre de la casa gratis"
            memberName="Camila Restrepo"
            code="WL-7KD9P2"
            stamps={5}
            goal={8}
          />
          <div className="mt-4 flex items-center justify-center gap-3">
            <span className="chip">Apple Wallet</span>
            <span className="chip">Google Wallet</span>
          </div>
        </div>
      </div>

      <a
        href="#como-funciona"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/35 transition hover:text-white/70 lg:block"
      >
        Desliza
      </a>
    </section>
  );
}
