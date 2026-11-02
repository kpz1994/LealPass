import Link from "next/link";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-5 text-center">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_50%_at_50%_20%,rgba(249,115,22,0.18),transparent)]" />
      <span className="chip !text-brand-300">Error 404</span>
      <h1 className="mt-5 font-display text-4xl font-extrabold sm:text-5xl">
        Este pase <span className="text-gradient">no existe</span>
      </h1>
      <p className="mt-4 max-w-md text-white/60">
        El enlace que abriste no corresponde a un pase o programa activo. Si eres el cliente,
        pide un QR nuevo en el restaurante.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary">
          Ir al inicio
        </Link>
        <Link href="/validar" className="btn-ghost">
          Validar un sello
        </Link>
      </div>
    </main>
  );
}
