"use client";

import { useEffect, useMemo, useState } from "react";
import { useOrdenArrastre } from "@/components/fx/useOrdenArrastre";
import { reducir } from "@/components/fx/reducir";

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

const ERR: Record<string, string> = { chica: "La foto es muy chica: súbela de al menos 800 px.", tipo: "Usa JPG, PNG o WebP.", href: "La liga debe empezar con / (una página del sitio).", titulo: "Ponle un título." };

// Contenido de la página de guías: una pestaña por sección, las tarjetas como se ven (foto, título, texto) y
// a un lado el editor de la que elijas. Se reordenan arrastrando.
function Contenido() {
  const [c, setC] = useState<C | null>(null);
  const [msg, setMsg] = useState("");
  const [sec, setSec] = useState(SECCIONES[0][0]);
  const [sel, setSel] = useState<number | null>(null);
  const [orden, setOrden] = useState<T[] | null>(null);
  useEffect(() => { contenido().then((j) => setC(j?.ok ? j : { tarjetas: [], textos: {} })); }, []);
  const lista = useMemo(() => (c ? c.tarjetas.filter((t) => t.seccion === sec) : []), [c, sec]);
  const vista = orden ?? lista;
  const { arrastrando, asa } = useOrdenArrastre(
    (de, a) => setOrden((o) => { const n = [...(o ?? lista)]; const [x] = n.splice(de, 1); n.splice(a, 0, x); return n; }),
    () => setOrden((o) => { if (o) hacer({ accion: "ordenar", seccion: sec, ids: o.map((t) => t.id) }, "Orden guardado ✓"); return null; }),
  );
  if (!c) return <p className="sl-muted">Cargando…</p>;
  async function hacer(body: object | FormData, ok: string) {
    const j = body instanceof FormData
      ? await fetch("/api/admin/guias-contenido.php", { method: "POST", credentials: "same-origin", body }).then((r) => r.json()).catch(() => null)
      : await contenido(body);
    if (j?.ok) { setC(j); setMsg(ok); return j as C; } setMsg(ERR[j?.error] ?? "No se pudo."); return null;
  }
  const t = c.tarjetas.find((x) => x.id === sel && x.seccion === sec) ?? null;
  const textos = Object.entries(c.textos);
  const cambiarSec = (k: string) => { setSec(k); setSel(null); setOrden(null); setMsg(""); };

  return (
    <div className="bo-gl">
      <div className="bo-gl-tabs" role="tablist" aria-label="Secciones de la página de guías">
        {SECCIONES.map(([k, nombre]) => {
          const n = c.tarjetas.filter((x) => x.seccion === k);
          return <button key={k} role="tab" aria-selected={sec === k} onClick={() => cambiarSec(k)}>{nombre}<small>{n.filter((x) => x.visible).length}/{n.length}</small></button>;
        })}
        <button role="tab" aria-selected={sec === "textos"} onClick={() => cambiarSec("textos")}>Textos editados<small>{textos.length}</small></button>
        <a className="bo-gl-ver" href={`/fotografos/guias/${sec !== "textos" ? `#${sec === "sesiones" || sec === "ciudades" ? "lugares" : sec}` : ""}`} target="_blank" rel="noopener">Ver en la página ↗</a>
      </div>

      {sec === "textos" ? (
        textos.length === 0 ? <p className="sl-muted">Ninguno: todas las guías usan su texto original. Edítalos entrando a cada guía como admin (el texto editable se marca con línea punteada).</p> : (
          <table className="bo-tabla"><tbody>{textos.map(([k, v]) => (
            <tr key={k}><td><b>{k}</b><small>{v}</small></td><td className="bo-acciones"><button className="sl-btn sl-btn-ghost" onClick={() => hacer({ accion: "texto", clave: k, valor: "" }, "Volvió al original ✓")}>Volver al original</button></td></tr>
          ))}</tbody></table>
        )
      ) : (
        <div className={`bo-gl-cuerpo${t ? " con-editor" : ""}`}>
          <div>
            <p className="bo-gl-ayuda">Arrastra una tarjeta para cambiar su lugar · tócala para editarla. {msg && <b role="status">{msg}</b>}</p>
            <ul className="bo-gl-grid">
              {vista.map((x, i) => (
                <li key={x.id} data-orden={i} className={`${x.visible ? "" : "is-oculta "}${sel === x.id ? "is-sel " : ""}${arrastrando === i ? "is-arrastra" : ""}`} {...asa(i)}
                  onClick={() => setSel(x.id)} onKeyDown={(e) => { if (e.key === "Enter") setSel(x.id); }} tabIndex={0} aria-label={`Editar ${x.titulo}`}>
                  <div className="bo-gl-foto">{x.foto ? <img src={x.foto} alt="" draggable={false} /> : <span>Sin foto</span>}
                    <span className="bo-gl-marcas">{!x.visible && <i>Oculta</i>}{x.pronto && <i>En preparación</i>}</span></div>
                  <b>{x.titulo}</b>
                  <small>{x.texto}</small>
                </li>
              ))}
              <li className="bo-gl-nueva"><button type="button" onClick={async () => { const j = await hacer({ accion: "alta", seccion: sec }, "Tarjeta nueva (oculta): complétala y muéstrala."); if (j) setSel(Math.max(...j.tarjetas.filter((x) => x.seccion === sec).map((x) => x.id))); }}>＋ Agregar tarjeta</button></li>
            </ul>
          </div>
          {t && <EditorTarjeta key={t.id} t={t} cerrar={() => setSel(null)} hacer={hacer} />}
        </div>
      )}
    </div>
  );
}

function EditorTarjeta({ t, cerrar, hacer }: { t: T; cerrar: () => void; hacer: (b: object | FormData, ok: string) => Promise<C | null> }) {
  const [f, setF] = useState(t);
  const cambio = (k: keyof T, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
  const guardar = () => hacer({ accion: "guardar", id: t.id, titulo: f.titulo, texto: f.texto, href: f.href, lugar: f.lugar, pronto: f.pronto ? 1 : 0, visible: f.visible ? 1 : 0 }, "Guardado ✓");
  return (
    <aside className="bo-gl-editor sl-card">
      <button className="bo-cerrar" onClick={cerrar} aria-label="Cerrar">×</button>
      <label className="bo-gl-cambiafoto">
        {t.foto ? <img src={t.foto} alt="" /> : <span>Sin foto</span>}
        <em>Cambiar foto</em>
        <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async (e) => {
          const a = e.target.files?.[0]; if (!a) return;
          const d = new FormData(); d.append("accion", "foto"); d.append("id", String(t.id)); d.append("foto", await reducir(a, 1800).catch(() => a), "foto.jpg");
          await hacer(d, "Foto lista ✓"); e.target.value = "";
        }} />
      </label>
      <label>Título<input value={f.titulo} onChange={(e) => cambio("titulo", e.target.value)} /></label>
      <label>Texto<textarea rows={3} value={f.texto} onChange={(e) => cambio("texto", e.target.value)} /></label>
      <label>Liga (página del sitio)<input value={f.href} placeholder="/fotografos/..." onChange={(e) => cambio("href", e.target.value)} /></label>
      <label>Lugar de la foto (texto alternativo)<input value={f.lugar} onChange={(e) => cambio("lugar", e.target.value)} /></label>
      <label className="bo-check"><input type="checkbox" checked={f.visible} onChange={(e) => cambio("visible", e.target.checked)} /> Visible en la página</label>
      <label className="bo-check"><input type="checkbox" checked={f.pronto} onChange={(e) => cambio("pronto", e.target.checked)} /> En preparación (se ve, sin liga)</label>
      <div className="bo-acciones">
        <button className="sl-btn sl-btn-primary" onClick={guardar}>Guardar</button>
        <button className="sl-btn sl-btn-ghost" onClick={async () => { if (confirm(`¿Borrar «${t.titulo}»?`) && await hacer({ accion: "borrar", id: t.id }, "Borrada")) cerrar(); }}>Borrar</button>
      </div>
    </aside>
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
