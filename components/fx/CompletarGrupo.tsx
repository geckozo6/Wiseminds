"use client";
// Spots por completar. Con ?g=<código> es un grupo que armó el admin para alguien («Hola Laura, ¿me ayudas con estos?»);
// sin código, todos los que tienen algo pendiente, los más vistos primero. Cada quien llena los que quiera.
import Link from "next/link";
import { useEffect, useState } from "react";
import { nombresFalta } from "./CompletarSpot";

type Item = { id: number; slug: string; nombre: string; ciudad: string; entidad: string; mini: string; faltan: string[]; enRevision: boolean };
type Grupo = { codigo: string; nombre: string; para: string; mensaje: string } | null;
const filtros: [string, string][] = [["", "Todo"], ["foto", "Sin foto"], ["descripcion", "Sin tips"], ["acceso", "Sin acceso"]];

export default function CompletarGrupo() {
  const [d, setD] = useState<{ grupo: Grupo; spots: Item[] } | null | undefined>(undefined);
  const [filtro, setFiltro] = useState("");
  const [entidad, setEntidad] = useState("");

  useEffect(() => {
    const g = new URLSearchParams(location.search).get("g") ?? "";
    if (g) sessionStorage.setItem("fx-grupo", g); // así su aporte queda ligado al grupo aunque abra la ficha aparte
    fetch(`/api/completar.php${g ? `?g=${encodeURIComponent(g)}` : ""}`, { credentials: "same-origin" })
      .then((r) => r.json()).then((j) => setD(j.ok ? { grupo: j.grupo, spots: j.spots } : null)).catch(() => setD(null));
  }, []);

  if (d === undefined) return <p className="fx-muted">Cargando…</p>;
  if (d === null) return <div className="fx-empty"><p>Este link ya no está activo.</p><Link href="/fotografos/spots/completar/" className="fx-btn fx-btn-ghost">Ver todos los spots por completar</Link></div>;
  const { grupo, spots } = d;
  const listos = spots.filter((s) => !s.faltan.length).length;
  const entidades = [...new Set(spots.map((s) => s.entidad).filter(Boolean))].sort();
  const lista = spots.filter((s) => (!filtro || s.faltan.includes(filtro)) && (!entidad || s.entidad === entidad));

  return (
    <>
      <header className="fx-cg-cabeza">
        <p className="fx-eyebrow">{grupo ? "Una invitación de Hora Dorada" : "Spots por completar"}</p>
        <h1 className="fx-h1">{grupo ? <>{grupo.para ? `${grupo.para}, ` : ""}<em>{grupo.nombre}</em></> : <>Ayuda a completar <em>el mapa</em></>}</h1>
        <p className="fx-lead fx-lead-dark">{grupo?.mensaje || "A estos spots les falta una foto, tips para fotografiar o cómo es el acceso. Llena los que conozcas: lo revisamos y sale publicado con tu nombre."}</p>
        {grupo && (
          <div className="fx-cg-avance" aria-label={`${listos} de ${spots.length} completos`}>
            <div className="fx-cg-barra"><span style={{ width: `${spots.length ? (listos / spots.length) * 100 : 0}%` }} /></div>
            <p><b>{listos}</b> de {spots.length} completos</p>
          </div>
        )}
      </header>

      <div className="fx-cg-filtros">
        {filtros.map(([k, t]) => <button key={k} type="button" className={`fx-chip${filtro === k ? " is-on" : ""}`} onClick={() => setFiltro(k)}>{t}</button>)}
        {!grupo && entidades.length > 1 && (
          <select value={entidad} onChange={(e) => setEntidad(e.target.value)} aria-label="Estado">
            <option value="">Todos los estados</option>{entidades.map((x) => <option key={x}>{x}</option>)}
          </select>
        )}
      </div>

      <ul className="fx-cg-lista">
        {lista.map((s) => (
          <li key={s.id} className={s.faltan.length ? "" : "is-listo"}>
            <figure>{s.mini ? <img src={s.mini} alt="" loading="lazy" /> : <span aria-hidden="true" />}</figure>
            <div>
              <h2 className="fx-h4">{s.nombre}</h2>
              <p className="fx-muted fx-small">{[s.ciudad, s.entidad].filter(Boolean).join(", ")}</p>
              <p className="fx-cg-faltan">
                {s.faltan.length ? s.faltan.map((x) => <span key={x}>Falta {nombresFalta[x]}</span>) : <span className="is-ok">Completo ✓</span>}
                {s.enRevision && <span className="is-rev">Hay datos en revisión</span>}
              </p>
            </div>
            {s.faltan.length > 0 && <a className="fx-btn fx-btn-ghost" href={`/fotografos/spots/${s.slug}/#${s.faltan.includes("foto") && s.faltan.length === 1 ? "sube-tu-foto" : "completar"}`}>Completar</a>}
          </li>
        ))}
        {!lista.length && <li className="fx-muted">Nada por aquí con ese filtro.</li>}
      </ul>
    </>
  );
}
