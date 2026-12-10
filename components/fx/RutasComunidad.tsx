"use client";
// Índice de rutas: las de la comunidad que el admin oficializó. Si todavía no hay, no se muestra nada.
import Link from "next/link";
import { useEffect, useState } from "react";
import { medirParadas, urlRutaU, type RutaU } from "@/lib/rutasUsuario";
import { horasTexto, kmTexto } from "@/lib/rutas";

export default function RutasComunidad() {
  const [rutas, setRutas] = useState<RutaU[]>([]);
  useEffect(() => { fetch("/api/rutas-usuario.php?oficiales=1").then((r) => r.json()).then((j) => j.ok && setRutas(j.rutas)).catch(() => {}); }, []);
  if (!rutas.length) return null;
  return (
    <section className="fx-rc-comunidad">
      <h2 className="fx-h2">De la <em>comunidad</em></h2>
      <div className="fx-rc-indice">
        {rutas.map((r) => {
          const p = r.paradas ?? [];
          const m = medirParadas(p);
          const foto = p.find((x) => x.mini)?.mini;
          return (
            <Link key={r.codigo} href={urlRutaU(r.codigo)} className="fx-rc-tarjeta">
              <span className="fx-rc-tarjeta-foto">{foto ? <img src={foto} alt="" loading="lazy" /> : <span className="fx-rc-sinfoto" aria-hidden="true" />}</span>
              <span className="fx-rc-tarjeta-txt">
                <small>{p[0]?.ciudad || p[0]?.entidad} · {m.modo} · por {r.autor.nombre}</small>
                <b>{r.titulo}</b>
                <span>{p.length} paradas · {kmTexto(m.km)} · ~{horasTexto(m.horas)}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
