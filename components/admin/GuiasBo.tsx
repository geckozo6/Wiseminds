"use client";

import { useEffect, useState } from "react";

type Sug = { id: number; tema: string; tipo: string; donde: string; credito: string; detalle: string; escribe: boolean; contacto: string; correo: string; nombre: string; estado: string; nota: string; creado: string };
const TIPOS: Record<string, string> = { lugar: "Lugar o ciudad", permisos: "Permisos y trámites", tecnica: "Técnica", temporada: "Temporada o evento", equipo: "Equipo", otro: "Otro" };
const api = (init?: RequestInit) => fetch("/api/admin/guias.php", { credentials: "same-origin", ...init });

// Temas que la gente sugiere para la sección de guías. Las aceptadas se escriben y publican a mano (en lib/guias o como página).
export default function GuiasBo() {
  const [d, setD] = useState<{ estados: string[]; sugerencias: Sug[] } | null>(null);
  const [filtro, setFiltro] = useState("nueva");
  useEffect(() => { api().then((r) => r.json()).then(setD).catch(() => setD({ estados: [], sugerencias: [] })); }, []);
  if (!d) return <p className="sl-muted">Cargando…</p>;
  const cambiar = async (s: Sug, estado: string) => {
    const nota = prompt("Nota interna (opcional)", s.nota);
    if (nota === null) return;
    const r = await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: s.id, estado, nota }) });
    if (r.ok) setD(await r.json());
  };
  const lista = d.sugerencias.filter((s) => !filtro || s.estado === filtro);
  return (
    <div>
      <p className="sl-muted">Temas sugeridos desde <a href="/fotografos/guias/" target="_blank" rel="noopener">/fotografos/guias/</a>. «Quiere escribirla» = la persona se ofreció a armar el borrador. «sospechosa» = traía varios enlaces o repetía un tema reciente; revísalas de vez en cuando.</p>
      <div className="bo-filtros">
        <button className={!filtro ? "is-on" : ""} onClick={() => setFiltro("")}>Todas <b>{d.sugerencias.length}</b></button>
        {d.estados.map((e) => <button key={e} className={filtro === e ? "is-on" : ""} onClick={() => setFiltro(e)}>{e} <b>{d.sugerencias.filter((s) => s.estado === e).length}</b></button>)}
      </div>
      <table className="bo-tabla">
        <thead><tr><th>Tema</th><th>Quién</th><th>Estado</th><th></th></tr></thead>
        <tbody>
          {lista.map((s) => (
            <tr key={s.id}>
              <td><b>{s.tema}</b><small>{[TIPOS[s.tipo] ?? s.tipo, s.donde].filter(Boolean).join(" · ")}</small>{s.detalle && <small>{s.detalle}</small>}{s.nota && <small>Nota: {s.nota}</small>}</td>
              <td>{s.credito || s.nombre || s.correo || s.contacto || "Anónimo"}<small>{[s.correo, s.contacto].filter(Boolean).join(" · ")}{s.escribe ? " · Quiere escribirla" : ""}</small><small>{new Date(s.creado.replace(" ", "T")).toLocaleDateString("es-MX", { day: "numeric", month: "short" })}</small></td>
              <td><span className="bo-estado">{s.estado}</span></td>
              <td className="bo-acciones">
                <select value="" onChange={(e) => e.target.value && cambiar(s, e.target.value)}>
                  <option value="">Mover a…</option>
                  {d.estados.filter((e) => e !== s.estado).map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </td>
            </tr>
          ))}
          {lista.length === 0 && <tr><td colSpan={4} className="sl-muted">Sin sugerencias aquí.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
