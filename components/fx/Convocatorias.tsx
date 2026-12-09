"use client";
// Concursos, premios y becas de fotografía con fecha de cierre. Los datos viven en lib/convocatorias.json
// (los revisa un agente cada semana). Lo que ya cerró se oculta solo, aunque nadie actualice el archivo.
import { useEffect, useState } from "react";
import datos from "@/lib/convocatorias.json";

type Conv = { id: string; nombre: string; organiza: string; tipo: string; alcance: string; cierre: string; hora?: string; tema?: string; para?: string; premio?: string; costo?: string; liga: string; fuente?: string };
const lista = (datos.convocatorias as Conv[]).slice().sort((a, b) => a.cierre.localeCompare(b.cierre));
const tipos: Record<string, string> = { concurso: "Concurso", premio: "Premio", beca: "Beca", festival: "Festival", "open-call": "Convocatoria" };
const filtros: [string, string][] = [["", "Todas"], ["mexico", "En México"], ["internacional", "Internacionales"]];

function hoyMx() { return new Date().toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" }); }
function dias(cierre: string, hoy: string) { return Math.round((Date.parse(cierre) - Date.parse(hoy)) / 864e5); }
function fecha(f: string) { return new Date(f + "T12:00:00").toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" }); }

export default function Convocatorias({ limite }: { limite?: number }) {
  const [hoy, setHoy] = useState(datos.revisado);
  const [filtro, setFiltro] = useState("");
  useEffect(() => setHoy(hoyMx()), []);
  const abiertas = lista.filter((c) => c.cierre >= hoy && (!filtro || c.alcance === filtro));
  const vistas = limite ? abiertas.slice(0, limite) : abiertas;
  return (
    <>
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
                </div>
                <div className="fx-conv-cuerpo">
                  <span className="fx-cal-tipo">{tipos[c.tipo] ?? c.tipo} · {c.alcance === "mexico" ? "México" : "Internacional"}</span>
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
      <p className="fx-fuentes">Revisado el {fecha(datos.revisado)}. Las bases mandan: confirma fechas, horario y requisitos en la liga de cada convocatoria antes de enviar.</p>
    </>
  );
}
