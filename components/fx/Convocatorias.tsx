"use client";
// Concursos, premios y becas de fotografía con fecha de cierre. Los datos viven en lib/convocatorias.json
// (los revisa un agente cada semana). Lo que ya cerró sale de la lista solo, aunque nadie actualice el archivo,
// y pasa al archivo de abajo: sirve para saber cuándo suele abrir la siguiente edición.
import { useState } from "react";
import datos from "@/lib/convocatorias.json";
import Link from "next/link";
import Revision, { diasDesde, fechaCorta, useHoy } from "./Revision";
import { vigentes, type Edicion } from "@/lib/ganadores";

type Conv = { id: string; nombre: string; organiza: string; tipo: string; alcance: string; cierre: string; hora?: string; tema?: string; para?: string; premio?: string; costo?: string; liga: string; fuente?: string; agregado?: string; verificado?: string };
const lista = (datos.convocatorias as Conv[]).slice().sort((a, b) => a.cierre.localeCompare(b.cierre));
const tipos: Record<string, string> = { concurso: "Concurso", premio: "Premio", beca: "Beca", festival: "Festival", "open-call": "Convocatoria" };
const filtros: [string, string][] = [["", "Todas"], ["mexico", "En México"], ["internacional", "Internacionales"]];

// La edición anterior del mismo concurso (por nombre): quién ganó. Si ganó alguien de México, eso va primero.
function anterior(c: Conv): { e: Edicion; g: Edicion["ganadores"][number]; mx: boolean } | null {
  const e = vigentes.find((v) => c.nombre.toLowerCase().startsWith(v.concurso.toLowerCase()));
  if (!e || !e.ganadores.length) return null;
  const mx = e.ganadores.find((g) => g.mexicano);
  return { e, g: mx ?? e.ganadores[0], mx: !!mx };
}

function dias(cierre: string, hoy: string) { return Math.round((Date.parse(cierre) - Date.parse(hoy)) / 864e5); }
function fecha(f: string) { return new Date(f + "T12:00:00").toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" }); }

export default function Convocatorias({ limite }: { limite?: number }) {
  const hoy = useHoy(datos.revisado);
  const [filtro, setFiltro] = useState("");
  const abiertas = lista.filter((c) => c.cierre >= hoy && (!filtro || c.alcance === filtro));
  const vistas = limite ? abiertas.slice(0, limite) : abiertas;
  return (
    <>
      {!limite && <Revision fecha={datos.revisado} />}
      {!limite && <div className="fx-filtros fx-cal-filtros" role="group" aria-label="Filtrar convocatorias">
        {filtros.map(([v, t]) => <button key={v} type="button" className={filtro === v ? "is-on" : ""} aria-pressed={filtro === v} onClick={() => setFiltro(v)}>{t}</button>)}
      </div>}
      {vistas.length === 0 ? <p className="fx-muted">No hay convocatorias abiertas en este momento. Revisamos cada semana.</p> : (
        <ol className="fx-conv">
          {vistas.map((c) => {
            const d = dias(c.cierre, hoy);
            return (
              <li key={c.id} data-externo>
                <div className={`fx-conv-fecha${d <= 15 ? " is-urge" : ""}`}>
                  {d <= 1 ? <b>{d <= 0 ? "Cierra hoy" : "Cierra mañana"}</b> : <p className="fx-conv-cuenta"><b>{d}</b><span>días para<br />que cierre</span></p>}
                  <i className="fx-conv-barra" style={{ "--p": `${Math.max(4, 100 - Math.min(d, 90) / 90 * 100)}%` } as React.CSSProperties} aria-hidden />
                  <span>{fecha(c.cierre)}{c.hora ? ` · ${c.hora}` : ""}</span>
                  {c.verificado && <small className="fx-conv-verif" title="Última vez que confirmamos fechas y bases en la fuente oficial">✓ Verificado {fechaCorta(c.verificado)}</small>}
                </div>
                <div className="fx-conv-cuerpo">
                  <span className="fx-cal-tipo">{c.agregado && diasDesde(c.agregado, hoy) <= 7 && <em className="fx-nueva">Nueva</em>}{tipos[c.tipo] ?? c.tipo} · {c.alcance === "mexico" ? "México" : "Internacional"}</span>
                  <h3><a href={c.liga} target="_blank" rel="noopener nofollow">{c.nombre} ↗</a></h3>
                  <p className="fx-muted fx-small">{c.organiza}</p>
                  {c.tema && <p>{c.tema}</p>}
                  <ul className="fx-conv-datos">
                    {c.para && <li><b>Quién:</b> {c.para}</li>}
                    {c.premio && <li><b>Premio:</b> {c.premio}</li>}
                    {c.costo && <li><b>Inscripción:</b> {c.costo}</li>}
                  </ul>
                  {(() => { const a = anterior(c); return a && (
                    <Link href={`/fotografos/ganadores/${a.e.id}/`} className={`fx-conv-antes${a.mx ? " is-mx" : ""}`}>
                      <small>{a.mx ? `En la edición ${a.e.edicion} premiaron a alguien de México` : `Edición ${a.e.edicion}`}</small>
                      <span><b>{a.g.nombre}</b>{a.mx && " 🇲🇽"} · {a.g.premio}{a.g.obra && <> con <em>«{a.g.obra}»</em></>}</span>
                      <span className="fx-conv-antes-ir">{a.mx ? "Esta vez puedes ser tú. Ver ganadores →" : "Ver quién ganó →"}</span>
                    </Link>
                  ); })()}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {!limite && <Cerradas hoy={hoy} />}
      <p className="fx-fuentes">Las bases mandan: confirma fechas, horario y requisitos en la liga de cada convocatoria antes de enviar.</p>
    </>
  );
}

function Cerradas({ hoy }: { hoy: string }) {
  const cerradas = lista.filter((c) => c.cierre < hoy).sort((a, b) => b.cierre.localeCompare(a.cierre));
  if (!cerradas.length) return null;
  const anios = [...new Set(cerradas.map((c) => c.cierre.slice(0, 4)))];
  return (
    <section className="fx-conv-archivo">
      <h2 className="fx-h3">Ya cerraron</h2>
      <p className="fx-muted fx-small">El archivo sirve para saber cuándo suele abrir y cerrar cada concurso. Estas ya no reciben trabajos.</p>
      {anios.map((y) => (
        <div key={y}>
          <h3>{y}</h3>
          <ul>
            {cerradas.filter((c) => c.cierre.startsWith(y)).map((c) => (
              <li key={c.id} data-externo>
                <span className="fx-conv-cerro">Cerró el {fecha(c.cierre)}</span>
                <span><a href={c.liga} target="_blank" rel="noopener nofollow">{c.nombre} ↗</a><span className="fx-muted fx-small"> · {c.organiza}</span></span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
