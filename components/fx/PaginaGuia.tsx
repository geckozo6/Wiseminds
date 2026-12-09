// Armazón común de las páginas de recursos: ruta, encabezado y ligas a los demás recursos.
import Link from "next/link";
import type { ReactNode } from "react";
import { Encabezado, Pie } from "./Marco";

export const recursos = [
  { href: "/fotografos/hora-dorada/", nombre: "Hora dorada hoy", tipo: "Herramienta", desc: "A qué hora es la hora dorada y la hora azul en tu ciudad, hoy y los próximos días." },
  { href: "/fotografos/fase-lunar/", nombre: "Fase lunar", tipo: "Herramienta", desc: "Cómo está la luna hoy, a qué hora sale y se pone, y las próximas lunas llenas y nuevas." },
  { href: "/fotografos/via-lactea/", nombre: "Vía Láctea", tipo: "Herramienta", desc: "Qué noches del mes se ve el núcleo de la Vía Láctea sin luna, y a qué hora." },
  { href: "/fotografos/calendario-fotografico/", nombre: "Calendario fotográfico", tipo: "Guía", desc: "Mes por mes: monarcas, jacarandas, luciérnagas, lluvias de estrellas y lunas." },
  { href: "/fotografos/convocatorias/", nombre: "Concursos y convocatorias", tipo: "Calendario", desc: "Concursos, premios y becas de fotografía abiertos, por fecha de cierre. Se revisan cada semana." },
  { href: "/fotografos/lugares-para-fotos/", nombre: "Lugares para fotos", tipo: "Guía", desc: "Spots por ciudad y por tipo de sesión: XV años, preboda, boda, familia y retrato." },
  { href: "/fotografos/guias/permisos-para-fotografiar/", nombre: "Permisos para fotografiar", tipo: "Guía", desc: "Zonas arqueológicas, museos y la calle: cuándo necesitas permiso y a quién pedirlo." },
  { href: "/fotografos/guias/drones-en-mexico/", nombre: "Volar dron en México", tipo: "Guía", desc: "Qué dice la norma, registro, dónde sí y dónde no, y cómo viajar con tu dron." },
];

export default function PaginaGuia({ ruta, eyebrow, titulo, lead, actual, children }: {
  ruta: { href?: string; nombre: string }[]; eyebrow: string; titulo: ReactNode; lead: string; actual?: string; children: ReactNode;
}) {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail">
        <div className="fx-wrap">
          <nav className="fx-crumbs" aria-label="Ruta">
            {ruta.map((r, i) => <span key={r.nombre}>{i > 0 && " / "}{r.href ? <Link href={r.href}>{r.nombre}</Link> : r.nombre}</span>)}
          </nav>
          <div className="fx-detail-head">
            <div>
              <p className="fx-eyebrow">{eyebrow}</p>
              <h1 className="fx-h1">{titulo}</h1>
              <p className="fx-lead fx-lead-dark">{lead}</p>
            </div>
          </div>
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
