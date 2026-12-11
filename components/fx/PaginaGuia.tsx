// Armazón común de las páginas de recursos: ruta, encabezado y ligas a los demás recursos.
import Link from "next/link";
import type { ReactNode } from "react";
import Migas from "./Migas";
import CompartirPagina from "./CompartirPagina";
import { Encabezado, Pie } from "./Marco";

export const recursos = [
  { href: "/fotografos/hora-dorada/", nombre: "Hora dorada hoy", tipo: "Herramienta", desc: "A qué hora es la hora dorada y la hora azul en tu ciudad, hoy y los próximos días." },
  { href: "/fotografos/fase-lunar/", nombre: "Fase lunar", tipo: "Herramienta", desc: "Cómo está la luna hoy, a qué hora sale y se pone, y las próximas lunas llenas y nuevas." },
  { href: "/fotografos/via-lactea/", nombre: "Vía Láctea", tipo: "Herramienta", desc: "Qué noches del mes se ve el núcleo de la Vía Láctea sin luna, y a qué hora." },
  { href: "/fotografos/lugares-para-fotos/", nombre: "Lugares para fotos", tipo: "Guía", desc: "Spots por ciudad y por tipo de sesión: XV años, preboda, boda, familia y retrato." },
  { href: "/fotografos/guias/permisos-para-fotografiar/", nombre: "Permisos para fotografiar", tipo: "Guía", desc: "Zonas arqueológicas, museos y la calle: cuándo necesitas permiso y a quién pedirlo." },
  { href: "/fotografos/guias/drones-en-mexico/", nombre: "Volar dron en México", tipo: "Guía", desc: "Qué dice la norma, registro, dónde sí y dónde no, y cómo viajar con tu dron." },
];

// El calendario ya no es una guía: tiene su propia entrada en el menú y dos pestañas.
export const calendario = [
  { href: "/fotografos/calendario-fotografico/", nombre: "Qué fotografiar" },
  { href: "/fotografos/convocatorias/", nombre: "Concursos" },
  { href: "/fotografos/ganadores/", nombre: "Ganadores" },
];

// compartir={false} en páginas que ya traen su propio botón (las rutas curadas).
export default function PaginaGuia({ ruta, eyebrow, titulo, lead, actual, compartir = true, fotos, children }: {
  ruta: { href?: string; nombre: string }[]; eyebrow: string; titulo: ReactNode; lead: ReactNode; actual?: string; compartir?: boolean; fotos?: string[]; children: ReactNode;
}) {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail">
        <div className="fx-wrap">
          <Migas ruta={ruta} />
          <div className="fx-detail-head">
            <div>
              <p className="fx-eyebrow">{eyebrow}</p>
              <h1 className="fx-h1">{titulo}</h1>
              {typeof lead === "string" ? <p className="fx-lead fx-lead-dark">{lead}</p> : lead}
            </div>
            {compartir && <div className="fx-detail-actions"><CompartirPagina frase={eyebrow.split(" · ")[0]} fotos={fotos} /></div>}
          </div>
          {calendario.some((c) => c.href === actual) && (
            <nav className="fx-cal-pestanas" aria-label="Escena">
              {calendario.map((c) => <Link key={c.href} href={c.href} aria-current={c.href === actual ? "page" : undefined} className={c.href === actual ? "is-on" : ""}>{c.nombre}</Link>)}
            </nav>
          )}
          {children}
          {actual !== "/fotografos/guias/" && <nav className="fx-hd-ciudades" aria-label="Más guías para fotógrafos">
            <h2 className="fx-h3">Más guías</h2>
            <ul>{recursos.filter((r) => r.href !== actual).map((r) => <li key={r.href}><Link href={r.href}>{r.nombre}</Link></li>)}<li><Link href="/fotografos/guias/#sugerir">+ Sugiere un tema</Link></li></ul>
          </nav>}
        </div>
      </main>
      <Pie />
    </div>
  );
}
