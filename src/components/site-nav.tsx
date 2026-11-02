"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "#como-funciona", label: "Cómo funciona" },
  { href: "#wallet", label: "Wallet" },
  { href: "#cercania", label: "Cercanía" },
  { href: "#planes", label: "Planes" },
  { href: "#demo", label: "Ver demo" },
  { href: "#faq", label: "Preguntas" },
];

export default function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-white/10 bg-ink-950/80 backdrop-blur-xl"
          : "bg-transparent"
      }`}
    >
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-300 via-brand-500 to-brand-700 text-lg font-black text-ink-950 shadow-lg shadow-brand-700/40">
            L
          </span>
          <span className="font-display text-lg font-bold tracking-tight">
            Leal<span className="text-gradient">Pass</span>
          </span>
        </Link>

        <div className="hidden items-center gap-7 lg:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-white/70 transition hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/validar"
            className="text-sm font-medium text-white/70 transition hover:text-white"
          >
            Validar sello
          </Link>
          <Link href="/login" className="text-sm font-medium text-white/70 transition hover:text-white">
            Ingresar
          </Link>
          <Link href="/admin" className="text-sm font-medium text-white/40 transition hover:text-white">
            Admin
          </Link>
          <Link href="/activar" className="btn-primary !px-5 !py-2.5 !text-sm">
            Activar mi restaurante
          </Link>
        </div>

        <button
          type="button"
          aria-label="Abrir menú"
          onClick={() => setOpen((value) => !value)}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 lg:hidden"
        >
          <span className="sr-only">Menú</span>
          <div className="space-y-1.5">
            <span
              className={`block h-0.5 w-5 bg-white transition ${open ? "translate-y-2 rotate-45" : ""}`}
            />
            <span className={`block h-0.5 w-5 bg-white transition ${open ? "opacity-0" : ""}`} />
            <span
              className={`block h-0.5 w-5 bg-white transition ${open ? "-translate-y-2 -rotate-45" : ""}`}
            />
          </div>
        </button>
      </nav>

      {open && (
        <div className="border-t border-white/10 bg-ink-950/95 px-5 py-4 backdrop-blur-xl lg:hidden">
          <div className="flex flex-col gap-1">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-sm font-medium text-white/80 hover:bg-white/5"
              >
                {link.label}
              </a>
            ))}
            <Link
              href="/validar"
              className="rounded-xl px-3 py-3 text-sm font-medium text-white/80 hover:bg-white/5"
            >
              Validar sello
            </Link>
            <Link
              href="/login"
              className="rounded-xl px-3 py-3 text-sm font-medium text-white/80 hover:bg-white/5"
            >
              Ingresar a mi panel
            </Link>
            <Link
              href="/admin"
              className="rounded-xl px-3 py-3 text-sm font-medium text-white/50 hover:bg-white/5"
            >
              Panel de administración
            </Link>
            <Link href="/activar" className="btn-primary mt-2">
              Activar mi restaurante
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
