"use client";

import Link from "next/link";
import TusDerechos from "./TusDerechos";
import { useEffect, useRef, useState } from "react";
import { accesos, categorias, entidades, errSpot, luces, type Spot, type SpotFoto } from "@/lib/spots";
import AgregarSpot from "./AgregarSpot";
import CompletarSpot from "./CompletarSpot";
import ZonaArchivos from "./ZonaArchivos";
import { reducir } from "./reducir";
import Encuadre from "./Encuadre";
import Paginacion, { useCelular } from "./Paginacion";

const etiqueta: Record<string, string> = { pendiente: "En revisión", publicado: "Publicado", rechazado: "No publicado", oculto: "Oculto", publicada: "Publicada", rechazada: "No publicada" };
const MAX = 6; // fotos por persona en cada spot (igual que el servidor)

type MiFoto = { id: number; spotId: number; mini: string; url: string; encuadre: string | null; estado: string; motivo?: string; spot: string; slug: string };
type Datos = { spots: Spot[]; fotos: MiFoto[]; revision?: string };

async function mandar(campos: Record<string, string | Blob>): Promise<{ ok: boolean; j: (Datos & { error?: string }) | null }> {
  const f = new FormData();
  Object.entries(campos).forEach(([k, v]) => (v instanceof Blob ? f.append(k, v, "foto.jpg") : f.append(k, v)));
  const r = await fetch("/api/mis-spots.php", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
  const j = r ? await r.json().catch(() => null) : null;
  return { ok: !!r?.ok && !!j?.ok, j };
}

// Pestaña del panel: los spots que propuso la persona y sus fotos. Cada quien ordena, sube y borra solo lo suyo.
export default function MisSpots({ abrirForm = false }: { abrirForm?: boolean }) {
  const [datos, setDatos] = useState<Datos | null>(null);
  // Izquierda: el formulario (spot nuevo, o el que elijas de la lista para editarlo). Derecha: tu lista con filtros.
  const [sel, setSel] = useState<number | null>(null);
  const [nuevo, setNuevo] = useState(0);
  const izq = useRef<HTMLDivElement>(null);
  const [aviso, setAviso] = useState("");
  // Con muchos spots: buscar por nombre o lugar y filtrar por estado (aplica a la lista y a tus fotos).
  const [q, setQ] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "publicado" | "revision" | "sinfotos">("todos");
  const [pag, setPag] = useState(1);
  const [porPag, setPorPag] = useState(12);
  const [pagOtros, setPagOtros] = useState(1);
  const [porPagOtros, setPorPagOtros] = useState(12);
  const celular = useCelular();
  useEffect(() => setPag(1), [q, filtro]);
  const elegir = (id: number | null) => {
    setSel(id); if (id === null) setNuevo((n) => n + 1);
    requestAnimationFrame(() => { const el = izq.current; const t = el?.getBoundingClientRect().top ?? 0; if (el && (t < 60 || t > innerHeight * .6)) el.scrollIntoView({ behavior: "smooth", block: "start" }); });
  };
  useEffect(() => { if (abrirForm) setSel(null); }, [abrirForm]);
  const cargar = async () => {
    const r = await fetch("/api/mis-spots.php", { credentials: "same-origin" }).catch(() => null);
    setDatos(r?.ok ? await r.json() : { spots: [], fotos: [] });
  };
  useEffect(() => { cargar(); }, []);
  const pedirBorrar = async (s: Spot) => {
    const motivo = prompt(`¿Por qué quieres quitar «${s.nombre}»? Lo revisamos: si otras personas ya subieron fotos, puede que se quede en el mapa.`);
    if (motivo === null) return;
    const { ok, j } = await mandar({ accion: "pedir_borrar", spot: String(s.id), motivo });
    if (ok && j) { setDatos(j); setAviso("Recibimos tu solicitud. Te avisamos por correo lo que decidamos."); } else alert("No se pudo enviar.");
  };
  const anonimo = async (s: Spot, valor: boolean) => {
    const { ok, j } = await mandar({ accion: "anonimo", spot: String(s.id), valor: valor ? "1" : "0" });
    if (ok && j) setDatos(j); else alert("No se pudo cambiar.");
  };
  if (!datos) return <p className="fx-muted">Cargando…</p>;

  // Fotos agrupadas por spot; los spots propios salen aunque aún no tengan fotos tuyas.
  const grupos = new Map<number, { nombre: string; slug: string; puedeSubir: boolean; fotos: MiFoto[] }>();
  for (const s of datos.spots) if (s.estado !== "rechazado" && s.estado !== "oculto") grupos.set(s.id, { nombre: s.nombre, slug: s.estado === "publicado" ? s.slug : "", puedeSubir: true, fotos: [] });
  const rechazadas = datos.fotos.filter((f) => f.estado === "rechazada");
  for (const f of datos.fotos) {
    if (f.estado === "rechazada") continue;
    if (!grupos.has(f.spotId)) grupos.set(f.spotId, { nombre: f.spot, slug: f.slug, puedeSubir: !!f.slug, fotos: [] });
    grupos.get(f.spotId)!.fotos.push(f);
  }

  const norm = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const busca = (txt: string) => !q.trim() || norm(txt).includes(norm(q.trim()));
  const nFotos = (x: Datos["spots"][number]) => ((x.fotos as SpotFoto[]) ?? []).length;
  const FILTROS = {
    todos: () => true,
    publicado: (x: Datos["spots"][number]) => x.estado === "publicado",
    revision: (x: Datos["spots"][number]) => x.estado === "pendiente" || !!x.borrarPedido,
    sinfotos: (x: Datos["spots"][number]) => x.estado === "publicado" && nFotos(x) === 0,
  } as const;
  const conteo = (k: keyof typeof FILTROS) => datos.spots.filter(FILTROS[k]).length;
  const visibles = datos.spots.filter((x) => FILTROS[filtro](x) && busca(`${x.nombre} ${x.ciudad} ${x.entidad}`));
  const pagina = celular ? visibles.slice(0, pag * porPag) : visibles.slice((pag - 1) * porPag, pag * porPag);
  // Fotos que subiste a spots de otras personas: van aparte, plegadas.
  const propios = new Set(datos.spots.map((x) => x.id));
  const otros = [...grupos.entries()].filter(([id, g]) => !propios.has(id) && busca(g.nombre));
  const paginaOtros = celular ? otros.slice(0, pagOtros * porPagOtros) : otros.slice((pagOtros - 1) * porPagOtros, pagOtros * porPagOtros);
  const pendientes = datos.fotos.filter((f) => f.estado === "pendiente");

  const elegido = sel !== null ? datos.spots.find((x) => x.id === sel) ?? null : null;
  const gSel = elegido ? grupos.get(elegido.id) : undefined;
  const pubSel = elegido?.estado === "publicado";

  return (
    <div className="fx-mis-spots">
      <div className="fx-fila-entre">
        <div>
          <h2 className="fx-h3">Tus spots</h2>
          <p className="fx-muted">Comparte lugares buenos para fotografiar. Salen en el <Link href="/fotografos/spots/">mapa de spots</Link> con tu nombre (o como anónimo, si lo prefieres) y tus fotos.</p>
        </div>
      </div>
      {aviso && <p className="fx-ok" role="status">{aviso}</p>}
      {pendientes.length > 0 && <p className="fx-pendientes">Tienes <b>{pendientes.length} foto(s) en revisión</b>: normalmente se revisan en {datos.revision ?? "menos de 48 horas"} y te avisamos por correo cuando se publiquen. Mientras, puedes ajustar su miniatura o borrarlas.</p>}
      {rechazadas.length > 0 && <FotosNoPublicadas fotos={rechazadas} alCambiar={setDatos} />}

      <div className="fx-ms-dos">
        <div className="fx-ms-izq" ref={izq}>
          {elegido ? (
            <div className="fx-ms-editor" key={elegido.id}>
              <div className="fx-ms-editor-cabeza">
                {((elegido.fotos as SpotFoto[]) ?? [])[0] ? <img src={((elegido.fotos as SpotFoto[]) ?? [])[0].mini} alt="" /> : <span className="fx-spot-sinfoto" />}
                <div><p className="fx-pr-eyebrow">Editando</p><h3>{elegido.nombre}</h3><span className={`fx-estado fx-estado-${elegido.estado}`}>{elegido.borrarPedido ? "Pediste borrarlo" : etiqueta[elegido.estado] ?? elegido.estado}</span></div>
                <button type="button" className="fx-btn fx-btn-ghost fx-btn-chico" onClick={() => elegir(null)}>＋ Nuevo spot</button>
              </div>
              {pubSel ? (
                <section>
                  <h3 className="fx-ms-h">Datos del spot <small>Tus cambios se revisan antes de publicarse.</small></h3>
                  <CompletarSpot spot={elegido.id} sesion enPanel />
                </section>
              ) : elegido.estado === "pendiente" ? (
                <section>
                  <h3 className="fx-ms-h">Datos del spot <small>Aún está en revisión: lo que cambies se guarda directo.</small></h3>
                  <EditarPendiente s={elegido} alGuardar={setDatos} />
                </section>
              ) : elegido.motivo ? <p className="fx-small">Motivo: {elegido.motivo}</p> : null}
              {gSel && (
                <section>
                  <h3 className="fx-ms-h">Tus fotos <small>{gSel.fotos.length} de {MAX}</small></h3>
                  <GrupoFotos spotId={elegido.id} {...gSel} sinTitulo alCambiar={setDatos} />
                </section>
              )}
              {pubSel && elegido.pinAprox && (
                <p className="fx-ms-pin">El pin de este lugar es aproximado. <Link href={`/fotografos/spots/${elegido.slug}/#corregir`}>Ponerlo en el lugar exacto →</Link></p>
              )}
              <div className="fx-ms-pie">
                <label className="fx-check fx-small"><input type="checkbox" checked={!!elegido.anonimo} onChange={(e) => anonimo(elegido, e.target.checked)} /> Mostrar como anónimo</label>
                {pubSel && <Link href={`/fotografos/spots/${elegido.slug}/`} target="_blank" className="fx-small">Verlo en el mapa ↗</Link>}
                {elegido.borrarPedido ? <span className="fx-small fx-muted">Pediste borrarlo · en revisión</span>
                  : ["publicado", "pendiente"].includes(elegido.estado) && <button className="fx-link fx-ms-borrar" onClick={() => pedirBorrar(elegido)}>Pedir que se borre</button>}
              </div>
            </div>
          ) : (
            <div className="fx-ms-editor fx-ms-nuevo">
              <div className="fx-ms-editor-cabeza"><div><p className="fx-pr-eyebrow">Nuevo spot</p><h3>Comparte un lugar para fotografiar</h3><small className="fx-muted">{datos.spots.length ? "Para editar uno tuyo, elígelo en la lista." : "Con una foto tuya, la ubicación y un par de tips basta."}</small></div></div>
              <AgregarSpot key={nuevo} alTerminar={() => { setNuevo((n) => n + 1); setAviso("¡Gracias! Lo revisamos y te avisamos por correo cuando esté en el mapa."); cargar(); }} />
            </div>
          )}
        </div>

        <aside className="fx-ms-der-col" aria-label="Tu lista de spots">
          <div className="fx-fila-entre"><b>Tu lista <span className="fx-muted">({datos.spots.length})</span></b>{elegido && <button type="button" className="fx-link" onClick={() => elegir(null)}>＋ Nuevo</button>}</div>
          {datos.spots.length > 1 && (
            <div className="fx-mis-filtros">
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o ciudad" aria-label="Buscar en tus spots" />
              <div className="fx-chips" role="group" aria-label="Filtrar por estado">
                {([["todos", "Todos"], ["publicado", "Publicados"], ["revision", "En revisión"], ["sinfotos", "Sin fotos"]] as const).map(([k, t]) => (
                  <button key={k} type="button" className={filtro === k ? "is-on" : ""} onClick={() => setFiltro(k)}>{t} <span>{conteo(k)}</span></button>
                ))}
              </div>
            </div>
          )}
          {datos.spots.length === 0 ? (
            <p className="fx-empty">Todavía no compartes ninguno. Tu primer spot empieza a la izquierda.</p>
          ) : (
            <ul className="fx-ms-lista">
              {visibles.length === 0 && <li className="fx-muted">Ninguno coincide. <button type="button" className="fx-link-btn" onClick={() => { setQ(""); setFiltro("todos"); }}>Ver todos</button></li>}
              {pagina.map((s) => {
                const fotos = (s.fotos as SpotFoto[]) ?? [];
                const g = grupos.get(s.id);
                const enRevision = g ? g.fotos.filter((f) => f.estado === "pendiente").length : 0;
                const sub = [[s.ciudad, s.entidad].filter(Boolean).join(", "), g ? `${g.fotos.length} foto${g.fotos.length === 1 ? "" : "s"}` : `${fotos.length} foto(s)`, enRevision ? `${enRevision} en revisión` : ""].filter(Boolean).join(" · ");
                return (
                  <li key={s.id}>
                    <button type="button" className={`fx-ms-fila${sel === s.id ? " is-sel" : ""}`} aria-pressed={sel === s.id} onClick={() => elegir(s.id)}>
                      {fotos[0] ? <img src={fotos[0].mini} alt="" width={72} height={54} /> : <span className="fx-spot-sinfoto" />}
                      <span className="fx-ms-txt"><b>{s.nombre}</b><span className="fx-muted fx-small">{sub}</span></span>
                      <span className={`fx-estado fx-estado-${s.estado}`}>{s.borrarPedido ? "Borrar" : etiqueta[s.estado] ?? s.estado}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <Paginacion total={visibles.length} pagina={pag} porPagina={porPag} alCambiar={setPag} alCambiarTam={(n) => { setPorPag(n); setPag(1); }} cosa="spots" acumula={celular} />
        </aside>
      </div>

      <Guardados />
      {otros.length > 0 && (
        <details className="fx-fotos-otros">
          <summary><b>Tus fotos en spots de otras personas</b> <span className="fx-muted">({otros.length} spot{otros.length === 1 ? "" : "s"} · {otros.reduce((n, [, g]) => n + g.fotos.length, 0)} fotos)</span></summary>
          <p className="fx-muted fx-small">Ordénalas, sube más (hasta {MAX} por spot) o bórralas. Solo puedes mover y borrar las tuyas.</p>
          {paginaOtros.map(([id, g]) => <GrupoFotos key={id} spotId={id} {...g} alCambiar={setDatos} />)}
          <Paginacion total={otros.length} pagina={pagOtros} porPagina={porPagOtros} alCambiar={setPagOtros} alCambiarTam={(n) => { setPorPagOtros(n); setPagOtros(1); }} cosa="spots" acumula={celular} />
        </details>
      )}
    </div>
  );
}

function GrupoFotos({ spotId, nombre, slug, puedeSubir, fotos, alCambiar, sinTitulo = false }: {
  spotId: number; nombre: string; slug: string; puedeSubir: boolean; fotos: MiFoto[]; alCambiar: (d: Datos) => void; sinTitulo?: boolean;
}) {
  const [orden, setOrden] = useState(fotos);
  const [arrastrando, setArrastrando] = useState<number | null>(null);
  const [subiendo, setSubiendo] = useState("");
  const [derechos, setDerechos] = useState(false);
  const [ajustando, setAjustando] = useState<MiFoto | null>(null);
  useEffect(() => setOrden(fotos), [fotos]);

  const guardarEncuadre = async (f: MiFoto, encuadre: string | null) => {
    setAjustando(null);
    const { ok, j } = await mandar({ accion: "encuadre", id: String(f.id), encuadre: encuadre ?? "" });
    if (ok && j) alCambiar(j); else alert("No se pudo guardar la miniatura.");
  };

  const guardarOrden = async (lista: MiFoto[]) => {
    const { ok, j } = await mandar({ accion: "ordenar", spot: String(spotId), ids: lista.map((f) => f.id).join(",") });
    if (ok && j) alCambiar(j); else { alert("No se pudo guardar el orden."); setOrden(fotos); }
  };
  const mover = (de: number, a: number) => {
    if (de === a || a < 0 || a >= orden.length) return;
    const l = [...orden]; const [x] = l.splice(de, 1); l.splice(a, 0, x);
    setOrden(l); guardarOrden(l);
  };
  const borrar = async (id: number) => {
    if (!confirm("¿Borrar esta foto? Se quita del spot y no se puede recuperar.")) return;
    const { ok, j } = await mandar({ accion: "borrar_foto", id: String(id) });
    if (ok && j) alCambiar(j); else alert("No se pudo borrar.");
  };
  const subir = async (archivos: File[]) => {
    if (!derechos) return alert("Confirma que las fotos son tuyas antes de subirlas.");
    const libres = MAX - orden.length;
    let ultimo: Datos | null = null;
    for (const [i, a] of archivos.slice(0, libres).entries()) {
      setSubiendo(`Subiendo ${i + 1} de ${Math.min(archivos.length, libres)}…`);
      const { ok, j } = await mandar({ accion: "foto", spot: String(spotId), derechos: "1", foto: await reducir(a, 2000).catch(() => a) });
      if (!ok) { alert(j?.error === "maximo" ? `Ya tienes ${MAX} fotos en este spot.` : "Una foto no se pudo subir."); break; }
      ultimo = j;
    }
    setSubiendo("");
    if (ultimo) alCambiar(ultimo); else if (archivos.length > libres) alert(`Ya tienes ${MAX} fotos en este spot.`);
  };

  return (
    <section className="fx-grupo-fotos">
      {sinTitulo ? <p className="fx-muted fx-small">Arrastra o usa las flechas para cambiar el orden, sube más o bórralas. Solo tocas las tuyas.</p> : <h4>{slug ? <Link href={`/fotografos/spots/${slug}/`}>{nombre}</Link> : nombre} <span className="fx-muted fx-small">· {orden.length} de {MAX}</span></h4>}
      {orden.length > 0 && (
        <ul className="fx-mis-fotos">
          {orden.map((f, i) => (
            <li key={f.id} draggable className={arrastrando === i ? "fx-arrastrando" : ""}
              onDragStart={(e) => { setArrastrando(i); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); }}
              onDragOver={(e) => { if (arrastrando !== null) e.preventDefault(); }}
              onDrop={(e) => { e.preventDefault(); if (arrastrando !== null) mover(arrastrando, i); setArrastrando(null); }}
              onDragEnd={() => setArrastrando(null)}>
              <div className="fx-mf-img">
                <img src={f.mini} alt="" loading="lazy" draggable={false} />
                <span className="fx-mf-num">{i === 0 ? "Principal" : i + 1}</span>
                <span className={`fx-estado fx-estado-${f.estado}`}>{etiqueta[f.estado] ?? f.estado}</span>
              </div>
              <div className="fx-mf-botones">
                <button type="button" onClick={() => mover(i, i - 1)} disabled={i === 0} aria-label="Mover antes" title="Mover antes">←</button>
                <button type="button" onClick={() => mover(i, i + 1)} disabled={i === orden.length - 1} aria-label="Mover después" title="Mover después">→</button>
                <button type="button" className="fx-mf-txt" onClick={() => setAjustando(f)}>Encuadre</button>
                <button type="button" className="fx-mf-borrar" onClick={() => borrar(f.id)} aria-label="Borrar foto" title="Borrar">✕</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {ajustando && <Encuadre src={ajustando.url} inicial={ajustando.encuadre} alCancelar={() => setAjustando(null)} alListo={({ encuadre }) => guardarEncuadre(ajustando, encuadre)} />}
      {puedeSubir && orden.length < MAX && (
        <div className="fx-subir-mas">
          {subiendo ? <p className="fx-muted fx-small" role="status">{subiendo}</p> : (
            <ZonaArchivos compacta multiple accept="image/jpeg,image/png,image/webp" onArchivos={subir}
              titulo="Sube más fotos a este spot" ayuda={`Arrastra aquí o haz clic · te quedan ${MAX - orden.length}`} />
          )}
          <label className="fx-check fx-small"><input type="checkbox" checked={derechos} onChange={(e) => setDerechos(e.target.checked)} /> Las fotos son mías y doy permiso de mostrarlas en Hora Dorada.</label>
          <TusDerechos />
        </div>
      )}
    </section>
  );
}

// Fotos que no se publicaron (últimos 60 días), con el motivo: para entender qué pasó y subir otra mejor.
function FotosNoPublicadas({ fotos, alCambiar }: { fotos: MiFoto[]; alCambiar: (d: Datos) => void }) {
  const quitar = async (id: number) => {
    const { ok, j } = await mandar({ accion: "borrar_foto", id: String(id) });
    if (ok && j) alCambiar(j); else alert("No se pudo quitar.");
  };
  return (
    <div className="fx-rechazadas">
      <p><b>Fotos que no publicamos</b> · te decimos por qué, para que la próxima sí entre.</p>
      <ul>
        {fotos.map((f) => (
          <li key={f.id}>
            <img src={f.mini || f.url} alt="" loading="lazy" />
            <span>
              <b>{f.slug ? <Link href={`/fotografos/spots/${f.slug}/#sube-tu-foto`}>{f.spot}</Link> : f.spot}</b>
              <span className="fx-small">{f.motivo ? `Motivo: ${f.motivo}` : "No cumplió con lo que buscamos para el mapa."}</span>
              <button type="button" className="fx-link" onClick={() => quitar(f.id)}>Quitar de esta lista</button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Spots que la persona marcó como «Quiero ir» o «Ya fui».
function Guardados() {
  const [g, setG] = useState<{ quiero: Spot[]; fui: Spot[] } | null>(null);
  useEffect(() => {
    fetch("/api/spot-comunidad.php?guardados=1", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then(setG).catch(() => {});
  }, []);
  if (!g) return null;
  const lista = (titulo: string, spots: Spot[], vacio: string) => (
    <div>
      <h4>{titulo} <span className="fx-muted fx-small">({spots.length})</span></h4>
      {spots.length === 0 ? <p className="fx-muted fx-small">{vacio}</p> : (
        <ul className="fx-guardados">
          {spots.map((s) => (
            <li key={s.id}>
              <Link href={`/fotografos/spots/${s.slug}/`}>
                {s.mini ? <img src={s.mini} alt="" loading="lazy" /> : <span className="fx-spot-sinfoto" />}
                <b>{s.nombre}</b><span className="fx-muted fx-small">{[s.ciudad, s.entidad].filter(Boolean).join(", ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
  return (
    <section className="fx-guardados-wrap">
      <h3 className="fx-h4">Guardados</h3>
      {lista("Quiero ir", g.quiero, "Marca «Quiero ir» en cualquier spot del mapa para tenerlo aquí.")}
      {lista("Ya fui", g.fui, "Marca «Ya fui» en los spots donde ya fotografiaste.")}
    </section>
  );
}

// Spot en revisión: se corrige directo (todavía no está en el mapa), con los mismos datos que al proponerlo.
function EditarPendiente({ s, alGuardar }: { s: Spot; alGuardar: (d: Datos) => void }) {
  const [f, setF] = useState({ nombre: s.nombre, ciudad: s.ciudad, entidad: s.entidad, categoria: s.categoria, acceso: s.acceso, luz: s.luz, costo: s.costo, descripcion: s.descripcion });
  const [msg, setMsg] = useState("");
  const cambia = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { setF({ ...f, [k]: e.target.value }); setMsg(""); };
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg("Guardando…");
    const { ok, j } = await mandar({ accion: "editar", spot: String(s.id), ...f });
    if (ok && j) { alGuardar(j); setMsg("Guardado ✓"); } else setMsg(errSpot[j?.error ?? ""] ?? "No se pudo guardar.");
  };
  const opciones = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => <option key={k} value={k}>{v}</option>);
  return (
    <form className="fx-spot-form fx-completar-form" onSubmit={guardar}>
      <label>Nombre<input value={f.nombre} maxLength={120} onChange={cambia("nombre")} /></label>
      <div className="fx-completar-fila">
        <label>Ciudad<input value={f.ciudad} maxLength={80} onChange={cambia("ciudad")} /></label>
        <label>Estado<select value={f.entidad} onChange={cambia("entidad")}><option value="">Elige</option>{entidades.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>Tipo de lugar<select value={f.categoria} onChange={cambia("categoria")}><option value="">Elige</option>{opciones(categorias)}</select></label>
      </div>
      <label>Tips para fotografiar <span className="fx-muted">(mínimo 40 caracteres)</span><textarea rows={4} maxLength={2000} value={f.descripcion} onChange={cambia("descripcion")} /></label>
      <div className="fx-completar-fila">
        <label>Acceso<select value={f.acceso} onChange={cambia("acceso")}><option value="">Elige</option>{opciones(accesos)}</select></label>
        <label>Costo <span className="fx-muted">(si cobran)</span><input value={f.costo} maxLength={120} onChange={cambia("costo")} /></label>
        <label>Mejor luz<select value={f.luz} onChange={cambia("luz")}><option value="">No sé</option>{opciones(luces)}</select></label>
      </div>
      <div className="fx-ru-botones"><button className="fx-btn fx-btn-light">Guardar cambios</button><span className="fx-small fx-muted" role="status">{msg}</span></div>
    </form>
  );
}
