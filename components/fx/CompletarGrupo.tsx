"use client";
// Spots por completar. Con ?g=<código> es un grupo que armó el admin para alguien («Hola Laura, ¿me ayudas con estos?»);
// sin código, todos los que tienen algo pendiente, los más vistos primero. Cada quien llena los que quiera.
import Link from "next/link";
import { useEffect, useState } from "react";
import { nombresFalta } from "./CompletarSpot";
import Paginacion, { useCelular } from "./Paginacion";
import CompartirPagina from "./CompartirPagina";

type Item = { id: number; slug: string; nombre: string; ciudad: string; entidad: string; mini: string; faltan: string[]; enRevision: boolean;
  contar?: boolean; principal?: boolean; manana?: boolean; pin?: boolean; estuve?: boolean };
type Grupo = { codigo: string; nombre: string; para: string; mensaje: string } | null;
// Cada filtro: qué cuenta, cuántos puntos da y a qué parte de la ficha lleva. Las insignias y «Mi nivel» abren esta página con ?f=.
type Filtro = { k: string; t: string; pts?: string; de: (s: Item, mis: string[]) => boolean; ancla: (s: Item) => string; sesion?: boolean };
const FILTROS: Filtro[] = [
  { k: "", t: "Todo", de: () => true, ancla: (s) => (s.faltan.includes("foto") && s.faltan.length === 1 ? "sube-tu-foto" : s.faltan.length ? "completar" : s.contar ? "comunidad" : "sube-tu-foto") },
  { k: "foto", t: "Sin foto", pts: "+1", de: (s) => s.faltan.includes("foto"), ancla: () => "sube-tu-foto" },
  { k: "descripcion", t: "Sin tips", pts: "+4", de: (s) => s.faltan.includes("descripcion"), ancla: () => "completar" },
  { k: "acceso", t: "Sin acceso", pts: "+4", de: (s) => s.faltan.includes("acceso"), ancla: () => "completar" },
  { k: "contar", t: "Nadie ha contado cómo está", pts: "+2", de: (s) => !!s.contar, ancla: () => "comunidad" },
  { k: "principal", t: "Sin foto ★ principal", pts: "+3", de: (s) => !!s.principal, ancla: () => "sube-tu-foto" },
  { k: "manana", t: "De amanecer", pts: "+1", de: (s) => !!s.manana && !s.estuve, ancla: () => "sube-tu-foto" },
  { k: "lejos", t: "En estados nuevos para ti", pts: "+1", de: (s, mis) => !!s.entidad && !mis.includes(s.entidad) && (s.faltan.includes("foto") || !s.estuve), ancla: () => "sube-tu-foto", sesion: true },
  { k: "estuve", t: "Donde ya estuviste", pts: "+2", de: (s) => !!s.estuve && (!!s.contar || s.faltan.length > 0), ancla: (s) => (s.contar ? "comunidad" : "completar"), sesion: true },
  { k: "pin", t: "Pin por confirmar", de: (s) => !!s.pin, ancla: () => "corregir" },
];

export default function CompletarGrupo() {
  const [d, setD] = useState<{ grupo: Grupo; spots: Item[]; sesion?: boolean; misEstados?: string[] } | null | undefined>(undefined);
  const [filtro, setFiltroE] = useState("");
  const [entidad, setEntidad] = useState("");
  const [pag, setPag] = useState(1);
  const [porPag, setPorPag] = useState(24);
  const celular = useCelular();
  // El filtro queda en la URL (?f=) para poder ligarlo desde las insignias y compartirlo.
  const setFiltro = (k: string) => { setFiltroE(k); setPag(1); const u = new URL(location.href); if (k) u.searchParams.set("f", k); else u.searchParams.delete("f"); history.replaceState(null, "", u); };

  useEffect(() => {
    const qs = new URLSearchParams(location.search);
    const g = qs.get("g") ?? "";
    if (FILTROS.some((f) => f.k === qs.get("f"))) setFiltroE(qs.get("f")!);
    if (qs.get("e")) setEntidad(qs.get("e")!);
    if (g) sessionStorage.setItem("fx-grupo", g); // así su aporte queda ligado al grupo aunque abra la ficha aparte
    fetch(`/api/completar.php${g ? `?g=${encodeURIComponent(g)}` : ""}`, { credentials: "same-origin" })
      .then((r) => r.json()).then((j) => setD(j.ok ? { grupo: j.grupo, spots: j.spots, sesion: j.sesion, misEstados: j.misEstados ?? [] } : null)).catch(() => setD(null));
  }, []);

  if (d === undefined) return <p className="fx-muted">Cargando…</p>;
  if (d === null) return <div className="fx-empty"><p>Este link ya no está activo.</p><Link href="/fotografos/spots/completar/" className="fx-btn fx-btn-ghost">Ver todos los spots por completar</Link></div>;
  const { grupo, spots } = d;
  const listos = spots.filter((s) => !s.faltan.length).length;
  const entidades = [...new Set(spots.map((s) => s.entidad).filter(Boolean))].sort();
  const mis = d.misEstados ?? [];
  const disponibles = FILTROS.filter((f) => !f.sesion || d.sesion);
  const actual = disponibles.find((f) => f.k === filtro) ?? FILTROS[0];
  const cuenta = (f: Filtro) => spots.filter((s) => f.de(s, mis) && (!entidad || s.entidad === entidad)).length;
  const lista = spots.filter((s) => actual.de(s, mis) && (!entidad || s.entidad === entidad));
  const ver = celular ? lista.slice(0, pag * porPag) : lista.slice((pag - 1) * porPag, pag * porPag);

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
        {disponibles.map((f) => { const n = cuenta(f); return (n > 0 || f.k === actual.k || !f.k) && <button key={f.k} type="button" className={`fx-chip${actual.k === f.k ? " is-on" : ""}`} onClick={() => setFiltro(f.k)}>{f.t} <span className="fx-cg-n">{n}</span>{f.pts && <em className="fx-cg-pts">{f.pts}</em>}</button>; })}
        {!grupo && entidades.length > 1 && (
          <select value={entidad} onChange={(e) => { setEntidad(e.target.value); setPag(1); }} aria-label="Estado">
            <option value="">Todos los estados</option>{entidades.map((x) => <option key={x}>{x}</option>)}
          </select>
        )}
      </div>

      <ul className="fx-cg-lista">
        {ver.map((s) => (
          <li key={s.id} className={s.faltan.length ? "" : "is-listo"}>
            <figure>{s.mini ? <img src={s.mini} alt="" loading="lazy" /> : <span aria-hidden="true" />}</figure>
            <div>
              <h2 className="fx-h4">{s.nombre}</h2>
              <p className="fx-muted fx-small">{[s.ciudad, s.entidad].filter(Boolean).join(", ")}</p>
              <p className="fx-cg-faltan">
                {s.faltan.map((x) => <span key={x}>Falta {nombresFalta[x]}</span>)}
                {s.contar && <span>Nadie ha contado cómo está</span>}
                {s.principal && <span>Sin foto ★ principal</span>}
                {s.pin && <span className="is-pin">Pin por confirmar</span>}
                {grupo && !s.faltan.length && <span className="is-ok">Completo ✓</span>}
                {s.enRevision && <span className="is-rev">Hay datos en revisión</span>}
              </p>
            </div>
            {(s.faltan.length > 0 || !grupo) && <a className="fx-btn fx-btn-ghost" href={`/fotografos/spots/${s.slug}/#${actual.ancla(s)}`}>{actual.k === "pin" ? "Corregir pin" : "Aportar"}{actual.pts && <em className="fx-cg-pts">{actual.pts}</em>}</a>}
          </li>
        ))}
        {!lista.length && <li className="fx-muted">Nada por aquí con ese filtro.</li>}
      </ul>
      <Paginacion total={lista.length} pagina={pag} porPagina={porPag} alCambiar={setPag} alCambiarTam={(n) => { setPorPag(n); setPag(1); }} cosa="spots" acumula={celular} />
      {!grupo && <div className="fx-cg-compartir"><CompartirPagina frase="Ayuda a completar el mapa" sub="Spots de México que esperan tu foto o tus tips" /></div>}
    </>
  );
}
