"use client";
// «Destacado» de la portada: un solo contenido grande que elige el admin (spot, ruta, perfil, locación, experiencia o libre).
// En compu es una franja horizontal con la foto a sangre; en celular, foto arriba y texto abajo. Si no hay destacado, no ocupa espacio.
import { useEffect, useState } from "react";

export type DestacadoDatos = { etiqueta: string; titulo: string; sub: string; texto: string; foto: string; enfoque: string; href: string; boton: string };

export function DestacadoVista({ d, vista }: { d: DestacadoDatos; vista?: boolean }) {
  const [x, y] = (d.enfoque || "50,50").split(",");
  const externo = /^https?:/.test(d.href);
  const Caja = d.href && !vista ? "a" : "div";
  return (
    <section className="fx-dest" aria-label="Destacado">
      <div className="fx-wrap">
        <Caja className="fx-dest-caja" {...(Caja === "a" ? { href: d.href, ...(externo ? { target: "_blank", rel: "noopener" } : {}) } : {})}>
          <span className="fx-dest-foto">{d.foto ? <img src={d.foto} alt="" style={{ objectPosition: `${x}% ${y}%` }} /> : <i />}</span>
          <span className="fx-dest-texto">
            {d.etiqueta && <span className="fx-eyebrow">★ {d.etiqueta}</span>}
            <span className="fx-dest-titulo">{d.titulo}</span>
            {d.sub && <span className="fx-dest-sub">{d.sub}</span>}
            {d.texto && <span className="fx-dest-desc">{d.texto}</span>}
            {d.href && <span className="fx-btn fx-btn-accent">{d.boton || "Ver más"} →</span>}
          </span>
        </Caja>
      </div>
    </section>
  );
}

export default function Destacado() {
  const [d, setD] = useState<DestacadoDatos | null>(null);
  useEffect(() => { fetch("/api/destacado.php").then((r) => r.json()).then((j) => j?.ok && setD(j.destacado)).catch(() => {}); }, []);
  return d ? <DestacadoVista d={d} /> : null;
}
