import type { Metadata } from "next";
import { Instrument_Serif } from "next/font/google";
import { fx } from "@/lib/fotografos";
import "./fotografos.css";

// Hora Dorada tiene su propia marca al compartir (no la de Wiseminds). La indexación se controla con fx.indexar.
export const metadata: Metadata = {
  description: fx.descripcion,
  icons: { icon: "/img/hora-dorada-icono.svg" },
  robots: { index: fx.indexar, follow: fx.indexar },
  openGraph: { siteName: fx.name, description: fx.descripcion, locale: "es_MX", type: "website" },
  twitter: { card: "summary_large_image", description: fx.descripcion },
};

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-display" });

export default function FotografosLayout({ children }: { children: React.ReactNode }) {
  return <div className={display.variable}>{children}</div>;
}
