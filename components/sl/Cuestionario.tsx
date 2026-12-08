"use client";

import { useEffect, useState } from "react";
import Preview from "./Preview";
import { camposVisibles, dominioCampo, faltantes, revisarTexto, sector, sl, type Campo, type Datos, type Sector } from "@/lib/sitiolisto";

const siguiente = [
  { quien: "Nosotros", que: "armamos tu página, la agenda y tus preguntas frecuentes." },
  { quien: "Tú", que: "confirmas tu ficha de Google Business (Google te pide verificarla) y abres tu cuenta de cobro." },
  { quien: "Juntos", que: "revisas tu página y la publicamos." },
];

export default function Cuestionario({ id }: { id: Sector["id"] }) {
  const s = sector(id);
  const llave = `sitiolisto-${id}`;
  const conPlantilla = s.plantillas.length > 0;
  const [d, setD] = useState<Datos>(conPlantilla ? { plantilla: s.plantillas[0].id } : {});
  const [paso, setPaso] = useState(0);
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [trampa, setTrampa] = useState("");

  useEffect(() => {
    try {
      const g = localStorage.getItem(llave);
      if (g) setD((v) => ({ ...v, ...JSON.parse(g) }));
    } catch {}
  }, [llave]);
  useEffect(() => {
    localStorage.setItem(llave, JSON.stringify(d));
  }, [d, llave]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setD((v) => ({ ...v, [k]: e.target.value }));

  const titulos = [...s.pasos.map((p) => p.title), ...(conPlantilla ? ["Plantilla"] : []), "Revisión"];
  const pasoRevision = titulos.length - 1;
  const faltan = s.pasos.map((p) => {
    const f = faltantes(p.campos, d);
    const textos = camposVisibles(p.campos, d).filter((c) => c.revisar).map((c) => d[c.k] ?? "").join(". ");
    if (revisarTexto(s.reglas, textos).length) f.push("corregir frases no permitidas");
    return f;
  });
  const listo = (i: number) => i < s.pasos.length && faltan[i].length === 0;
  const avance = Math.round((faltan.filter((f) => f.length === 0).length / s.pasos.length) * 100);

  const campo = (c: Campo) => (
    <label key={c.k}>
      {c.label}{c.optional && <span className="q-opt"> (opcional)</span>}
      {c.type === "select" ? (
        <select value={d[c.k] ?? ""} onChange={set(c.k)}>
          <option value="">Elige una</option>
          {c.options!.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : c.type === "textarea" ? (
        <textarea rows={5} value={d[c.k] ?? ""} onChange={set(c.k)} placeholder={c.placeholder} />
      ) : (
        <input type={c.type === "number" ? "text" : c.type ?? "text"} inputMode={c.type === "number" || c.type === "tel" ? "numeric" : undefined} value={d[c.k] ?? ""} onChange={set(c.k)} placeholder={c.placeholder} />
      )}
      {c.help && <small>{c.help}</small>}
    </label>
  );

  const enviar = async () => {
    setError("");
    if (!sl.formEndpoint) return setEnviado(true);
    setEnviando(true);
    try {
      const r = await fetch(sl.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ sector: id, ...d, sitio_web: trampa }) });
      if (!r.ok) throw new Error(String(r.status));
      setEnviado(true);
    } catch (e) {
      setError(String(e).includes("429") ? "Recibimos varios envíos desde aquí. Intenta en una hora." : "No se pudo enviar.");
    } finally {
      setEnviando(false);
    }
  };

  const actual = s.pasos[paso];
  const avisos = actual ? revisarTexto(s.reglas, camposVisibles(actual.campos, d).filter((c) => c.revisar).map((c) => d[c.k] ?? "").join(". ")) : [];

  return (
    <div className="q">
      <div className="q-main">
        <div className="q-progress" aria-label={`Avance ${avance} %`}><div className="q-progress-bar" style={{ width: `${avance}%` }} /></div>
        <ol className="q-steps">
          {titulos.map((t, i) => (
            <li key={t}>
              <button type="button" className={`${i === paso ? "is-on" : ""} ${listo(i) ? "is-done" : ""}`} onClick={() => setPaso(i)}>
                <span>{listo(i) ? "✓" : i + 1}</span>{t}
              </button>
            </li>
          ))}
        </ol>

        <div className="q-panel">
          {actual && (
            <fieldset>
              <legend>{actual.title}</legend>
              {paso === 0 && s.aviso && <p className="q-note">{s.aviso}</p>}
              {camposVisibles(actual.campos, d).map(campo)}
              {avisos.length > 0 && (
                <div className="q-alert" role="alert">
                  <strong>Ajusta esto antes de seguir:</strong>
                  <ul>{avisos.map((a) => <li key={a.why}>{a.why}</li>)}</ul>
                </div>
              )}
            </fieldset>
          )}
          {conPlantilla && paso === s.pasos.length && (
            <fieldset>
              <legend>Elige tu plantilla</legend>
              <div className="q-tpl">
                {s.plantillas.map((p) => (
                  <label key={p.id} className={`q-tpl-opt ${d.plantilla === p.id ? "is-on" : ""}`}>
                    <input type="radio" name="plantilla" value={p.id} checked={d.plantilla === p.id} onChange={set("plantilla")} />
                    <span className="q-swatch" style={{ background: `linear-gradient(135deg, ${p.bg} 50%, ${p.accent} 50%)` }} />
                    <b>{p.name}</b><small>{p.note}</small>
                  </label>
                ))}
              </div>
              {campo(dominioCampo)}
            </fieldset>
          )}
          {paso === pasoRevision && (
            <div>
              <h2 className="q-title">Revisión</h2>
              <ul className="q-review">
                {s.pasos.map((p, i) => (
                  <li key={p.title} className={listo(i) ? "is-done" : ""}>
                    <b>{listo(i) ? "✓" : "•"} {p.title}</b>
                    {!listo(i) && <span> Falta: {faltan[i].join(", ")}</span>}
                  </li>
                ))}
              </ul>
              <h3 className="q-sub">Lo que sigue después de enviar</h3>
              <ul className="q-next">
                {(s.siguiente ?? siguiente).map((x) => <li key={x.quien}><b>{x.quien}</b>: {x.que}</li>)}
              </ul>
              {enviado ? (
                <p className="q-ok" role="status">
                  {sl.formEndpoint ? "Recibimos tus datos. Te contactamos para el siguiente paso." : "Prototipo: tus respuestas se guardaron solo en este navegador; todavía no se envían."}
                </p>
              ) : (
                <>
                  <p className="q-legal">Al enviar aceptas el <a href="/aviso-de-privacidad/" target="_blank">aviso de privacidad</a>.</p>
                  <label className="q-trampa" aria-hidden="true">No llenar<input tabIndex={-1} autoComplete="off" value={trampa} onChange={(e) => setTrampa(e.target.value)} /></label>
                  <button type="button" className="sl-btn sl-btn-primary" disabled={avance < 100 || enviando} onClick={enviar}>{enviando ? "Enviando…" : "Enviar mis datos"}</button>
                  {error && <p className="q-alert" role="alert">{error} Escríbenos a <a href={`mailto:${sl.contactEmail}`}>{sl.contactEmail}</a>.</p>}
                </>
              )}
            </div>
          )}
        </div>

        <div className="q-nav">
          <button type="button" className="sl-btn sl-btn-ghost" disabled={paso === 0} onClick={() => setPaso((p) => p - 1)}>Atrás</button>
          {paso < titulos.length - 1 && <button type="button" className="sl-btn sl-btn-primary" onClick={() => setPaso((p) => p + 1)}>Siguiente</button>}
        </div>
      </div>
      <aside className="q-preview">
        <p className="sl-label">{id === "locaciones" ? "Así se ve tu locación" : "Así se ve tu página"}</p>
        <Preview id={id} d={d} />
      </aside>
    </div>
  );
}
