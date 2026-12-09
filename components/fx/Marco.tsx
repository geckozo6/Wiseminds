"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fx } from "@/lib/fotografos";
import { sl } from "@/lib/sitiolisto";

// Encabezado y pie del proyecto de fotógrafos. "sobre" = flota sobre la foto del hero.
// Al bajar, el menú se queda arriba con fondo (también cuando flota sobre el hero).
export function Encabezado({ sobre = false }: { sobre?: boolean }) {
  const abajo = useScroll();
  return (
    <header className={`fx-nav ${sobre ? "is-over" : ""} ${abajo ? "is-abajo" : ""}`}>
      <div className="fx-wrap fx-nav-bar">
        <Link href="/fotografos/" className="fx-brand">{fx.name}</Link>
        <nav className="fx-links" aria-label="Principal">
          <Link href="/fotografos/comunidad/">Comunidad</Link>
          <Link href="/fotografos/spots/">Spots</Link>
          <Link href="/fotografos/guias/">Guías</Link>
          <Link href="/fotografos/#para-fotografos">Para fotógrafos</Link>
          <Link href="/fotografos/#renta-tu-espacio">Renta tu espacio</Link>
        </nav>
        <Link href="/fotografos/cuenta/" className="fx-entrar">Mi panel</Link>
        <Link href="/fotografos/#unete" className="fx-btn fx-btn-light">Únete</Link>
      </div>
    </header>
  );
}

export function Pie() {
  return (
    <footer className="fx-footer">
      <div className="fx-wrap fx-footer-grid">
        <div>
          <p className="fx-brand">{fx.name}</p>
          <p className="fx-muted">Fotógrafos, spots y la mejor luz. Un proyecto de {sl.name}.</p>
        </div>
        <div>
          <p className="fx-eyebrow">Contacto</p>
          <p><a className="fx-muted" href={`mailto:${sl.contactEmail}`}>{sl.contactEmail}</a></p>
          <p><Link className="fx-muted" href="/fotografos/hora-dorada/">Hora dorada hoy</Link></p>
          <p><Link className="fx-muted" href="/fotografos/guias/">Guías para fotógrafos</Link></p>
          <p><Link className="fx-muted" href="/fotografos/cuenta/">Panel de clientes</Link></p>
          <p><Link className="fx-muted" href="/aviso-de-privacidad/">Aviso de privacidad</Link></p>
        </div>
      </div>
    </footer>
  );
}

// Etiqueta visible para contenido de muestra.
export const Ejemplo = ({ children = "Ejemplo" }: { children?: React.ReactNode }) => <span className="fx-ejemplo">{children}</span>;

export function useScroll(umbral = 40) {
  const [abajo, setAbajo] = useState(false);
  useEffect(() => {
    const ver = () => setAbajo(scrollY > umbral);
    ver();
    addEventListener("scroll", ver, { passive: true });
    return () => removeEventListener("scroll", ver);
  }, [umbral]);
  return abajo;
}
