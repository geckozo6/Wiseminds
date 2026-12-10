"use client";
// Backoffice: completar spots. Arriba, lo que la comunidad propuso para llenar spots incompletos, con la sugerencia del
// revisor automático ya redactada: se corrige si hace falta y se aprueba con un clic. Abajo, grupos de spots para mandar
// por link a quien quiera ayudar (personales o abiertos) y su avance.
import { useEffect, useMemo, useState } from "react";
import { accesos, luces } from "@/lib/spots";

type Campos = { descripcion: string; acceso: string; costo: string; luz: string };
type Prop = Campos & { id: number; autor: string; correo: string; grupo: string; fecha: string };
type Revision = {
  error?: string; resumen?: string; modelo?: string; dudas?: string[];
  calificaciones?: { id: number; valor: number; spam: boolean; problemas: string[] }[];
  sugerida?: Campos; origen?: { campo: string; ids: number[] }[];
};
type Caso = { spot: { id: number; slug: string; nombre: string; lugar: string; fotos: number; fotosPendientes: number }; actual: Campos;
  comunidad: Record<string, { valor: string; votos: number; total: number }>; propuestas: Prop[]; revision: Revision | null; revisado: string };
type Grupo = { codigo: string; nombre: string; para: string; mensaje: string; n: number; completos: number; aportes: number; creado: string };
type Inc = { id: number; nombre: string; ciudad: string; entidad: string; faltan: string[] };

const CAMPOS: [keyof Campos, string][] = [["descripcion", "Tips"], ["acceso", "Acceso"], ["costo", "Costo"], ["luz", "Mejor luz"]];
const texto = (k: keyof Campos, v: string) => (k === "acceso" ? accesos[v] : k === "luz" ? luces[v] : v) || v || "—";
const api = (init?: RequestInit) => fetch("/api/admin/completar.php", { credentials: "same-origin", ...init }).then((r) => r.json());
const post = (body: object) => api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export default function CompletarBo() {
  const [d, setD] = useState<{ porAprobar: Caso[]; grupos: Grupo[] } | null>(null);
  const cargar = () => api().then((j) => setD(j.ok ? j : { porAprobar: [], grupos: [] })).catch(() => setD({ porAprobar: [], grupos: [] }));
  useEffect(() => { cargar(); }, []);
  if (!d) return <p className="sl-muted">Cargando…</p>;
  return (
    <div className="bo-completar">
      <h2 className="bo-subtitulo">Por aprobar <span className="bo-num">{d.porAprobar.length}</span></h2>
      <p className="sl-muted">Nada se publica sin tu clic. El revisor automático pasa cada 2 días: califica, marca spam y deja una versión combinada (marcada «sugerida»). Corrígela si hace falta.</p>
      {!d.porAprobar.length && <p className="sl-muted">No hay propuestas pendientes.</p>}
      {d.porAprobar.map((c) => <CasoBo key={c.spot.id} c={c} listo={cargar} />)}
      <Grupos grupos={d.grupos} listo={cargar} />
    </div>
  );
}

function CasoBo({ c, listo }: { c: Caso; listo: () => void }) {
  const r = c.revision;
  const cal = (id: number) => r?.calificaciones?.find((x) => x.id === id);
  // Punto de partida: la sugerencia del revisor; si no ha pasado, lo primero que trae cada propuesta.
  const base: Campos = r?.sugerida ?? (Object.fromEntries(CAMPOS.map(([k]) => [k, c.propuestas.find((p) => p[k])?.[k] ?? ""])) as Campos);
  const [f, setF] = useState<Campos>(base);
  const [incluye, setIncluye] = useState<number[]>(c.propuestas.filter((p) => !cal(p.id)?.spam).map((p) => p.id));
  const mejor = [...c.propuestas].sort((a, b) => (cal(b.id)?.valor ?? 0) - (cal(a.id)?.valor ?? 0))[0];
  const [credito, setCredito] = useState(mejor?.id ?? 0);
  const [msg, setMsg] = useState("");

  const aprobar = async () => {
    if (f.descripcion && f.descripcion.trim().length < 40) return setMsg("Los tips necesitan al menos 40 caracteres.");
    const j = await post({ accion: "aprobar", spot: c.spot.id, datos: f, incluye, credito });
    if (!j.ok) return setMsg(`No se pudo: ${j.error}`);
    listo();
  };
  const rechazar = async (p: Prop) => {
    const motivo = prompt(`¿Por qué no se publica lo de ${p.autor}? (se le manda por correo; vacío = no se le avisa)`);
    if (motivo === null) return;
    const j = await post({ accion: "rechazar", id: p.id, motivo });
    if (!j.ok) return setMsg(`No se pudo: ${j.error}`);
    listo();
  };

  return (
    <article className="bo-caso">
      <header>
        <h3><a href={`/fotografos/spots/${c.spot.slug}/`} target="_blank" rel="noopener">{c.spot.nombre}</a></h3>
        <p className="sl-muted">{c.spot.lugar} · {c.spot.fotos} fotos publicadas{c.spot.fotosPendientes ? ` · ${c.spot.fotosPendientes} fotos por aprobar en la pestaña Spots` : ""}</p>
      </header>
      {r && (r.error ? <p className="bo-rev bo-rev-error">El revisor no pudo con este spot: {r.error}</p> : (
        <div className="bo-rev">
          <p><b>Revisor</b> ({c.revisado}): {r.resumen}</p>
          {!!r.dudas?.length && <ul>{r.dudas.map((x, i) => <li key={i}>{x}</li>)}</ul>}
        </div>
      ))}
      <div className="bo-tabla-wrap">
        <table className="bo-tabla bo-comparar">
          <thead><tr><th></th><th>Hoy</th>{c.propuestas.map((p) => {
            const k = cal(p.id);
            return <th key={p.id}>{p.autor || p.correo}<small>{p.fecha}{p.grupo && ` · grupo ${p.grupo}`}</small>
              {k && <small className={k.spam ? "bo-mal" : ""}>{k.spam ? "Spam" : `${"★".repeat(Math.max(0, Math.min(5, k.valor)))}`}</small>}</th>;
          })}</tr></thead>
          <tbody>
            {CAMPOS.map(([k, t]) => (
              <tr key={k}><th>{t}</th><td>{texto(k, c.actual[k])}{k === "acceso" && c.comunidad.acceso && <small>Votos: {texto("acceso", c.comunidad.acceso.valor)} ({c.comunidad.acceso.votos}/{c.comunidad.acceso.total})</small>}</td>
                {c.propuestas.map((p) => <td key={p.id}>{texto(k, p[k])}</td>)}</tr>
            ))}
            <tr><th>Problemas</th><td></td>{c.propuestas.map((p) => <td key={p.id}>{cal(p.id)?.problemas?.join("; ") || "—"}</td>)}</tr>
            <tr><th></th><td></td>{c.propuestas.map((p) => (
              <td key={p.id}>
                <label className="bo-check"><input type="checkbox" checked={incluye.includes(p.id)} onChange={(e) => setIncluye(e.target.checked ? [...incluye, p.id] : incluye.filter((x) => x !== p.id))} /> Usé su aporte</label>
                <label className="bo-check"><input type="radio" name={`cred-${c.spot.id}`} checked={credito === p.id} onChange={() => setCredito(p.id)} /> Crédito en la ficha</label>
                <button type="button" className="sl-btn sl-btn-ghost" onClick={() => rechazar(p)}>Rechazar</button>
              </td>
            ))}</tr>
          </tbody>
        </table>
      </div>
      <div className="bo-final">
        <p><b>Lo que se publica</b>{r?.sugerida && " (sugerida por el revisor; edítala si hace falta)"}</p>
        <textarea rows={4} value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} placeholder="Tips (vacío = deja los actuales)" />
        <div className="bo-final-fila">
          <select value={f.acceso} onChange={(e) => setF({ ...f, acceso: e.target.value })}><option value="">Acceso: sin cambio</option>{Object.entries(accesos).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <input value={f.costo} onChange={(e) => setF({ ...f, costo: e.target.value })} placeholder="Costo (vacío = sin cambio)" />
          <select value={f.luz} onChange={(e) => setF({ ...f, luz: e.target.value })}><option value="">Luz: sin cambio</option>{Object.entries(luces).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </div>
        <button type="button" className="sl-btn" onClick={aprobar}>Aprobar y publicar</button>
        {msg && <p className="sl-muted" role="status">{msg}</p>}
      </div>
    </article>
  );
}

function Grupos({ grupos, listo }: { grupos: Grupo[]; listo: () => void }) {
  const [inc, setInc] = useState<Inc[]>([]);
  const [abierto, setAbierto] = useState(false);
  const [f, setF] = useState({ nombre: "", para: "", mensaje: "" });
  const [sel, setSel] = useState<number[]>([]);
  const [buscar, setBuscar] = useState("");
  const [entidad, setEntidad] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => { if (abierto && !inc.length) fetch("/api/completar.php").then((r) => r.json()).then((j) => setInc(j.spots ?? [])).catch(() => {}); }, [abierto, inc.length]);
  const entidades = useMemo(() => [...new Set(inc.map((s) => s.entidad).filter(Boolean))].sort(), [inc]);
  const t = buscar.trim().toLowerCase();
  const visibles = inc.filter((s) => (!entidad || s.entidad === entidad) && (!t || `${s.nombre} ${s.ciudad}`.toLowerCase().includes(t)));
  const url = (g: string) => `${location.origin}/fotografos/spots/completar/?g=${g}`;

  const crear = async () => {
    const j = await post({ accion: "grupo_crear", ...f, spots: sel });
    if (!j.ok) return setMsg(j.error === "nombre" ? "Ponle nombre al grupo." : j.error === "spots" ? "Elige al menos un spot (máximo 80)." : `No se pudo: ${j.error}`);
    navigator.clipboard?.writeText(url(j.codigo)).catch(() => {});
    setMsg(`Listo. Link copiado: ${url(j.codigo)}`);
    setF({ nombre: "", para: "", mensaje: "" }); setSel([]); setAbierto(false); listo();
  };
  const quitar = async (g: Grupo) => { if (confirm(`¿Desactivar «${g.nombre}»? El link deja de funcionar.`)) { await post({ accion: "grupo_quitar", codigo: g.codigo }); listo(); } };

  return (
    <section>
      <h2 className="bo-subtitulo">Grupos para invitar <span className="bo-num">{grupos.length}</span></h2>
      <p className="sl-muted">Elige spots y manda el link a alguien («Laura, ¿me ayudas con estos de Oaxaca?») o publícalo abierto. Ve su avance aquí. Todos los incompletos están siempre en <a href="/fotografos/spots/completar/" target="_blank" rel="noopener">/fotografos/spots/completar/</a>.</p>
      {msg && <p className="sl-muted" role="status">{msg}</p>}
      {grupos.length > 0 && (
        <table className="bo-tabla">
          <thead><tr><th>Grupo</th><th>Para</th><th>Avance</th><th>Aportes</th><th>Link</th><th></th></tr></thead>
          <tbody>{grupos.map((g) => (
            <tr key={g.codigo}><td>{g.nombre}<small>{g.creado}</small></td><td>{g.para || "Abierto"}</td><td>{g.completos} de {g.n} completos</td><td>{g.aportes}</td>
              <td><button type="button" className="sl-btn sl-btn-ghost" onClick={() => { navigator.clipboard?.writeText(url(g.codigo)); setMsg(`Link copiado: ${url(g.codigo)}`); }}>Copiar link</button></td>
              <td><button type="button" className="sl-btn sl-btn-ghost" onClick={() => quitar(g)}>Desactivar</button></td></tr>
          ))}</tbody>
        </table>
      )}
      {!abierto ? <button type="button" className="sl-btn" onClick={() => setAbierto(true)}>Nuevo grupo</button> : (
        <div className="bo-grupo-form">
          <div className="bo-final-fila">
            <input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Nombre del grupo (ej. Spots de Oaxaca)" maxLength={90} />
            <input value={f.para} onChange={(e) => setF({ ...f, para: e.target.value })} placeholder="Para quién (vacío = abierto)" maxLength={90} />
          </div>
          <textarea rows={2} value={f.mensaje} onChange={(e) => setF({ ...f, mensaje: e.target.value })} placeholder="Mensaje que verá al abrir el link (opcional)" maxLength={400} />
          <div className="bo-final-fila">
            <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar spot o ciudad" />
            <select value={entidad} onChange={(e) => setEntidad(e.target.value)}><option value="">Todos los estados</option>{entidades.map((x) => <option key={x}>{x}</option>)}</select>
            <button type="button" className="sl-btn sl-btn-ghost" onClick={() => setSel([...new Set([...sel, ...visibles.map((s) => s.id)])].slice(0, 80))}>Agregar los {Math.min(visibles.length, 80)} visibles</button>
          </div>
          <ul className="bo-elegir">
            {visibles.slice(0, 200).map((s) => (
              <li key={s.id}><label className="bo-check"><input type="checkbox" checked={sel.includes(s.id)} onChange={(e) => setSel(e.target.checked ? [...sel, s.id] : sel.filter((x) => x !== s.id))} />
                {s.nombre} <small>{[s.ciudad, s.entidad].filter(Boolean).join(", ")} · falta {s.faltan.join(", ")}</small></label></li>
            ))}
          </ul>
          <p className="sl-muted">{sel.length} spots elegidos</p>
          <div className="bo-final-fila">
            <button type="button" className="sl-btn" onClick={crear}>Crear y copiar link</button>
            <button type="button" className="sl-btn sl-btn-ghost" onClick={() => setAbierto(false)}>Cancelar</button>
          </div>
        </div>
      )}
    </section>
  );
}
