import type { Metadata } from "next";
import "../sitiolisto.css";

// Sitio Listo, en validación: sin índice en Google y sin enlaces desde wiseminds.mx.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function SitioListoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
