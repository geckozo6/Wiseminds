"use client";

import { useEffect, useState } from "react";

type Sug = { id: number; tema: string; tipo: string; donde: string; credito: string; detalle: string; escribe: boolean; contacto: string; correo: string; nombre: string; estado: string; nota: string; creado: string };
const TIPOS: Record<string, string> = { lugar: "Lugar o ciudad", permisos: "Permisos y trámites", tecnica: "Técnica", temporada: "Temporada o evento", equipo: "Equipo", otro: "Otro" };
const api = (init?: RequestInit) => fetch("/api/admin/guias.php", { credentials: "same-origin", ...init });

type T = { id: number; seccion: string; titulo: string; texto: string; href: string; foto: string; lugar: string; pronto: boolean; visible: boolean };
type C = { tarjetas: T[]; textos: Record<string, string> };
const SECCIONES: [string, string][] = [["rutas", "Rutas"], ["ciudades", "Lugares por ciudad"], ["sesiones", "Por tipo de sesión"], ["luz", "Luz y cielo"], ["antes", "Antes de salir"], ["pronto", "En preparación"]];
const contenido = (body?: object) => fetch("/api/admin/guias-contenido.php", { credentials: "same-origin", ...(body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) }).then((r) => r.json()).catch(() => null);

// Guías: lo que se ve en la página (tarjetas por sección y textos editados) y los temas que sugiere la gente.
export default function GuiasBo() {
  const [vista, setVista] = useState<"contenido" | "sugerencias">("contenido");
  return (
    <div>
      <div className="bo-filtros">
        <button className={vista === "contenido" ? "is-on" : ""} onClick={() => setVista("contenido")}>Contenido de la página</button>
        <button className={vista === "sugerencias" ? "is-on" : ""} onClick={() => setVista("sugerencias")}>Temas sugeridos</button>
      </div>
      {vista === "contenido" ? <Contenido /> : <Sugerencias />}
    </div>
  );
}

function Contenido() {
  const [c, setC] = useState<C | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { contenido().then((j) => setC(j?.ok ? j : { tarjetas: [], textos: {} })); }, []);
  if (!c) return <p className="sl-muted">Cargando…</p>;
  const hacer = async (body: object, ok: string) => { const j = await contenido(body); if (j?.ok) { setC(j); setMsg(ok); } else setMsg("No se pudo."); };
  const guardar = (t: T, cambio: Partial<T>) => { const x = { ...t, ...cambio }; return hacer({ accion: "guardar", id: t.id, titulo: x.titulo, texto: x.texto, href: x.href, lugar: x.lugar, pronto: x.pronto ? 1 : 0, visible: x.visible ? 1 : 0 }, "Guardado ✓"); };
  const mover = (sec: string, lista: T[], i: number, d: number) => { const n = [...lista]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); hacer({ accion: "ordenar", seccion: sec, ids: n.map((t) => t.id) }, "Orden guardado ✓"); };
  const textos = Object.entries(c.textos);
  return (
    <div>
      <p className="sl-muted">Las tarjetas de <a href="/fotografos/guias/" target="_blank" rel="noopener">/fotografos/guias/</a>. Lo más cómodo es editarlas en la página (entrando como admin ves los botones en cada tarjeta: textos, foto, ocultar, arrastrar para ordenar). Aquí, el resumen y lo rápido. {msg && <b role="status">{msg}</b>}</p>
      {SECCIONES.map(([sec, nombre]) => {
        const lista = c.tarjetas.filter((t) => t.seccion === sec);
        return (
          <section key={sec} style={{ margin: "18px 0" }}>
            <h3 style={{ margin: "0 0 8px" }}>{nombre} <small className="sl-muted">({lista.filter((t) => t.visible).length} visibles de {lista.length})</small></h3>
            <table className="bo-tabla">
              <tbody>
                {lista.map((t, i) => (
                  <tr key={t.id} style={{ opacity: t.visible ? 1 : .55 }}>
                    <td style={{ width: 84 }}>{t.foto ? <img src={t.foto} alt="" style={{ width: 72, height: 54, objectFit: "cover", borderRadius: 6 }} /> : "—"}</td>
                    <td><b>{t.titulo}</b>{t.pronto && <small> · En preparación</small>}<small>{t.texto}</small>{t.href && <small>{t.href}</small>}</td>
                    <td className="bo-acciones">
                      <button disabled={i === 0} onClick={() => mover(sec, lista, i, -1)}>↑</button>
                      <button disabled={i === lista.length - 1} onClick={() => mover(sec, lista, i, 1)}>↓</button>
                      <button onClick={() => guardar(t, { visible: !t.visible })}>{t.visible ? "Ocultar" : "Mostrar"}</button>
                      <button onClick={() => { const v = prompt("Título", t.titulo); if (v) guardar(t, { titulo: v }); }}>Título</button>
                      <button onClick={() => { const v = prompt("Texto", t.texto); if (v !== null) guardar(t, { texto: v }); }}>Texto</button>
                      <button onClick={() => confirm(`¿Borrar «${t.titulo}»?`) && hacer({ accion: "borrar", id: t.id }, "Borrada")}>Borrar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button className="sl-btn" onClick={() => hacer({ accion: "alta", seccion: sec }, "Tarjeta nueva (oculta): edítala en la página.")}>+ Agregar tarjeta</button>
          </section>
        );
      })}
      <h3>Textos editados en las guías <small className="sl-muted">(intro y consejos de cada tipo de sesión, etc.)</small></h3>
      {textos.length === 0 ? <p className="sl-muted">Ninguno: todas las guías usan su texto original. Edítalos entrando a cada guía como admin (el texto se marca con línea punteada).</p> : (
        <table className="bo-tabla"><tbody>{textos.map(([k, v]) => (
          <tr key={k}><td><b>{k}</b><small>{v}</small></td><td className="bo-acciones"><button onClick={() => hacer({ accion: "texto", clave: k, valor: "" }, "Volvió al original ✓")}>Volver al original</button></td></tr>
        ))}</tbody></table>
      )}
    </div>
  );
}

// Temas que la gente sugiere para la sección de guías. Las aceptadas se escriben y publican a mano (en lib/guias o como página).
function Sugerencias() {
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
