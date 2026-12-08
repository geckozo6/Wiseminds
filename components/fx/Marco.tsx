import Link from "next/link";
import { fx } from "@/lib/fotografos";
import { sl } from "@/lib/sitiolisto";

// Encabezado y pie del proyecto de fotógrafos. "sobre" = flota sobre la foto del hero.
export function Encabezado({ sobre = false }: { sobre?: boolean }) {
  return (
    <header className={`fx-nav ${sobre ? "is-over" : ""}`}>
      <div className="fx-wrap fx-nav-bar">
        <Link href="/fotografos/" className="fx-brand">{fx.name}</Link>
        <nav className="fx-links" aria-label="Principal">
          <Link href="/fotografos/#locaciones">Locaciones</Link>
          <Link href="/fotografos/#comunidad">Comunidad</Link>
          <Link href="/fotografos/#para-fotografos">Para fotógrafos</Link>
          <Link href="/fotografos/#para-duenos">Para dueños</Link>
        </nav>
        <Link href="/fotografos/#para-fotografos" className="fx-btn fx-btn-light">Únete</Link>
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
          <p className="fx-muted">Fotógrafos, locaciones y la mejor luz. Un proyecto de {sl.name}.</p>
        </div>
        <div>
          <p className="fx-eyebrow">Contacto</p>
          <p><a className="fx-muted" href={`mailto:${sl.contactEmail}`}>{sl.contactEmail}</a></p>
          <p><Link className="fx-muted" href="/aviso-de-privacidad/">Aviso de privacidad</Link></p>
        </div>
      </div>
    </footer>
  );
}

// Etiqueta visible para contenido de muestra.
export const Ejemplo = ({ children = "Ejemplo" }: { children?: React.ReactNode }) => <span className="fx-ejemplo">{children}</span>;
