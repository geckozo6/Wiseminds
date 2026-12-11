"use client";
// /fotografos/experiencias/: talleres, salidas fotográficas, workshops y cursos en línea de la comunidad, con su próxima fecha y cupo.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { TIPOS_EXP, diaCorto, donde, pesos, type Experiencia } from "./experiencias";

export default function Experiencias() {
  const [lista, setLista] = useState<Experiencia[] | null>(null);
  const [tipo, setTipo] = useState("");
  const [modo, setModo] = useState("");
  useEffect(() => { fetch("/api/experiencias.php").then((r) => r.json()).then((j) => setLista(j.ok ? j.experiencias : [])).catch(() => setLista([])); }, []);
  const vista = useMemo(() => (lista ?? []).filter((e) => (!tipo || e.tipo === tipo) && (!modo || e.modalidad === modo)), [lista, tipo, modo]);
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
        </div>
      )}
      {lista === null ? <p className="fx-muted">Cargando…</p> : vista.length ? (
        <ul className="fx-exps-grid">
          {vista.map((e) => {
            const f = e.fechas[0];
            const quedan = f?.quedan ?? e.cupo;
            return (
              <li key={e.codigo}>
                <Link href={`/fotografos/experiencias/ver/?c=${e.codigo}`} className="fx-exp-card">
                  <span className="fx-exp-foto">{e.foto ? <img src={e.foto} alt="" loading="lazy" /> : <i />}<b>{e.tipoTexto}</b>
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
