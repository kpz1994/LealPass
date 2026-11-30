import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "LealPass · Fidelización para restaurantes con pase en Wallet | Dev Media Chile, Coquimbo",
  description:
    "Tarjetas de sellos digitales que viven en Apple Wallet y Google Wallet, con notificaciones por geocerca alrededor de tu local. Producto chileno de Dev Media Chile, Coquimbo. Un solo plan de $30.000 CLP al mes + IVA ($35.700 con IVA incluido) con todo incluido.",
  keywords: [
    "fidelización restaurantes Chile",
    "Apple Wallet",
    "Google Wallet",
    "tarjeta de sellos digital",
    "programa de lealtad",
    "notificaciones por geocerca",
    "Dev Media Chile Coquimbo",
  ],
  openGraph: {
    title: "LealPass · Fidelización para restaurantes con pase en Wallet",
    description:
      "El pase de lealtad que vive en el celular de tus clientes y avisa cuando están cerca de tu local. Sin app, sin papel. Hecho en Coquimbo, Chile por Dev Media Chile.",
    type: "website",
    locale: "es_CL",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-ink-950 text-[#f5f3f7] antialiased">{children}</body>
    </html>
  );
}
