"use client";
// Concursos, premios y becas de fotografía con fecha de cierre. Los datos viven en lib/convocatorias.json
// (los revisa un agente cada semana). Lo que ya cerró sale de la lista solo, aunque nadie actualice el archivo,
// y pasa al archivo de abajo: sirve para saber cuándo suele abrir la siguiente edición.
import { useState } from "react";
import datos from "@/lib/convocatorias.json";
import Revision, { diasDesde, fechaCorta, useHoy } from "./Revision";

type Conv = { id: string; nombre: string; organiza: string; tipo: string; alcance: string; cierre: string; hora?: string; tema?: string; para?: string; premio?: string; costo?: string; liga: string; fuente?: string; agregado?: string; verificado?: string };
const lista = (datos.convocatorias as Conv[]).slice().sort((a, b) => a.cierre.localeCompare(b.cierre));
const tipos: Record<string, string> = { concurso: "Concurso", premio: "Premio", beca: "Beca", festival: "Festival", "open-call": "Convocatoria" };
const filtros: [string, string][] = [["", "Todas"], ["mexico", "En México"], ["internacional", "Internacionales"]];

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
                <div className="fx-conv-fecha">
                  <b>{d <= 0 ? "Cierra hoy" : d === 1 ? "Cierra mañana" : `Faltan ${d} días`}</b>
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
