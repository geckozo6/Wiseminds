"use client";
// /fotografos/experiencias/: talleres, salidas fotográficas, workshops y cursos en línea de la comunidad, con su próxima fecha y cupo.
import ImgEncuadre from "./ImgEncuadre";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { TIPOS_EXP, diaCorto, donde, pesos, type Experiencia } from "./experiencias";

const GRUPOS: [string, string][] = [["semana", "Esta semana"], ["mes", "Este mes"], ["despues", "Más adelante"]];
const grupo = (e: Experiencia) => {
  const f = e.fechas[0]?.fecha; if (!f) return "despues";
  const dias = (new Date(`${f}T12:00:00`).getTime() - Date.now()) / 864e5;
  return dias <= 7 ? "semana" : dias <= 31 ? "mes" : "despues";
};

export default function Experiencias() {
  const [lista, setLista] = useState<Experiencia[] | null>(null);
  const [tipo, setTipo] = useState("");
  const [modo, setModo] = useState("");
  const [entidad, setEntidad] = useState("");
  const [abiertos, setAbiertos] = useState<Record<string, number>>({});
  useEffect(() => { fetch("/api/experiencias.php").then((r) => r.json()).then((j) => setLista(j.ok ? j.experiencias : [])).catch(() => setLista([])); }, []);
  const vista = useMemo(() => (lista ?? []).filter((e) => (!tipo || e.tipo === tipo) && (!modo || e.modalidad === modo) && (!entidad || e.entidad === entidad)), [lista, tipo, modo, entidad]);
  const entidades = [...new Set((lista ?? []).map((e) => e.entidad).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  const hay = (t: string) => (lista ?? []).some((e) => e.tipo === t);

  return (
    <div className="fx-exps">
      <header className="fx-exps-cab">
        <p className="fx-eyebrow">Aprende en campo</p>
        <h1 className="fx-h1">Talleres, salidas y cursos</h1>
        <p className="fx-lead fx-lead-dark">Salidas fotográficas a los mejores spots, talleres presenciales, workshops y cursos en línea que organizan fotógrafos de la comunidad. Aparta tu lugar aquí.</p>
      </header>
      {lista && lista.length > 0 && (
        <div className="fx-exps-filtros" role="group" aria-label="Filtrar">
          <button aria-pressed={!tipo} onClick={() => setTipo("")}>Todo</button>
          {Object.entries(TIPOS_EXP).filter(([k]) => hay(k)).map(([k, t]) => <button key={k} aria-pressed={tipo === k} onClick={() => setTipo(tipo === k ? "" : k)}>{t}</button>)}
          <span />
          <button aria-pressed={modo === "presencial"} onClick={() => setModo(modo === "presencial" ? "" : "presencial")}>Presencial</button>
          <button aria-pressed={modo === "en_linea"} onClick={() => setModo(modo === "en_linea" ? "" : "en_linea")}>En línea</button>
          {entidades.length > 1 && <select value={entidad} onChange={(e) => setEntidad(e.target.value)} aria-label="Estado"><option value="">Todo México</option>{entidades.map((x) => <option key={x}>{x}</option>)}</select>}
        </div>
      )}
      {lista === null ? <p className="fx-muted">Cargando…</p> : vista.length ? (
        // Agrupado por cuándo es (lo próximo arriba): con muchas, se ve primero lo que hay que decidir ya. Cada grupo
        // muestra 6 y «Ver más»: nada de carrusel (esconde lo que no está en la primera vista) ni scroll infinito.
        GRUPOS.map(([g, titulo]) => {
          const xs = vista.filter((e) => grupo(e) === g);
          if (!xs.length) return null;
          const n = abiertos[g] ?? 6;
          return (
            <section key={g} className="fx-exps-grupo">
              {GRUPOS.filter(([k]) => vista.some((e) => grupo(e) === k)).length > 1 && <h2 className="fx-exps-gtit">{titulo} <small>{xs.length}</small></h2>}
              <ul className="fx-exps-grid">
                {xs.slice(0, n).map((e) => {
            const f = e.fechas[0];
            const quedan = f?.quedan ?? e.cupo;
            return (
              <li key={e.codigo}>
                <Link href={`/fotografos/experiencias/ver/?c=${e.codigo}`} className="fx-exp-card">
                  <span className="fx-exp-foto">{e.foto ? <ImgEncuadre src={e.foto} alt="" loading="lazy" encuadre={e.encuadre} /> : <i />}<b>{e.tipoTexto}</b>
                    {f && quedan <= 3 && <em>{quedan ? `Quedan ${quedan}` : "Lleno"}</em>}</span>
                  <span className="fx-exp-cuerpo">
                    <span className="fx-exp-fecha">{f ? `${diaCorto(f.fecha)}${f.hora ? ` · ${f.hora}` : ""}` : "Fechas por anunciar"}{e.fechas.length > 1 && ` · +${e.fechas.length - 1} fecha${e.fechas.length > 2 ? "s" : ""}`}</span>
                    <span className="fx-exp-titulo">{e.titulo}</span>
                    <span className="fx-exp-meta">{donde(e)} · {e.nivelTexto}{e.duracion ? ` · ${e.duracion}` : ""}</span>
                    <span className="fx-exp-pie"><span className="fx-exp-quien">{e.quien.avatar ? <img src={e.quien.avatar} alt="" /> : <i />}{e.quien.nombre}</span><b>{pesos(e.precio)}</b></span>
                  </span>
                </Link>
              </li>
            );
                })}
              </ul>
              {xs.length > n && <button className="fx-btn fx-btn-ghost fx-exps-mas" onClick={() => setAbiertos({ ...abiertos, [g]: n + 12 })}>Ver {Math.min(12, xs.length - n)} más</button>}
            </section>
          );
        })
      ) : (
        <div className="fx-exps-vacio">
          <p><b>{lista.length ? "Nada con esos filtros." : "Pronto: las primeras experiencias de la comunidad."}</b></p>
          <p className="fx-muted">¿Das talleres o salidas fotográficas? Publícalos aquí: nosotros te traemos gente y cobramos por ti.</p>
        </div>
      )}
      <aside className="fx-exps-org">
        <div>
          <p className="fx-eyebrow">¿Enseñas fotografía?</p>
          <h2 className="fx-h2">Publica tu taller o salida</h2>
          <p className="fx-muted">Lo describes, pones fechas, cupo y precio. Lo revisamos, lo publicamos y la gente aparta y paga aquí. Tú solo llegas a dar el taller: te avisamos de cada inscripción y ves la lista en tu panel.</p>
        </div>
        <Link href="/fotografos/cuenta/?tab=experiencias" className="fx-btn fx-btn-accent">Publicar una experiencia →</Link>
      </aside>
    </div>
  );
}
