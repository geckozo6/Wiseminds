"use client";
// Índice de rutas curadas. El HTML sale con la semilla (para que Google y la primera vista tengan las rutas);
// al cargar se reemplaza por lo que dice la base (nuevas, editadas, en otro orden) con la portada de cada una.
import { useEffect, useState } from "react";
import { cargarRutasCuradas, medir, rutasSemilla, type RutaCurada } from "@/lib/rutasCuradas";
import { horasTexto, kmTexto } from "@/lib/rutas";

const ESTADO: Record<string, string> = { borrador: "Borrador", oculta: "Oculta" };

export default function PortadasRutas() {
  const [rutas, setRutas] = useState<RutaCurada[]>(rutasSemilla);
  const [portadas, setPortadas] = useState<Record<string, { url: string }>>({});
  useEffect(() => { cargarRutasCuradas().then((d) => { setRutas(d.rutas); setPortadas(d.portadas); }); }, []);
  return (
    <div className="fx-rc-indice">
      {rutas.map((r) => {
        const { km, horas } = medir(r);
        return (
          <a key={r.slug} href={`/fotografos/rutas/${r.slug}/`} className="fx-rc-tarjeta" data-ruta={r.slug}>
            <span className="fx-rc-tarjeta-foto">{portadas[r.slug] ? <img src={portadas[r.slug].url} alt="" loading="lazy" /> : <span className="fx-rc-sinfoto" aria-hidden="true" />}</span>
            <span className="fx-rc-tarjeta-txt">
              <small>{r.lugar} · {r.modo}{r.estado && ESTADO[r.estado] ? ` · ${ESTADO[r.estado]}` : ""}</small>
              <b>{r.titulo}</b>
              <span>{r.paradas.length} paradas · {kmTexto(km)} · ~{horasTexto(horas)}</span>
            </span>
          </a>
        );
      })}
    </div>
  );
}
