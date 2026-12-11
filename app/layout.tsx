import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { fx, OG_FX } from "@/lib/fotografos";
import "./globals.css";
import "./sitiolisto.css";
import "./fotografos.css";

// Raíz de horadorada.mx. Wiseminds tiene la suya en layout.wm.tsx (el build elige con SITIO=hd|wm, ver next.config.ts).
const sans = Geist({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-sans" });
const mono = Geist_Mono({ subsets: ["latin"], weight: ["400"], variable: "--font-mono", preload: false });
const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-display" });

// La indexación se controla con fx.indexar. Sin description en openGraph: si la hubiera, toda página sin la suya
// la heredaría y WhatsApp mostraría la genérica.
export const metadata: Metadata = {
  metadataBase: new URL(fx.url),
  title: { default: `${fx.name}: comunidad de fotógrafos en México`, template: `%s | ${fx.name}` },
  description: fx.descripcion,
  icons: { icon: "/img/hora-dorada-icono.svg" },
  robots: { index: fx.indexar, follow: fx.indexar },
  openGraph: { siteName: fx.name, locale: "es_MX", type: "website", images: [{ url: OG_FX, width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", images: [OG_FX] },
};

export const viewport: Viewport = { themeColor: "#05070d", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${sans.variable} ${mono.variable} ${display.variable}`}>
      <body>
        <a className="skip" href="#contenido">Saltar al contenido</a>
        {children}
      </body>
    </html>
  );
}
