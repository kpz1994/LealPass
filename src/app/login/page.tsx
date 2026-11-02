import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/components/login-form";
import { isAdmin, restaurantSessionId } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ingresar a mi panel · LealPass",
  description: "Accede con el correo y la contraseña de tu restaurante.",
};

export default async function LoginPage() {
  if (await restaurantSessionId()) redirect("/panel");
  if (await isAdmin()) redirect("/admin/panel");

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-16">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_50%_0%,rgba(249,115,22,0.22),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 grid-noise opacity-40" />

      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-300 via-brand-500 to-brand-700 font-black text-ink-950">
            L
          </span>
          <span className="font-display text-lg font-bold">
            Leal<span className="text-gradient">Pass</span>
          </span>
        </Link>

        <div className="glass rounded-[28px] p-8">
          <span className="chip !text-brand-300">Panel del restaurante</span>
          <h1 className="mt-4 font-display text-2xl font-extrabold">Ingresa a tu cuenta</h1>
          <p className="mt-2 text-sm text-white/60">
            Administra tus miembros, sellos, geocercas y promociones por cercanía.
          </p>
          <div className="mt-7">
            <LoginForm />
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-center text-xs text-white/50">
          ¿Eres del equipo LealPass?{" "}
          <Link href="/admin" className="font-semibold text-white/75 hover:text-white">
            Usa el panel de administración
          </Link>
        </div>

        <p className="mt-6 text-center text-xs text-white/35">
          <Link href="/" className="hover:text-white">
            ← Volver al sitio
          </Link>
        </p>
      </div>
    </main>
  );
}
