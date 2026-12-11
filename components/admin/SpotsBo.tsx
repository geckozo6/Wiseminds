"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { coordsDeLiga, enMexico } from "@/lib/coordsGoogle";
import { accesos, categorias, entidades, luces, type Spot, type SpotFoto } from "@/lib/spots";
import ZonaArchivos from "@/components/fx/ZonaArchivos";
import { reducir } from "@/components/fx/reducir";
import { huella } from "@/lib/huella";
import { km } from "@/lib/horaDorada";
import Encuadre from "@/components/fx/Encuadre";
import SelectorAutor, { type Autoria, type Yo } from "./SelectorAutor";

const Mapa = dynamic(() => import("@/components/fx/Mapa"), { ssr: false });
const api = (ruta: string, init?: RequestInit) => fetch(`/api/admin/${ruta}`, { credentials: "same-origin", ...init });
const post = (body: unknown) => api("spots.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

type FotoSpotBo = SpotFoto & { clienteId?: number | null; credito?: string };
type SpotBo = Spot & { correo: string; google: string; pinAprox?: boolean; clienteId?: number | null; fotos: FotoSpotBo[] };
type FotoBo = SpotFoto & { spot: string };
type Correccion = { id: number; spotId: number; nombre: string | null; lat: number | null; lng: number | null; google: string; nota: string; autor: string; creado: string };
type Datos = { spots: SpotBo[]; fotos: FotoBo[]; correcciones?: Correccion[] };

// Datos y acciones del back de spots (los usan la pestaña Spots y el editor que se abre desde una ruta).
function useSpotsBo() {
  const [d, setD] = useState<Datos | null>(null);
  const cargar = async () => { const r = await api("spots.php").catch(() => null); if (r?.ok) setD(await r.json()); };
  useEffect(() => { cargar(); }, []);
  const subir = async (id: number, autoria: Autoria, archivos: File[]) => {
    const f = new FormData();
    f.append("accion", "subir"); f.append("id", String(id)); f.append("autor", autoria.autor); f.append("credito", autoria.credito);
    for (const a of archivos.slice(0, 12)) { f.append("huella[]", await huella(a)); f.append("fotos[]", await reducir(a, 2000).catch(() => a), "foto.jpg"); }
    const r = await api("spots.php", { method: "POST", body: f }).catch(() => null);
    const j = r ? await r.json().catch(() => null) : null;
    if (j?.ok) { setD(j); if (j.repetidas) alert(`${j.repetidas === 1 ? "Una foto ya estaba" : `${j.repetidas} fotos ya estaban`} en el spot y no se repitió.`); }
    else alert(j?.error === "repetida" ? "Esas fotos ya están en el spot: no se subieron otra vez." : "No se pudieron subir (solo JPG, PNG o WebP).");
  };
  const accion = async (body: Record<string, unknown>) => {
    const r = await post(body).catch(() => null);
    const j = r ? await r.json().catch(() => null) : null;
    if (j?.ok) setD(j); else alert(j?.error === "ubicacion" ? "Primero ponle ubicación (pin en el mapa)." : j?.error === "permiso" ? "Eso solo lo puede hacer un admin." : j?.error === "igual" ? "La dirección ya corresponde al nombre: guarda primero el nombre nuevo." : "No se pudo guardar.");
    return !!j?.ok;
  };
  return { d, setD, subir, accion };
}

// El editor completo de un spot (datos, pin, fotos, firma y estado), para abrirlo desde otra pestaña.
export function EditorSpot({ slug, yo }: { slug: string; yo: Yo }) {
  const { d, subir, accion } = useSpotsBo();
  if (!d) return <p className="sl-muted">Cargando el spot…</p>;
  const s = d.spots.find((x) => x.slug === slug);
  return s ? <Editor s={s} accion={accion} subir={subir} esAdmin={yo.rol === "admin"} /> : <p className="sl-muted">No encontré ese spot.</p>;
}

export default function SpotsBo({ yo }: { yo: Yo }) {
  const esAdmin = yo.rol === "admin";
  const { d, setD, subir, accion } = useSpotsBo();
  const [vista, setVista] = useState<"revisar" | "todos" | "nuevo" | "importar">("revisar");
  const [abierto, setAbierto] = useState<number | null>(null);
  useEffect(() => { if (abierto === null) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(null); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [abierto]);
  // Desde la ficha del spot («Editar este spot en el back») llega ?s=<slug>: se abre solo ese spot.
  const [solo, setSolo] = useState<string | null>(() => (typeof location !== "undefined" ? new URLSearchParams(location.search).get("s") : null));
  const cerrarSolo = () => { setSolo(null); const u = new URL(location.href); u.searchParams.delete("s"); history.replaceState(null, "", u); };
  // Se sigue por id: si se le cambia la dirección (slug) desde el editor, no se pierde.
  const [soloId, setSoloId] = useState<number | null>(null);
  useEffect(() => {
    if (!d || !solo) return;
    const x = d.spots.find((y) => y.id === soloId) ?? d.spots.find((y) => y.slug === solo);
    if (!x) return;
    if (x.id !== soloId) setSoloId(x.id);
    if (x.slug !== solo) { setSolo(x.slug); const u = new URL(location.href); u.searchParams.set("s", x.slug); history.replaceState(null, "", u); }
  }, [d, solo, soloId]);
  if (!d) return <p className="sl-muted">Cargando…</p>;
  const unico = solo ? d.spots.find((x) => x.id === soloId) ?? d.spots.find((x) => x.slug === solo) : null;
  if (solo) return (
    <div>
      <div className="bo-filtros"><button onClick={cerrarSolo}>← Todos los spots</button></div>
      {unico ? <Editor key={unico.id} s={unico} accion={accion} subir={subir} esAdmin={esAdmin} /> : <p className="sl-muted">No encontré ese spot.</p>}
    </div>
  );
  const correcciones = d.correcciones ?? [];
  const pendientes = d.spots.filter((s) => s.estado === "pendiente" || s.borrarPedido || (s.reportes ?? 0) > 0);

  return (
    <div>
      <div className="bo-filtros">
        <button className={vista === "revisar" ? "is-on" : ""} onClick={() => setVista("revisar")}>Por revisar <b>{pendientes.length + d.fotos.length + correcciones.length}</b></button>
        <button className={vista === "todos" ? "is-on" : ""} onClick={() => setVista("todos")}>Todos <b>{d.spots.length}</b></button>
        <button className={vista === "nuevo" ? "is-on" : ""} onClick={() => setVista("nuevo")}>+ Nuevo spot</button>
        {esAdmin && <button className={vista === "importar" ? "is-on" : ""} onClick={() => setVista("importar")}>Importar lista de Google</button>}
      </div>
      {vista === "nuevo" && <NuevoSpot alTerminar={(j, id) => { setD(j); setVista("todos"); setAbierto(id); }} />}
      {vista === "importar" && esAdmin && <Importar existentes={d?.spots ?? []} alTerminar={(j) => { setD(j); setVista("todos"); }} />}
      {vista === "revisar" && (
        <>
          <LigasPorVerificar />
          {pendientes.length === 0 && d.fotos.length === 0 && correcciones.length === 0 && <p className="sl-muted">Nada pendiente.</p>}
          {correcciones.length > 0 && <Correcciones lista={correcciones} spots={d.spots} accion={accion} />}
          {pendientes.map((s) => <Editor key={s.id} s={s} accion={accion} subir={subir} esAdmin={esAdmin} />)}
          {d.fotos.length > 0 && <h3>Fotos nuevas en spots publicados</h3>}
          <div className="bo-spot-fotos">
            {d.fotos.map((f) => (
              <figure key={f.id}>
                <a href={f.url} target="_blank"><img src={f.mini} alt="" /></a>
                <figcaption>{f.spot} · subió {f.autor.nombre}</figcaption>
                <div className="bo-acciones">
                  <button className="sl-btn sl-btn-primary" onClick={() => accion({ accion: "foto", id: f.id, estado: "publicada" })}>Aprobar</button>
                  <button className="sl-btn sl-btn-ghost" onClick={() => { const m = motivoFoto("Rechazar"); if (m !== null) accion({ accion: "foto", id: f.id, estado: "rechazada", motivo: m }); }}>Rechazar</button>
                </div>
              </figure>
            ))}
          </div>
        </>
      )}
      {vista === "todos" && <Todos spots={d.spots} abierto={abierto} setAbierto={setAbierto} accion={accion} subir={subir} esAdmin={esAdmin} />}
    </div>
  );
}

type Subir = (id: number, autoria: Autoria, a: File[]) => Promise<void>;

// Todos los spots, sin lista interminable: a la izquierda se acota (qué le falta, estado del país, tipo),
// a la derecha cuadrícula con foto o lista compacta, por páginas. Al elegir uno se abre su editor encima.
const POR_PAGINA = 48;
const FALTAS: [string, string, (s: SpotBo) => boolean][] = [
  ["sinfoto", "Sin fotos", (s) => !s.fotos.some((f) => f.estado === "publicada")],
  ["sinpin", "Sin ubicación", (s) => s.lat === null],
  ["reportado", "Reportados", (s) => (s.reportes ?? 0) > 0],
  ["sintips", "Sin tips", (s) => (s.descripcion ?? "").trim().length < 40],
  ["destacado", "Destacados ★", (s) => !!s.destacado],
];
function Todos({ spots, abierto, setAbierto, accion, subir, esAdmin }: { spots: SpotBo[]; abierto: number | null; setAbierto: (n: number | null) => void; accion: (b: Record<string, unknown>) => Promise<boolean>; subir: Subir; esAdmin: boolean }) {
  const [q, setQ] = useState("");
  const [estado, setEstado] = useState("");
  const [entidad, setEntidad] = useState("");
  const [cat, setCat] = useState("");
  const [falta, setFalta] = useState("");
  const [orden, setOrden] = useState<"recientes" | "nombre" | "fotos">("recientes");
  const [modo, setModo] = useState<"cuadricula" | "lista">("cuadricula");
  const [pag, setPag] = useState(0);
  const base = useMemo(() => spots.filter((s) => (!estado || s.estado === estado) && (!q || `${s.nombre} ${s.ciudad} ${s.entidad}`.toLowerCase().includes(q.toLowerCase()))), [spots, q, estado]);
  const pasa = (s: SpotBo, sin?: "entidad" | "cat" | "falta") =>
    (sin === "entidad" || !entidad || s.entidad === entidad) && (sin === "cat" || !cat || s.categoria === cat) && (sin === "falta" || !falta || FALTAS.find((f) => f[0] === falta)![2](s));
  const lista = useMemo(() => {
    const l = base.filter((s) => pasa(s));
    if (orden === "nombre") l.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    else if (orden === "fotos") l.sort((a, b) => b.fotos.length - a.fotos.length);
    else l.sort((a, b) => b.id - a.id);
    return l;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, entidad, cat, falta, orden]);
  const cuenta = (campo: "entidad" | "categoria") => {
    const m = new Map<string, number>();
    base.filter((s) => pasa(s, campo === "entidad" ? "entidad" : "cat")).forEach((s) => { const k = s[campo] || ""; m.set(k, (m.get(k) ?? 0) + 1); });
    return [...m.entries()].filter(([k]) => k).sort((a, b) => b[1] - a[1]);
  };
  const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  const pagina = lista.slice(pag * POR_PAGINA, (pag + 1) * POR_PAGINA);
  const filtro = (f: () => void) => { f(); setPag(0); };
  const sel = spots.find((s) => s.id === abierto) ?? null;
  const portada = (s: SpotBo) => (s.fotos.find((f) => f.principal && f.estado === "publicada") ?? s.fotos.find((f) => f.estado === "publicada") ?? s.fotos[0])?.mini;
  const activos = [entidad, cat ? categorias[cat] : "", falta ? FALTAS.find((f) => f[0] === falta)![1] : ""].filter(Boolean);

  return (
    <div className="bo-sp">
      <aside className="bo-sp-facetas" aria-label="Acotar spots">
        <input className="bo-sp-buscar" placeholder="Buscar nombre o lugar" value={q} onChange={(e) => filtro(() => setQ(e.target.value))} />
        <h4>Les falta algo</h4>
        <ul>{FALTAS.map(([k, t, fn]) => { const n = base.filter((s) => pasa(s, "falta") && fn(s)).length; return (
          <li key={k}><button className={falta === k ? "is-on" : ""} disabled={!n && falta !== k} onClick={() => filtro(() => setFalta(falta === k ? "" : k))}>{t}<b>{n}</b></button></li>); })}</ul>
        <h4>Tipo</h4>
        <ul>{cuenta("categoria").map(([k, n]) => <li key={k}><button className={cat === k ? "is-on" : ""} onClick={() => filtro(() => setCat(cat === k ? "" : k))}>{categorias[k] ?? k}<b>{n}</b></button></li>)}</ul>
        <h4>Estado del país</h4>
        <ul className="bo-sp-entidades">{cuenta("entidad").map(([k, n]) => <li key={k}><button className={entidad === k ? "is-on" : ""} onClick={() => filtro(() => setEntidad(entidad === k ? "" : k))}>{k}<b>{n}</b></button></li>)}</ul>
        {esAdmin && <div className="bo-sp-completar"><Completar spots={spots} accion={accion} /></div>}
      </aside>

      <div className="bo-sp-main">
        <div className="bo-sp-barra">
          <p><b>{lista.length}</b> {lista.length === 1 ? "spot" : "spots"}{activos.length > 0 && <> · {activos.join(" · ")} <button className="bo-link" onClick={() => filtro(() => { setEntidad(""); setCat(""); setFalta(""); })}>quitar filtros</button></>}</p>
          <select value={estado} onChange={(e) => filtro(() => setEstado(e.target.value))} aria-label="Publicación">
            <option value="">Publicados y no</option>{["publicado", "pendiente", "rechazado", "oculto"].map((x) => <option key={x} value={x}>{x[0].toUpperCase() + x.slice(1)}s</option>)}
          </select>
          <select value={orden} onChange={(e) => setOrden(e.target.value as typeof orden)} aria-label="Orden">
            <option value="recientes">Más recientes</option><option value="nombre">Por nombre</option><option value="fotos">Más fotos</option>
          </select>
          <div className="bo-sp-modo" role="group" aria-label="Vista">
            <button aria-pressed={modo === "cuadricula"} onClick={() => setModo("cuadricula")}>▦ Cuadrícula</button>
            <button aria-pressed={modo === "lista"} onClick={() => setModo("lista")}>☰ Lista</button>
          </div>
        </div>

        {modo === "cuadricula" ? (
          <ul className="bo-sp-grid">
            {pagina.map((s) => { const m = portada(s); return (
              <li key={s.id}><button onClick={() => setAbierto(s.id)} className={s.estado !== "publicado" ? "is-apagado" : ""}>
                <span className="bo-sp-foto">{m ? <img src={m} alt="" loading="lazy" /> : <i>Sin foto</i>}
                  <span className="bo-sp-marcas">{s.destacado && <em>★</em>}{s.estado !== "publicado" && <em>{s.estado}</em>}{s.lat === null && <em className="is-alerta">sin pin</em>}{(s.reportes ?? 0) > 0 && <em className="is-alerta">reportado</em>}</span>
                  <small>{s.fotos.length} 📷</small></span>
                <b>{s.nombre}</b><small>{[s.ciudad, s.entidad].filter(Boolean).join(", ")} · {categorias[s.categoria] ?? "—"}</small>
              </button></li>); })}
          </ul>
        ) : (
          <table className="bo-tabla bo-sp-tabla">
            <thead><tr><th></th><th>Spot</th><th>Lugar</th><th>Tipo</th><th>Fotos</th><th>Estado</th></tr></thead>
            <tbody>{pagina.map((s) => { const m = portada(s); return (
              <tr key={s.id} onClick={() => setAbierto(s.id)} className="bo-fila">
                <td>{m ? <img src={m} alt="" loading="lazy" /> : <span className="bo-sp-mini-vacia" />}</td>
                <td><b>{s.destacado && "★ "}{s.nombre}</b>{s.lat === null && <small className="bo-sp-alerta">sin ubicación</small>}{(s.reportes ?? 0) > 0 && <small className="bo-sp-alerta">reportado</small>}</td>
                <td>{[s.ciudad, s.entidad].filter(Boolean).join(", ")}</td><td>{categorias[s.categoria] ?? "—"}</td><td>{s.fotos.length || "—"}</td><td><span className="bo-estado">{s.estado}</span></td>
              </tr>); })}</tbody>
          </table>
        )}
        {!lista.length && <p className="sl-muted">Nada con esos filtros.</p>}
        {paginas > 1 && (
          <nav className="bo-sp-paginas" aria-label="Páginas">
            <button disabled={pag === 0} onClick={() => { setPag(pag - 1); scrollTo({ top: 0 }); }}>← Anterior</button>
            <span>Página {pag + 1} de {paginas}</span>
            <button disabled={pag >= paginas - 1} onClick={() => { setPag(pag + 1); scrollTo({ top: 0 }); }}>Siguiente →</button>
          </nav>
        )}
      </div>

      {sel && (
        <div className="bo-modal" onClick={(e) => { if (e.target === e.currentTarget) setAbierto(null); }}>
          <div className="bo-modal-caja" role="dialog" aria-label={`Editar ${sel.nombre}`}>
            <div className="bo-modal-cab"><h2>{sel.nombre}</h2><button type="button" className="bo-modal-x" onClick={() => setAbierto(null)} aria-label="Cerrar">×</button></div>
            <Editor key={sel.id} s={sel} accion={accion} subir={subir} esAdmin={esAdmin} />
          </div>
        </div>
      )}
    </div>
  );
}

// Revisión/edición de un spot: datos, pin arrastrable, fotos y botones de estado.
function Editor({ s, accion, subir, esAdmin }: { s: SpotBo; accion: (b: Record<string, unknown>) => Promise<boolean>; subir: Subir; esAdmin: boolean }) {
  const [autoria, setAutoria] = useState<Autoria>({ autor: "", credito: "" });
  const [ajustar, setAjustar] = useState<SpotFoto | null>(null);
  const [firma, setFirma] = useState<{ foto: FotoSpotBo; a: Autoria | null } | null>(null);
  const [autorSpot, setAutorSpot] = useState<Autoria | null | false>(false);
  // La principal es la marcada o, si no hay, la primera publicada (es la que ya sale primero).
  const principal = (s.fotos.find((x) => x.principal) ?? s.fotos.find((x) => x.estado === "publicada"))?.id;
  const [f, setF] = useState({ nombre: s.nombre, ciudad: s.ciudad, entidad: s.entidad, categoria: s.categoria, luz: s.luz, acceso: s.acceso, costo: s.costo, descripcion: s.descripcion });
  const [pin, setPin] = useState<[number, number] | null>(s.lat !== null ? [s.lat, s.lng!] : null);
  // Liga de Google Maps del spot: al cambiarla, el pin se mueve a donde apunta (las cortas las resuelve el servidor).
  // También acepta coordenadas «19.4326, -99.1332».
  const [google, setGoogle] = useState(s.google ?? "");
  const [ligaMsg, setLigaMsg] = useState("");
  const leerLiga = async (v: string) => {
    setLigaMsg("");
    const t = v.trim();
    if (!t || t === (s.google ?? "")) return;
    const m = t.match(/^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/);
    let c: [number, number] | null = m ? [Number(m[1]), Number(m[2])] : coordsDeLiga(t);
    if (!c && t.startsWith("http")) {
      setLigaMsg("Buscando la ubicación de la liga…");
      const j = await post({ accion: "resolver", url: t }).then((r) => r.json()).catch(() => null);
      if (j?.lat != null) c = [j.lat, j.lng];
    }
    if (!c) return setLigaMsg("No pude sacar la ubicación de esa liga: mueve el pin a mano.");
    if (!enMexico(c[0], c[1])) return setLigaMsg("Esa ubicación queda fuera de México.");
    setPin(c); setLigaMsg("Pin movido a la ubicación de la liga. Dale «Guardar cambios».");
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const guardar = () => accion({ accion: "editar", id: s.id, ...f, google: /^https?:\/\//.test(google.trim()) ? google.trim() : "", lat: pin?.[0] ?? null, lng: pin?.[1] ?? null });
  const estado = async (a: string) => {
    const motivo = a === "rechazar" ? prompt("Motivo (se le manda a quien lo propuso):") ?? "" : "";
    if (await guardar()) accion({ accion: a, id: s.id, motivo });
  };
  return (
    <div className="bo-spot sl-card">
      {s.borrarPedido && (
        <div className="bo-pedido">
          <b>{s.autor?.nombre} pide borrar este spot.</b> {s.borrarMotivo && <>Motivo: «{s.borrarMotivo}»</>} · tiene {s.fotos.length} foto(s)
          <div className="bo-acciones">
            <button className="sl-btn sl-btn-primary" onClick={() => accion({ accion: "resolver_borrado", id: s.id, decision: "ocultar", motivo: "" })}>Quitarlo del mapa</button>
            <button className="sl-btn sl-btn-ghost" onClick={() => { const m = prompt("Mensaje para quien lo pidió (opcional):"); if (m !== null) accion({ accion: "resolver_borrado", id: s.id, decision: "mantener", motivo: m }); }}>Mantenerlo</button>
          </div>
        </div>
      )}
      {(s.reportes ?? 0) > 0 && (
        <div className="bo-pedido">
          <b>{s.reportes} {s.reportes === 1 ? "persona reporta" : "personas reportan"} que este spot cerró o tiene restricciones.</b> Revísalo y ocúltalo si ya no se puede usar.
          <div className="bo-acciones">
            <button className="sl-btn sl-btn-primary" onClick={() => estado("ocultar")}>Ocultarlo</button>
            <button className="sl-btn sl-btn-ghost" onClick={() => accion({ accion: "limpiar_reportes", id: s.id })}>Sigue bien: quitar reportes</button>
          </div>
        </div>
      )}
      <div className="bo-spot-grid">
        <div>
          <label>Nombre<input value={f.nombre} onChange={set("nombre")} /></label>
          <div className="bo-dos">
            <label>Ciudad<input value={f.ciudad} onChange={set("ciudad")} /></label>
            <label>Estado<select value={f.entidad} onChange={set("entidad")}><option value="">—</option>{entidades.map((x) => <option key={x}>{x}</option>)}</select></label>
            <label>Tipo<select value={f.categoria} onChange={set("categoria")}><option value="">—</option>{Object.entries(categorias).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label>Luz<select value={f.luz} onChange={set("luz")}><option value="">—</option>{Object.entries(luces).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label>Acceso<select value={f.acceso} onChange={set("acceso")}><option value="">—</option>{Object.entries(accesos).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label>Costo/permiso<input value={f.costo} onChange={set("costo")} /></label>
          </div>
          <label>Tips<textarea rows={4} value={f.descripcion} onChange={set("descripcion")} /></label>
          <p className="sl-muted">Compartido por {s.autor?.nombre}{s.correo && ` · ${s.correo}`}{s.google && <> · <a href={s.google} target="_blank">ver en Google</a></>}
            {" · "}<button type="button" className="bo-link" onClick={() => setAutorSpot(autorSpot === false ? null : false)}>{autorSpot === false ? "cambiar autor" : "cancelar"}</button></p>
          {autorSpot !== false && (
            <div className="bo-firma">
              <SelectorAutor sinTexto etiqueta="Autor del spot" inicial={{ clienteId: s.clienteId ?? null, nombre: s.autor?.nombre }} onCambio={setAutorSpot} />
              <button className="sl-btn sl-btn-primary" disabled={!autorSpot} onClick={async () => { if (autorSpot && await accion({ accion: "autor_spot", id: s.id, autor: autorSpot.autor || "" })) setAutorSpot(false); }}>Guardar autor</button>
            </div>
          )}
          <h4 className="bo-sub">Fotos ({s.fotos.length}) · la ★ principal sale primero en el mapa, la ficha y las rutas</h4>
          {s.fotos.length > 0 && (
            <div className="bo-spot-mini">
              {s.fotos.map((x) => (
                <figure key={x.id}>
                  <a href={x.url} target="_blank"><img src={x.mini} alt="" /></a>
                  <figcaption>{x.id === principal && <b>★ Principal · </b>}{x.autor.nombre}{x.estado === "pendiente" && <b> · pendiente</b>}</figcaption>
                  <div>
                    {x.id !== principal && x.estado === "publicada" && <button onClick={() => accion({ accion: "principal", id: x.id })}>★ Principal</button>}
                    {x.estado === "pendiente" && <button onClick={() => accion({ accion: "foto", id: x.id, estado: "publicada" })}>Aprobar</button>}
                    <button onClick={() => setAjustar(x)}>Miniatura</button>
                    <button onClick={() => setFirma(firma?.foto.id === x.id ? null : { foto: x, a: null })}>Firma</button>
                    <button onClick={() => { const m = motivoFoto("Ocultar"); if (m !== null) accion({ accion: "foto", id: x.id, estado: "rechazada", motivo: m }); }}>Ocultar</button>
                  </div>
                </figure>
              ))}
            </div>
          )}
          {firma && (
            <div className="bo-firma">
              <img src={firma.foto.mini} alt="" />
              <SelectorAutor key={firma.foto.id} etiqueta="Firma de esta foto" inicial={{ clienteId: firma.foto.clienteId ?? null, nombre: firma.foto.autor.nombre, credito: firma.foto.credito }} onCambio={(a) => setFirma({ ...firma, a })} />
              <button className="sl-btn sl-btn-primary" disabled={!firma.a} onClick={async () => { if (firma.a && await accion({ accion: "autor_foto", id: firma.foto.id, ...firma.a })) setFirma(null); }}>Guardar firma</button>
            </div>
          )}
          {ajustar && (
            <Encuadre estilo="sl" src={ajustar.url} inicial={ajustar.encuadre} alCancelar={() => setAjustar(null)}
              alListo={({ encuadre }) => { accion({ accion: "encuadre", id: ajustar.id, encuadre: encuadre ?? "" }); setAjustar(null); }} />
          )}
          <div className="bo-subir">
            <SelectorAutor etiqueta="Firma de las fotos que subas" onCambio={setAutoria} />
            <ZonaArchivos accept="image/jpeg,image/png,image/webp" multiple compacta titulo="Arrastra fotos de este spot o haz clic" ayuda="Hasta 12 a la vez. Se publican al subirlas." onArchivos={(a) => subir(s.id, autoria, a)} />
          </div>
        </div>
        <div>
          <label>Liga de Google Maps o coordenadas<input value={google} onChange={(e) => setGoogle(e.target.value)} onBlur={(e) => leerLiga(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); leerLiga(google); } }} placeholder="https://maps.app.goo.gl/… o 19.4326, -99.1332" /></label>
          {ligaMsg && <p className="sl-muted" role="status">{ligaMsg}</p>}
          <Mapa pin={pin} onPin={(lat, lng) => setPin([lat, lng])} alto={300} ajustar={false} />
          <p className="sl-muted">{pin ? `${pin[0].toFixed(5)}, ${pin[1].toFixed(5)} · arrastra el pin para corregir` : "Sin ubicación: toca el mapa para ponerla"}</p>
          {s.pinAprox && (
            <div className="bo-pedido bo-pin-aprox">
              <b>Pin por confirmar.</b> Salió de la liga de Google, que solo trae una ubicación aproximada (puede estar a kilómetros). Muévelo al lugar exacto y guarda, o confírmalo si ya está bien.
              <div className="bo-acciones"><button type="button" className="sl-btn sl-btn-ghost" onClick={() => accion({ accion: "editar", id: s.id, ...f, google: /^https?:\/\//.test(google.trim()) ? google.trim() : "", lat: pin?.[0] ?? null, lng: pin?.[1] ?? null, pinOk: 1 })}>El pin está bien</button></div>
            </div>
          )}
          {s.estado === "publicado" && (
            <p className="sl-muted bo-url-spot">Dirección: <code>/fotografos/spots/{s.slug}/</code>{" "}
              <button type="button" className="bo-link" onClick={() => confirm(`¿Cambiar la dirección al nombre «${s.nombre}»? La vieja seguirá funcionando (redirige) y las rutas que lo usan se actualizan. Si cambiaste el nombre, guárdalo primero.`) && accion({ accion: "url_nombre", id: s.id })}>cambiarla al nombre</button></p>
          )}
        </div>
      </div>
      <div className="bo-acciones">
        <button className="sl-btn sl-btn-ghost" onClick={guardar}>Guardar cambios</button>
        <a className="sl-btn sl-btn-ghost" href={`/fotografos/spots/ficha/?s=${s.slug}`} target="_blank" rel="noopener">Vista previa ↗</a>
        {s.estado !== "publicado" && <button className="sl-btn sl-btn-primary" onClick={() => estado("aprobar")}>Aprobar y publicar</button>}
        {s.estado === "pendiente" && <button className="sl-btn sl-btn-ghost" onClick={() => estado("rechazar")}>Rechazar</button>}
        {s.estado === "publicado" && <button className="sl-btn sl-btn-ghost" onClick={() => estado("ocultar")}>Ocultar</button>}
        {s.estado === "publicado" && esAdmin && <button className="sl-btn sl-btn-ghost" onClick={() => accion({ accion: "destacar", id: s.id, valor: !s.destacado })}>{s.destacado ? "★ Quitar de destacado" : "☆ Destacar en portada"}</button>}
      </div>
    </div>
  );
}

// ---- Alta de un spot desde el back: liga de Google o pin en el mapa, datos, fotos y quién lo firma. Se publica de una vez. ----
function NuevoSpot({ alTerminar }: { alTerminar: (d: Datos, id: number) => void }) {
  const vacio = { nombre: "", ciudad: "", entidad: "", categoria: "", luz: "", acceso: "", costo: "", descripcion: "" };
  const [f, setF] = useState(vacio);
  const [google, setGoogle] = useState("");
  const [pin, setPin] = useState<[number, number] | null>(null);
  const [fotos, setFotos] = useState<File[]>([]);
  const [autoria, setAutoria] = useState<Autoria>({ autor: "", credito: "" });
  const [msg, setMsg] = useState("");
  const [enviando, setEnviando] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  // Las ligas largas de Google traen las coordenadas; las cortas (maps.app.goo.gl) las resuelve el servidor.
  const leerLiga = async (url: string) => {
    setGoogle(url); setMsg("");
    if (!url.trim()) return;
    const c = coordsDeLiga(url);
    if (c) { setPin([c[0], c[1]]); return; }
    const j = await post({ accion: "resolver", url }).then((r) => r.json()).catch(() => null);
    if (j?.lat != null) setPin([j.lat, j.lng]); else setMsg("No pude sacar la ubicación de esa liga: pon el pin en el mapa.");
  };

  const crear = async (forzar = false) => {
    if (f.nombre.trim().length < 3) return setMsg("Ponle nombre.");
    if (!pin) return setMsg("Falta la ubicación: pega la liga de Google o toca el mapa.");
    setEnviando(true); setMsg("");
    const fd = new FormData();
    fd.append("accion", "crear");
    Object.entries({ ...f, lat: String(pin[0]), lng: String(pin[1]), google, autor: autoria.autor, credito: autoria.credito, forzar: forzar ? "1" : "" }).forEach(([k, v]) => fd.append(k, v));
    for (const a of fotos.slice(0, 12)) { fd.append("huella[]", await huella(a)); fd.append("fotos[]", await reducir(a, 2000).catch(() => a), "foto.jpg"); }
    const j = await api("spots.php", { method: "POST", body: fd }).then((r) => r.json()).catch(() => null);
    setEnviando(false);
    if (j?.ok) return alTerminar(j, j.creado);
    if (j?.error === "duplicado" && confirm(`Ya hay un spot a menos de 80 m: «${j.spot.nombre}». ¿Crear este de todos modos?`)) return crear(true);
    setMsg(j?.error === "ubicacion" ? "La ubicación no está en México." : j?.error === "nombre" ? "El nombre es muy corto." : "No se pudo crear. Revisa los datos.");
  };

  return (
    <div className="bo-spot sl-card">
      <h3 className="bo-sub">Nuevo spot</h3>
      <div className="bo-spot-grid">
        <div>
          <label>Liga de Google Maps (opcional)<input value={google} onChange={(e) => setGoogle(e.target.value)} onBlur={(e) => leerLiga(e.target.value)} placeholder="Pega la liga del lugar para tomar su ubicación" /></label>
          <label>Nombre<input value={f.nombre} onChange={set("nombre")} /></label>
          <div className="bo-dos">
            <label>Ciudad<input value={f.ciudad} onChange={set("ciudad")} /></label>
            <label>Estado<select value={f.entidad} onChange={set("entidad")}><option value="">—</option>{entidades.map((x) => <option key={x}>{x}</option>)}</select></label>
            <label>Tipo<select value={f.categoria} onChange={set("categoria")}><option value="">—</option>{Object.entries(categorias).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label>Luz<select value={f.luz} onChange={set("luz")}><option value="">—</option>{Object.entries(luces).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label>Acceso<select value={f.acceso} onChange={set("acceso")}><option value="">—</option>{Object.entries(accesos).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label>Costo/permiso<input value={f.costo} onChange={set("costo")} /></label>
          </div>
          <label>Tips<textarea rows={4} value={f.descripcion} onChange={set("descripcion")} placeholder="Cómo llegar, mejor hora, qué encuadre funciona…" /></label>
          <SelectorAutor etiqueta="Firma (spot y fotos)" onCambio={setAutoria} />
          <ZonaArchivos accept="image/jpeg,image/png,image/webp" multiple compacta titulo={fotos.length ? `${fotos.length} foto(s) lista(s) · agrega más o haz clic` : "Arrastra fotos del spot o haz clic"} ayuda="Hasta 12. Se publican con el spot." onArchivos={(a) => setFotos([...fotos, ...a].slice(0, 12))} />
          {fotos.length > 0 && <p className="sl-muted">{fotos.map((x) => x.name).join(", ")} · <button type="button" className="bo-link" onClick={() => setFotos([])}>quitar</button></p>}
        </div>
        <div>
          <Mapa pin={pin} onPin={(lat, lng) => setPin([lat, lng])} alto={300} ajustar={false} />
          <p className="sl-muted">{pin ? `${pin[0].toFixed(5)}, ${pin[1].toFixed(5)} · arrastra el pin para corregir` : "Toca el mapa para poner la ubicación"}</p>
        </div>
      </div>
      {msg && <p className="q-alert" role="alert">{msg}</p>}
      <div className="bo-acciones">
        <button className="sl-btn sl-btn-primary" disabled={enviando} onClick={() => crear()}>{enviando ? "Publicando…" : "Publicar spot"}</button>
        <button className="sl-btn sl-btn-ghost" disabled={enviando} onClick={() => { setF(vacio); setPin(null); setFotos([]); setGoogle(""); }}>Limpiar</button>
      </div>
    </div>
  );
}

// ---- Importar la lista exportada de Google Takeout (CSV) ----
type Fila = { nombre: string; nota: string; google: string; lat: number | null; lng: number | null; ciudad: string; entidad: string; incluir: boolean; motivo: string; ya: string; aprox: boolean };

function leerCsv(texto: string): string[][] {
  const filas: string[][] = []; let fila: string[] = []; let campo = ""; let comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) { if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else comillas = false; } else campo += c; }
    else if (c === '"') comillas = true;
    else if (c === ",") { fila.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && texto[i + 1] === "\n") i++; fila.push(campo); filas.push(fila); fila = []; campo = ""; }
    else campo += c;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  return filas;
}

const sinAcentos = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
function entidadDe(estado: string): string {
  const e = sinAcentos(estado);
  if (!e) return "";
  if (e === "mexico" || e.startsWith("estado de mexico")) return "Estado de México";
  return entidades.find((x) => e.startsWith(sinAcentos(x))) ?? "";
}

// ¿Ya está en el mapa? Igual que el servidor (misma liga o a menos de ~30 m) y, además, mismo nombre a menos de 10 km
// (por si alguien ya movió el pin o cambió la liga). Así la vista previa dice qué es nuevo antes de importar.
function yaEsta(f: { nombre: string; google: string; lat: number | null; lng: number | null }, xs: SpotBo[]): SpotBo | undefined {
  const n = sinAcentos(f.nombre).replace(/[^a-z0-9]+/g, " ").trim();
  return xs.find((x) => (f.google && x.google === f.google)
    || (f.lat !== null && x.lat !== null && Math.abs(x.lat - f.lat) < 0.0003 && Math.abs((x.lng ?? 0) - f.lng!) < 0.0003)
    || (f.lat !== null && x.lat !== null && sinAcentos(x.nombre).replace(/[^a-z0-9]+/g, " ").trim() === n && km({ lat: f.lat, lng: f.lng! }, { lat: x.lat, lng: x.lng! }) < 10));
}

function Importar({ alTerminar, existentes }: { alTerminar: (d: Datos) => void; existentes: SpotBo[] }) {
  const [filas, setFilas] = useState<Fila[]>([]);
  const [progreso, setProgreso] = useState("");
  const [enviando, setEnviando] = useState(false);

  const abrir = async (archivo: File) => {
    const t = leerCsv(await archivo.text());
    const cab = t.findIndex((r) => r.some((c) => /^(t[ií]tulo|title)$/i.test(c.trim())));
    if (cab < 0) return alert("No parece una exportación de Google (no encuentro la columna Título).");
    const idx = (re: RegExp) => t[cab].findIndex((c) => re.test(c.trim()));
    const [iT, iN, iU] = [idx(/^(t[ií]tulo|title)$/i), idx(/^(nota|note)$/i), idx(/^url$/i)];
    setFilas(t.slice(cab + 1).filter((r) => (r[iT] ?? "").trim()).map((r) => {
      const google = (r[iU] ?? "").trim();
      const c = coordsDeLiga(google);
      const mx = c ? enMexico(c[0], c[1]) : false;
      const base = { nombre: r[iT].trim(), google, lat: c?.[0] ?? null, lng: c?.[1] ?? null };
      const ya = mx ? yaEsta(base, existentes) : undefined;
      return { ...base, nota: (r[iN] ?? "").trim(), ciudad: "", entidad: "", incluir: mx && !ya, ya: ya ? ya.nombre : "",
        aprox: /!1s0x/i.test(google) && !/!3d|@-?\d/.test(google), motivo: !c ? "Sin ubicación" : !mx ? "Fuera de México" : "" };
    }));
  };

  // Ciudad y estado con OpenStreetMap (desde tu navegador, 1 consulta por segundo).
  const completar = async () => {
    const copia = [...filas];
    for (let i = 0; i < copia.length; i++) {
      const f = copia[i];
      if (!f.incluir || f.lat === null || f.entidad) continue;
      setProgreso(`Buscando ciudad y estado ${i + 1} de ${copia.length}…`);
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=12&accept-language=es&lat=${f.lat}&lon=${f.lng}`);
        const a = (await r.json()).address ?? {};
        copia[i] = { ...f, ciudad: a.city ?? a.town ?? a.village ?? a.municipality ?? a.county ?? "", entidad: entidadDe(a.state ?? "") };
        setFilas([...copia]);
      } catch { /* sigue con la siguiente */ }
      await new Promise((ok) => setTimeout(ok, 1100));
    }
    setProgreso("Listo.");
  };

  const importar = async () => {
    setEnviando(true);
    // En tandas de 60 para no mandar un envío enorme.
    const sel = filas.filter((f) => f.incluir);
    let j = null, hechos = 0, repetidos = 0;
    for (let i = 0; i < sel.length; i += 60) {
      setProgreso(`Importando ${Math.min(i + 60, sel.length)} de ${sel.length}…`);
      const r = await post({ accion: "importar", filas: sel.slice(i, i + 60) }).catch(() => null);
      j = r ? await r.json().catch(() => null) : null;
      if (!j?.ok) break;
      hechos += j.importados; repetidos += j.repetidos;
    }
    setEnviando(false);
    if (j?.ok) { alert(`Importados: ${hechos}. Ya existían: ${repetidos}.`); alTerminar(j); }
    else alert("No se pudo importar. Lo que alcanzó a entrar ya quedó guardado.");
  };
  const n = filas.filter((f) => f.incluir).length;
  const nuevos = filas.filter((f) => !f.ya && !f.motivo).length, yaN = filas.filter((f) => f.ya).length, fuera = filas.filter((f) => f.motivo).length;

  return (
    <div className="sl-card bo-importar">
      <p>En <b>takeout.google.com</b> exporta solo «Guardado» y sube aquí el CSV de tu lista. La ubicación sale de la liga de cada lugar; los que quedan fuera de México o sin ubicación se desmarcan solos.</p>
      <ZonaArchivos accept=".csv,text/csv" titulo="Arrastra aquí el CSV de tu lista o haz clic para elegirlo" ayuda="El archivo viene dentro del zip de Takeout, en la carpeta «Guardado»." onArchivos={(a) => abrir(a[0])} />
      {filas.length > 0 && (
        <>
          <div className="bo-acciones">
            <button className="sl-btn sl-btn-ghost" onClick={completar}>Completar ciudad y estado</button>
            <button className="sl-btn sl-btn-primary" onClick={importar} disabled={enviando || !n}>Importar {n} spots</button>
            <span className="sl-muted">{progreso}</span>
          </div>
          <p className="bo-import-resumen"><b>{nuevos} nuevos</b> · {yaN} ya están en el mapa · {fuera} sin ubicación o fuera de México. {filas.some((f) => f.aprox && f.incluir) && "Los marcados «pin aproximado» entran como «pin por confirmar»: revísalos en el editor o los corrige la comunidad."}</p>
          <table className="bo-tabla">
            <thead><tr><th></th><th>Lugar</th><th>Ubicación</th><th>Ciudad / estado</th><th>Nota</th></tr></thead>
            <tbody>
              {filas.map((f, i) => (
                <tr key={i} className={f.incluir ? "" : "bo-apagada"}>
                  <td><input type="checkbox" checked={f.incluir} onChange={(e) => setFilas(filas.map((x, k) => (k === i ? { ...x, incluir: e.target.checked } : x)))} /></td>
                  <td><a href={f.google} target="_blank">{f.nombre}</a></td>
                  <td>{f.lat !== null ? `${f.lat.toFixed(4)}, ${f.lng!.toFixed(4)}` : "—"} {f.motivo && <em className="sl-muted">{f.motivo}</em>}
                    {f.ya ? <em className="bo-badge">Ya está: «{f.ya}»</em> : !f.motivo && <em className="bo-badge is-nuevo">Nuevo</em>}
                    {f.aprox && !f.ya && !f.motivo && <em className="sl-muted"> · pin aproximado</em>}</td>
                  <td>{[f.ciudad, f.entidad].filter(Boolean).join(", ")}</td>
                  <td>{f.nota}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

// Tipo de spot sugerido por el nombre (solo se usa si el spot no tiene tipo; el admin lo puede cambiar).
const PISTAS: [RegExp, string][] = [
  [/cenote|playa|laguna|lago|r[ií]o|cascada|salto|presa|manantial|balneario|bah[ií]a|isla|poza|ojo de agua/i, "playa"],
  [/mirador|cerro|pe[ñn]a|volc[aá]n|monta[ñn]a|cumbre|nevado/i, "mirador"],
  [/mural|graffiti|arte urbano|galer[ií]a/i, "arte"],
  [/catedral|bas[ií]lica|templo|iglesia|parroquia|santuario|monumento|universidad|faro|torre|hotel|convento|ex ?convento|hacienda|museo|palacio|teatro|acueducto|zona arqueol|pir[aá]mide|ruinas|biblioteca|capilla|edificio/i, "arquitectura"],
  [/bosque|parque nacional|reserva|ca[ñn]|barranca|grutas?|cueva|desierto|dunas?|jard[ií]n bot|selva|valle|sierra/i, "naturaleza"],
  [/pueblo|villa |real de|barrio/i, "pueblo"],
  [/calle|callej[oó]n|cjon\.?|avenida|paseo|plaza|parque|glorieta|^centro|centro$|mercado|puente|centro hist|malec[oó]n|z[oó]calo|kiosko|estaci[oó]n/i, "urbano"],
];
const tipoPorNombre = (n: string) => PISTAS.find(([r]) => r.test(n))?.[1] ?? "";

// Completa en lote ciudad y estado (OpenStreetMap, desde tu navegador: 1 por segundo) y sugiere el tipo por el nombre.
function Completar({ spots, accion }: { spots: SpotBo[]; accion: (b: Record<string, unknown>) => Promise<boolean> }) {
  const [progreso, setProgreso] = useState("");
  const faltan = spots.filter((s) => s.lat !== null && (!s.entidad || !s.categoria));
  if (!faltan.length && !progreso) return null;
  const correr = async () => {
    if (!confirm(`Voy a completar ${faltan.length} spots. Tarda cerca de ${Math.ceil(faltan.filter((s) => !s.entidad).length * 1.1 / 60)} min; no cierres esta pestaña.`)) return;
    let tanda: Record<string, unknown>[] = [];
    let sinTipo = 0;
    for (let i = 0; i < faltan.length; i++) {
      const s = faltan[i];
      setProgreso(`Completando ${i + 1} de ${faltan.length}…`);
      let ciudad = "", entidad = "";
      if (!s.entidad) {
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=12&accept-language=es&lat=${s.lat}&lon=${s.lng}`);
          const a = (await r.json()).address ?? {};
          ciudad = a.city ?? a.town ?? a.village ?? a.municipality ?? a.county ?? "";
          entidad = entidadDe(a.state ?? "");
        } catch { /* sigue */ }
        await new Promise((ok) => setTimeout(ok, 1100));
      }
      const categoria = s.categoria ? "" : tipoPorNombre(s.nombre);
      if (!s.categoria && !categoria) sinTipo++;
      tanda.push({ id: s.id, ciudad, entidad, categoria });
      if (tanda.length === 20 || i === faltan.length - 1) { await accion({ accion: "completar", filas: tanda }); tanda = []; }
    }
    setProgreso(`Listo.${sinTipo ? ` ${sinTipo} spots quedaron sin tipo: no se pudo adivinar por el nombre, ponlo a mano.` : ""}`);
  };
  // CSV revisado (columnas google, nombre, ciudad, estado, categoria): se empata por la liga de Google o por el nombre
  // y solo llena lo vacío, igual que «Completar».
  const cargarCsv = async (archivo: File) => {
    const t = leerCsv(await archivo.text());
    const cab = t[0].map((c) => c.trim().toLowerCase());
    const col = (n: string) => cab.indexOf(n);
    const [iG, iN, iC, iE, iT] = [col("google"), col("nombre"), col("ciudad"), col("estado"), col("categoria")];
    if (iE < 0 || (iG < 0 && iN < 0)) return alert("El CSV debe traer las columnas google o nombre, y estado.");
    const porLiga = new Map(spots.filter((x) => x.google).map((x) => [x.google.trim(), x]));
    const norm = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const porNombre = new Map(spots.map((x) => [norm(x.nombre), x]));
    const filas = t.slice(1).map((r) => {
      const sp = porLiga.get((r[iG] ?? "").trim()) ?? porNombre.get(norm(r[iN] ?? ""));
      return sp && { id: sp.id, ciudad: (r[iC] ?? "").trim(), entidad: (r[iE] ?? "").trim(), categoria: (r[iT] ?? "").trim() };
    }).filter(Boolean) as Record<string, unknown>[];
    if (!confirm(`Encontré ${filas.length} de ${t.length - 1} filas del CSV en los spots. Solo se llenan los datos vacíos. ¿Sigo?`)) return;
    for (let i = 0; i < filas.length; i += 50) {
      setProgreso(`Cargando ${Math.min(i + 50, filas.length)} de ${filas.length}…`);
      await accion({ accion: "completar", filas: filas.slice(i, i + 50) });
    }
    setProgreso(`Listo: ${filas.length} spots revisados.`);
  };
  return (
    <span className="bo-completar">
      {!progreso && <label className="sl-btn sl-btn-ghost">Cargar CSV revisado<input type="file" accept=".csv,text/csv" hidden onChange={(e) => e.target.files?.[0] && cargarCsv(e.target.files[0])} /></label>}
      {progreso ? <span className="sl-muted">{progreso}</span> : (
        <button className="sl-btn sl-btn-ghost" onClick={correr}>Completar lo que falta ({faltan.filter((s) => !s.entidad).length} sin estado, {faltan.filter((s) => !s.categoria).length} sin tipo)</button>
      )}
    </span>
  );
}

// Ligas de redes que piden verificación: abre el perfil, busca el código en la bio y confirma.
type LigaBo = { id: number; red: string; url: string; codigo: string; nombre: string; correo: string; slug: string };
function LigasPorVerificar() {
  const [ligas, setLigas] = useState<LigaBo[]>([]);
  useEffect(() => { api("ligas.php").then((r) => r.json()).then((j) => j.ok && setLigas(j.ligas)).catch(() => {}); }, []);
  const decidir = async (id: number, accion: string) => {
    const r = await api("ligas.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, accion }) }).catch(() => null);
    const j = r ? await r.json().catch(() => null) : null;
    if (j?.ok) setLigas(j.ligas); else alert("No se pudo.");
  };
  if (!ligas.length) return null;
  return (
    <div className="sl-card bo-ligas">
      <h3>Cuentas por verificar <b>{ligas.length}</b></h3>
      <p className="sl-muted">Abre la cuenta y confirma que el código aparece en su presentación (bio). Así nadie se hace pasar por otro fotógrafo.</p>
      <table className="bo-tabla">
        <thead><tr><th>Persona</th><th>Cuenta</th><th>Código que debe tener</th><th></th></tr></thead>
        <tbody>
          {ligas.map((l) => (
            <tr key={l.id}>
              <td>{l.nombre}<br /><span className="sl-muted">{l.correo}</span></td>
              <td>{l.red}: <a href={l.url} target="_blank" rel="noopener noreferrer">{l.url.replace(/^https?:\/\/(www\.)?/, "")} ↗</a></td>
              <td><code>{l.codigo}</code></td>
              <td className="bo-acciones">
                <button className="sl-btn sl-btn-primary" onClick={() => decidir(l.id, "verificar")}>Sí está: verificar</button>
                <button className="sl-btn sl-btn-ghost" onClick={() => decidir(l.id, "rechazar")}>No lo encuentro</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// El motivo le llega a quien subió la foto (panel, ficha, aviso y correo): mejor uno claro y amable. Cancelar = no hacer nada.
function motivoFoto(que: string): string | null {
  const m = prompt(`${que} esta foto. ¿Por qué? Se lo decimos a quien la subió (ej. «Está borrosa», «No es de este lugar», «Tiene marca de agua»). Puedes dejarlo vacío.`, "");
  return m === null ? null : m.trim().slice(0, 300);
}

// Correcciones de nombre o ubicación que propone la comunidad: se ve lo actual junto a lo propuesto y se aplica o no.
function Correcciones({ lista, spots, accion }: { lista: Correccion[]; spots: SpotBo[]; accion: (b: Record<string, unknown>) => Promise<boolean> }) {
  return (
    <>
      <h3>Correcciones de la comunidad</h3>
      {lista.map((k) => {
        const s = spots.find((x) => x.id === k.spotId);
        if (!s) return null;
        const dist = k.lat !== null && s.lat !== null ? km({ lat: s.lat, lng: s.lng! }, { lat: k.lat, lng: k.lng! }) : null;
        return (
          <div key={k.id} className="bo-correccion">
            <div>
              <p><b>{s.nombre}</b> <small className="sl-muted">· propone {k.autor || "alguien"} · {k.creado}</small></p>
              <ul>
                {k.nombre && <li>Nombre: «{s.nombre}» → <b>«{k.nombre}»</b></li>}
                {k.lat !== null && <li>Pin: se mueve {dist === null ? "" : dist < 1 ? `${Math.round(dist * 1000)} m` : `${dist.toFixed(1)} km`} <a href={`https://www.google.com/maps?q=${k.lat},${k.lng}`} target="_blank" rel="noopener">ver propuesto ↗</a></li>}
                {k.google && <li>Liga: <a href={k.google} target="_blank" rel="noopener">{k.google.slice(0, 60)}</a></li>}
                {k.nota && <li>Nota: {k.nota}</li>}
              </ul>
              <div className="bo-acciones">
                <button className="sl-btn sl-btn-primary" onClick={() => accion({ accion: "correccion", id: k.id, aplicar: true })}>Aplicar</button>
                <button className="sl-btn sl-btn-ghost" onClick={() => { const m = prompt("¿Por qué no? (le llega a quien la propuso)"); if (m !== null) accion({ accion: "correccion", id: k.id, aplicar: false, motivo: m }); }}>No aplicar</button>
                <a className="sl-btn sl-btn-ghost" href={`/fotografos/spots/${s.slug}/`} target="_blank" rel="noopener">Ficha ↗</a>
              </div>
            </div>
            {k.lat !== null && <Mapa puntos={s.lat !== null ? [{ id: "actual", lat: s.lat, lng: s.lng!, tipo: "libre", titulo: `Actual: ${s.nombre}`, href: `/fotografos/spots/${s.slug}/` }] : []} pin={[k.lat, k.lng!]} alto={220} ajustar={false} />}
          </div>
        );
      })}
    </>
  );
}
