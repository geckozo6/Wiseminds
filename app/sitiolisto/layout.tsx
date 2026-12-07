import type { Metadata } from "next";
import Link from "next/link";
import { tsl } from "@/lib/tsl";
import "./sitiolisto.css";

// Concepto en validación: no se indexa ni se enlaza desde wiseminds.mx.
export const metadata: Metadata = {
  title: { default: `${tsl.name}: tu página web lista para recibir clientes`, template: `%s | ${tsl.name}` },
  description: "Página web con agenda, cobro en línea y alta en Google Business. Llena un cuestionario y la configuramos por ti.",
  robots: { index: false, follow: false },
};

export default function SitioListoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="sl">
      <header className="sl-nav">
        <div className="sl-wrap sl-nav-bar">
          <Link href={`${tsl.base}/`} className="sl-brand">
            <span className="sl-logo" aria-hidden="true">✓</span>
            {tsl.name}
          </Link>
          <nav className="sl-links" aria-label="Principal">
            <a href={`${tsl.base}/#como-funciona`}>Cómo funciona</a>
            <a href={`${tsl.base}/#sectores`}>Sectores</a>
            <a href={`${tsl.base}/#precio`}>Precio</a>
          </nav>
          <Link href={`${tsl.base}/salud/`} className="sl-btn sl-btn-primary">Empezar</Link>
        </div>
      </header>
      <main id="contenido">{children}</main>
      <footer className="sl-footer">
        <div className="sl-wrap sl-footer-grid">
          <div>
            <p className="sl-brand"><span className="sl-logo" aria-hidden="true">✓</span>{tsl.name}</p>
            <p className="sl-muted">Tu página web, agenda y cobro, listos para recibir clientes.</p>
          </div>
          <div>
            <p className="sl-label">Contacto</p>
            <p className="sl-muted">{tsl.contactEmail}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
