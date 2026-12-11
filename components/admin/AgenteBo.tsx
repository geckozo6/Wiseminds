"use client";
// Ajustes › Revisor automático: el agente que revisa las propuestas para completar spots (cron cada hora).
// Aquí se prende/apaga, se elige modelo, cuántos spots por corrida y criterios extra. La llave nunca se muestra: solo se reemplaza.
import { useEffect, useState } from "react";

type Corrida = { fecha: string; manual?: boolean; modelo?: string; revisados?: number; errores?: string[]; tokens?: number };
type E = {
  activo: boolean; modelo: string; tope: number; criterios: string; corridas: Corrida[]; modelos: Record<string, string>; pendientes: number; puedeLlave: boolean; cron: boolean;
  llave: { hay: boolean; origen: string; fin: string; cambiada: string; por: string };
};
const api = (b?: object) => fetch("/api/admin/agente.php", b ? { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) } : { credentials: "same-origin" }).then((r) => r.json()).catch(() => null);
const ERR: Record<string, string> = {
  formato: "Eso no parece una llave de Anthropic (empieza con sk-ant-).", rechazada: "Anthropic rechazó esa llave. Revisa que esté activa.",
  sin_verificar: "No se pudo verificar la llave ahora. Intenta en un rato.", dueno: "Solo los dueños pueden cambiar la llave.", muchas: "Ya lo corriste varias veces esta hora.", guardar: "No se pudo guardar en el servidor.",
};

export default function AgenteBo() {
  const [e, setE] = useState<E | null>(null);
  const [f, setF] = useState({ activo: true, modelo: "", tope: 25, criterios: "" });
  const [llave, setLlave] = useState("");
  const [msg, setMsg] = useState({ donde: "", t: "", mal: false });
  const [ocupado, setOcupado] = useState("");

  const tomar = (j: E | null) => { if (!j?.modelos) return; setE(j); setF({ activo: j.activo, modelo: j.modelo, tope: j.tope, criterios: j.criterios }); };
  useEffect(() => { api().then(tomar); }, []);
  const hacer = async (que: string, b: object, ok: string) => {
    const donde = que === "llave" || que === "quitar" ? "llave" : "form";
    setOcupado(que); setMsg({ donde, t: "", mal: false });
    const j = await api(b);
    setOcupado("");
    if (j?.ok && j.modelos) { tomar(j); setMsg({ donde, t: ok, mal: false }); }
    else if (j?.ok) { setMsg({ donde, t: ok, mal: false }); api().then(tomar); }
    else setMsg({ donde, t: ERR[j?.error] ?? "Algo falló. Intenta de nuevo.", mal: true });
  };

  if (!e) return <p className="bo-vacio">Cargando…</p>;
  const cambios = f.activo !== e.activo || f.modelo !== e.modelo || f.tope !== e.tope || f.criterios !== e.criterios;
  return (
    <section className="bo-ag">
      <header className="bo-dest-cab">
        <div>
          <p>Revisa las propuestas que mandan los miembros para completar spots: compara con lo que ya hay, descarta lo dudoso y te deja una recomendación. <b>No publica nada</b>: tú apruebas en «Completar spots». Corre cada hora.</p>
        </div>
        <span className={`bo-dest-estado${e.activo ? " is-on" : ""}`}>{e.activo ? "● Encendido" : "○ Apagado"}</span>
      </header>

      <div className="bo-ag-kpis">
        <div className="sl-card"><small>Por revisar ahora</small><b>{e.pendientes}</b></div>
        <div className="sl-card"><small>Última corrida</small><b>{e.corridas[0]?.fecha ?? "—"}</b></div>
        <div className="sl-card"><small>Llave</small><b>{e.llave.hay ? `••••${e.llave.fin}` : "Sin llave"}</b></div>
      </div>

      <div className="bo-ag-grid">
        <div className="sl-card bo-ag-form">
          <h3>Cómo trabaja</h3>
          <label className="bo-ag-sw"><input type="checkbox" checked={f.activo} onChange={(x) => setF({ ...f, activo: x.target.checked })} /> Revisar solo cada hora</label>
          <label>Modelo
            <select value={f.modelo} onChange={(x) => setF({ ...f, modelo: x.target.value })}>{Object.entries(e.modelos).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <label>Spots por corrida (máximo 50)
            <input type="number" min={1} max={50} value={f.tope} onChange={(x) => setF({ ...f, tope: Math.max(1, Math.min(50, +x.target.value || 1)) })} />
          </label>
          <label>Criterios extra (opcional)
            <textarea rows={5} maxLength={2000} value={f.criterios} placeholder="Ej.: sé más estricto con horarios; si no hay fuente, recomienda rechazar." onChange={(x) => setF({ ...f, criterios: x.target.value })} />
            <small className="bo-ag-nota">Se suman a las reglas base, no las reemplazan: nunca inventa datos ni publica solo. {f.criterios.length}/2000</small>
          </label>
          <div className="bo-ag-acc">
            <button className="sl-btn" disabled={!cambios || !!ocupado} onClick={() => hacer("guardar", { accion: "guardar", ...f }, "Guardado.")}>{ocupado === "guardar" ? "Guardando…" : "Guardar"}</button>
            <button className="sl-btn sl-btn-ghost" disabled={!!ocupado || !e.llave.hay || e.pendientes === 0} onClick={() => hacer("correr", { accion: "correr" }, "Listo: ya revisó lo pendiente.")}>{ocupado === "correr" ? "Revisando…" : "Revisar ahora"}</button>
          </div>
          {cambios && <p className="bo-ag-nota">Tienes cambios sin guardar.</p>}
          {msg.donde === "form" && msg.t && <p className={msg.mal ? "bo-dest-mal" : "bo-dest-msg"} role="status">{msg.t}</p>}
        </div>

        <div className="sl-card bo-ag-form">
          <h3>Llave de Anthropic</h3>
          <p className="bo-ag-nota">
            {e.llave.hay ? <>En uso: <b>••••{e.llave.fin}</b> · {e.llave.origen === "back" ? "puesta desde aquí" : "la del archivo del servidor"}{e.llave.cambiada && <> · cambió {e.llave.cambiada}{e.llave.por && ` (${e.llave.por})`}</>}</> : "No hay llave: el revisor no puede correr."}
          </p>
          {e.puedeLlave ? <>
            <label>Nueva llave
              <input type="password" autoComplete="off" spellCheck={false} value={llave} placeholder="sk-ant-…" onChange={(x) => setLlave(x.target.value.trim())} />
            </label>
            <p className="bo-ag-nota">La probamos antes de guardarla. Nunca se vuelve a mostrar y se avisa por correo a los dueños.</p>
            <div className="bo-ag-acc">
              <button className="sl-btn" disabled={!llave || !!ocupado} onClick={async () => { await hacer("llave", { accion: "llave", llave }, "Llave cambiada."); setLlave(""); }}>{ocupado === "llave" ? "Probando…" : "Probar y guardar"}</button>
              {e.llave.origen === "back" && <button className="bo-link bo-dest-borrar" disabled={!!ocupado} onClick={() => confirm("¿Quitar la llave puesta aquí? Se usará la del archivo del servidor, si hay.") && hacer("quitar", { accion: "quitar_llave" }, "Llave quitada.")}>Quitar llave</button>}
            </div>
            {msg.donde === "llave" && msg.t && <p className={msg.mal ? "bo-dest-mal" : "bo-dest-msg"} role="status">{msg.t}</p>}
          </> : <p className="bo-ag-nota">Solo los dueños pueden cambiarla.</p>}
        </div>
      </div>

      <div className="sl-card bo-ag-log">
        <h3>Últimas corridas</h3>
        {e.corridas.length === 0 ? <p className="bo-ag-nota">Todavía no corre.{!e.cron && " Falta configurar el cron en el servidor."}</p> :
          <table className="bo-exp-tabla"><thead><tr><th>Fecha</th><th>Cómo</th><th>Modelo</th><th>Revisados</th><th>Tokens</th><th>Errores</th></tr></thead>
            <tbody>{e.corridas.map((c, i) => <tr key={i}><td>{c.fecha}</td><td>{c.manual ? "A mano" : "Cron"}</td><td>{e.modelos[c.modelo ?? ""]?.split(" (")[0] ?? c.modelo}</td><td>{c.revisados ?? 0}</td><td>{(c.tokens ?? 0).toLocaleString("es-MX")}</td><td className={c.errores?.length ? "is-mal" : ""}>{c.errores?.length ? c.errores.join(" · ") : "—"}</td></tr>)}</tbody></table>}
      </div>
    </section>
  );
}
