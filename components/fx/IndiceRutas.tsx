"use client";
// Índice de rutas: las de Hora Dorada y las oficiales de la comunidad en una sola lista, en el orden que se eligió en el
// back (a mano o por un criterio). Quien visita puede reordenar (más vistas, compartidas, fotos, recientes).
// El HTML sale con la semilla (para Google y la primera vista); al cargar se reemplaza por lo que dice la base.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { medir, rutasSemilla, type RutaCurada } from "@/lib/rutasCuradas";
import { medirParadas, urlRutaU, type RutaU } from "@/lib/rutasUsuario";
import { horasTexto, kmTexto } from "@/lib/rutas";
import { CRITERIOS, ordenarRutas, type ConNumeros, type CriterioRutas } from "@/lib/ordenRutas";

type Tarjeta = ConNumeros & { clave: string; href: string; foto?: string; arriba: string; titulo: string; abajo: string; autor?: string };

const deCurada = (r: RutaCurada & ConNumeros, foto?: string): Tarjeta => {
  const { km, horas } = medir(r);
  return { ...r, clave: r.slug, href: `/fotografos/rutas/${r.slug}/`, foto, arriba: `${r.lugar} · ${r.modo}`, titulo: r.titulo, abajo: `${r.paradas.length} paradas · ${kmTexto(km)} · ~${horasTexto(horas)}` };
};
const deComunidad = (r: RutaU & ConNumeros): Tarjeta => {
  const p = r.paradas ?? [];
  const m = medirParadas(p);
  return { ...r, clave: `u:${r.codigo}`, href: urlRutaU(r.codigo), foto: p.find((x) => x.mini)?.mini, arriba: `${p[0]?.ciudad || p[0]?.entidad || ""} · ${m.modo}`,
    titulo: r.titulo, abajo: `${p.length} paradas · ${kmTexto(m.km)} · ~${horasTexto(m.horas)}`, autor: r.autor.nombre };
};

export default function IndiceRutas() {
  const [tarjetas, setTarjetas] = useState<Tarjeta[]>(() => rutasSemilla.map((r, i) => deCurada({ ...r, orden: i })));
  const [sitio, setSitio] = useState<CriterioRutas>("manual");
  const [elegido, setElegido] = useState<CriterioRutas | "">("");
  useEffect(() => {
    Promise.all([
      fetch("/api/rutas.php", { credentials: "same-origin" }).then((r) => r.json()).catch(() => null),
      fetch("/api/rutas-usuario.php?oficiales=1").then((r) => r.json()).catch(() => null),
    ]).then(([c, u]) => {
      const lista: Tarjeta[] = [];
      if (c?.ok) lista.push(...(c.rutas as (RutaCurada & ConNumeros)[]).map((r) => deCurada(r, c.portadas?.[r.slug]?.url)));
      if (u?.ok) lista.push(...(u.rutas as (RutaU & ConNumeros)[]).map(deComunidad));
      if (lista.length) setTarjetas(lista);
      if (c?.ordenSitio && c.ordenSitio in CRITERIOS) setSitio(c.ordenSitio);
    });
  }, []);
  const vistas = useMemo(() => ordenarRutas(tarjetas, elegido || sitio), [tarjetas, elegido, sitio]);
  return (
    <>
      {tarjetas.length > 3 && (
        <div className="fx-rc-orden">
          <label className="fx-small">Ordenar
            <select value={elegido} onChange={(e) => setElegido(e.target.value as CriterioRutas | "")}>
              <option value="">Recomendadas</option>
              {(Object.keys(CRITERIOS) as CriterioRutas[]).filter((k) => k !== "manual").map((k) => <option key={k} value={k}>{CRITERIOS[k]}</option>)}
            </select>
          </label>
        </div>
      )}
      <div className="fx-rc-indice">
        {vistas.map((r) => (
          <Link key={r.clave} href={r.href} className="fx-rc-tarjeta" data-ruta={r.clave}>
            <span className="fx-rc-tarjeta-foto">{r.foto ? <img src={r.foto} alt="" loading="lazy" /> : <span className="fx-rc-sinfoto" aria-hidden="true" />}</span>
            <span className="fx-rc-tarjeta-txt">
              <small>{r.arriba}{r.autor && <> · por {r.autor}</>}</small>
              <b>{r.titulo}</b>
              <span>{r.abajo}</span>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
