import Link from "next/link";
import { redirect } from "next/navigation";
import AdminLoginForm from "@/components/admin-login-form";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Panel de administración · LealPass",
};

export default async function AdminLoginPage() {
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
          <span className="chip !text-brand-300">Acceso restringido</span>
          <h1 className="mt-4 font-display text-2xl font-extrabold">Panel de administración</h1>
          <p className="mt-2 text-sm text-white/60">
            Aquí ves todos los restaurantes registrados, la totalidad de sus clientes, geocercas,
            pases en Wallet y leads comerciales.
          </p>
          <div className="mt-7">
            <AdminLoginForm />
          </div>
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
