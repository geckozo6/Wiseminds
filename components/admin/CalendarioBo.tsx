"use client";
// Eventos del calendario que propone la comunidad. Se corrigen aquí y se publican; los publicados salen en /fotografos/calendario-fotografico/.
import { useEffect, useState } from "react";
import { meses } from "@/lib/guias";

type Ev = { id: number; nombre: string; tipo: string; mes: number; hasta: number; cuando: string; donde: string; detalle: string; enlace: string; credito: string; contacto: string; correo: string; estado: string; nota: string; creado: string };
const api = (init?: RequestInit) => fetch("/api/admin/calendario.php", { credentials: "same-origin", ...init });

export default function CalendarioBo() {
  const [d, setD] = useState<{ estados: string[]; eventos: Ev[] } | null>(null);
  const [filtro, setFiltro] = useState("pendiente");
  const [edita, setEdita] = useState<Ev | null>(null);
  useEffect(() => { api().then((r) => r.json()).then(setD).catch(() => setD({ estados: [], eventos: [] })); }, []);
  if (!d) return <p className="sl-muted">Cargando…</p>;
  const guardar = async (e: Ev) => {
    const r = await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(e) });
    if (r.ok) { setD(await r.json()); setEdita(null); } else alert("No se pudo guardar.");
  };
  const lista = d.eventos.filter((e) => !filtro || e.estado === filtro);
  const c = (k: keyof Ev) => (x: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => edita && setEdita({ ...edita, [k]: k === "mes" || k === "hasta" ? Number(x.target.value) : x.target.value });
  return (
    <div>
      <p className="sl-muted">Eventos propuestos desde el <a href="/fotografos/calendario-fotografico/" target="_blank" rel="noopener">calendario fotográfico</a>. Corrige lo que haga falta y publícalo; «sospechoso» = traía varios enlaces o repetía un evento reciente.</p>
      <div className="bo-filtros">
        <button className={!filtro ? "is-on" : ""} onClick={() => setFiltro("")}>Todos <b>{d.eventos.length}</b></button>
        {d.estados.map((e) => <button key={e} className={filtro === e ? "is-on" : ""} onClick={() => setFiltro(e)}>{e} <b>{d.eventos.filter((x) => x.estado === e).length}</b></button>)}
      </div>
      {edita && (
        <form className="bo-form-evento" onSubmit={(x) => { x.preventDefault(); guardar(edita); }}>
          <label>Nombre<input value={edita.nombre} onChange={c("nombre")} /></label>
          <label>Tipo<select value={edita.tipo} onChange={c("tipo")}>{["fiesta", "naturaleza", "cielo", "otro"].map((t) => <option key={t}>{t}</option>)}</select></label>
          <label>Mes<select value={edita.mes} onChange={c("mes")}>{meses.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
          <label>Hasta<select value={edita.hasta} onChange={c("hasta")}><option value={0}>Solo ese mes</option>{meses.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
          <label>Cuándo<input value={edita.cuando} onChange={c("cuando")} /></label>
          <label>Dónde<input value={edita.donde} onChange={c("donde")} /></label>
          <label className="bo-ancho">Detalle<textarea rows={3} value={edita.detalle} onChange={c("detalle")} /></label>
          <label>Enlace<input value={edita.enlace} onChange={c("enlace")} /></label>
          <label>Crédito<input value={edita.credito} onChange={c("credito")} /></label>
          <label>Estado<select value={edita.estado} onChange={c("estado")}>{d.estados.map((e) => <option key={e}>{e}</option>)}</select></label>
          <label>Nota interna<input value={edita.nota} onChange={c("nota")} /></label>
          <div className="bo-ancho"><button type="submit" className="bo-btn">Guardar</button> <button type="button" onClick={() => setEdita(null)}>Cancelar</button></div>
        </form>
      )}
      <table className="bo-tabla">
        <thead><tr><th>Evento</th><th>Cuándo y dónde</th><th>Quién</th><th>Estado</th><th></th></tr></thead>
        <tbody>
          {lista.map((e) => (
            <tr key={e.id}>
              <td><b>{e.nombre}</b><small>{e.tipo}</small>{e.detalle && <small>{e.detalle}</small>}{e.enlace && <small><a href={e.enlace} target="_blank" rel="nofollow noopener">{e.enlace}</a></small>}{e.nota && <small>Nota: {e.nota}</small>}</td>
              <td>{meses[e.mes - 1]}{e.hasta ? ` a ${meses[e.hasta - 1]}` : ""}<small>{e.cuando}</small><small>{e.donde}</small></td>
              <td>{e.credito || e.correo || "Anónimo"}<small>{[e.correo, e.contacto].filter(Boolean).join(" · ")}</small><small>{new Date(e.creado.replace(" ", "T")).toLocaleDateString("es-MX", { day: "numeric", month: "short" })}</small></td>
              <td><span className="bo-estado">{e.estado}</span></td>
              <td className="bo-acciones">
                {e.estado !== "publicado" && <button onClick={() => guardar({ ...e, estado: "publicado" })}>Publicar</button>}
                {e.estado !== "descartado" && <button onClick={() => guardar({ ...e, estado: "descartado" })}>Descartar</button>}
                <button onClick={() => { setEdita(e); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Editar</button>
              </td>
            </tr>
          ))}
          {lista.length === 0 && <tr><td colSpan={5} className="sl-muted">Nada aquí.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
