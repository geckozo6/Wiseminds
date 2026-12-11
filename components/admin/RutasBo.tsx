"use client";
// Rutas curadas en el back: lista, orden, estado (publicada / borrador / oculta) y editor de textos y paradas.
// Cada parada es un spot del mapa. Un lugar que aún no está se agrega con su ubicación y al guardar se da de alta como spot. Las fotos se suben
// aquí o en la propia página de la ruta: en una parada de spot van al spot (varias, y se elige la ★ principal, que es la misma en
// la ruta y en el spot). Borrar, solo el admin y solo si no está publicada.
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { coordsDeLiga } from "@/lib/coordsGoogle";
import { enfoque, luces } from "@/lib/spots";
import Encuadre from "@/components/fx/Encuadre";
import { medir, type Momento, type ParadaCurada, type RutaCurada } from "@/lib/rutasCuradas";
import { horasTexto, kmTexto } from "@/lib/rutas";
import SelectorAutor, { type Autoria, type Yo } from "./SelectorAutor";
import { EditorSpot } from "./SpotsBo";
import ZonaArchivos from "@/components/fx/ZonaArchivos";
import { reducir } from "@/components/fx/reducir";
import { huella } from "@/lib/huella";

type FotoR = { url: string; credito: string; spotFotoId?: number; encuadre?: string | null };
type SFoto = { id: number; url: string; mini: string; estado: string; encuadre?: string | null; principal?: boolean; autor: { nombre: string } };
type Respuesta = { fotos?: Record<string, FotoR>; spotFotos?: Record<string, SFoto[]> };
const ERR_FOTO: Record<string, string> = { chica: "Muy chica: mínimo 1,000 px por lado.", tipo: "Usa JPG, PNG o WebP.", datos: "Guarda la ruta antes de subir fotos.", repetida: "Esa foto ya está en el spot: no se subió otra vez." };

const MapaRutaCurada = dynamic(() => import("@/components/fx/MapaRutaCurada"), { ssr: false });
const api = (init?: RequestInit) => fetch("/api/admin/rutas-curadas.php", { credentials: "same-origin", ...init });
const post = (body: unknown) => api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json()).catch(() => null);

type RutaBo = RutaCurada & { id: number; clienteId: number | null; autor: string; v30: number; fotos: number; actualizado: string; estado: "publicada" | "borrador" | "oculta" };
type SpotMini = { slug: string; nombre: string; ciudad: string; entidad: string; lat: number | null; lng: number | null; mini?: string };
const ESTADOS = { publicada: "Publicada", borrador: "Borrador", oculta: "Oculta" } as const;
const ERRORES: Record<string, string> = {
  titulo: "Ponle título (3 letras o más).", lugar: "Falta el lugar (ciudad y estado).", paradas: "Una ruta necesita al menos 2 paradas.",
  parada: "Hay una parada sin nombre.", ubicacion: "Hay una parada sin ubicación válida en México", spot: "Un spot de la ruta ya no está publicado",
  permiso: "Eso solo lo puede hacer un admin.", publicada: "Primero pásala a borrador u ocúltala.", sesion: "Tu sesión se venció: vuelve a entrar.",
};

export default function RutasBo({ yo }: { yo: Yo }) {
  const [rutas, setRutas] = useState<RutaBo[] | null>(null);
  const [editar, setEditar] = useState<RutaBo | "nueva" | null>(null);
  const [vuelta, setVuelta] = useState(0); // al guardar, el editor se vuelve a montar con la ruta como quedó
  const cargar = () => api().then((r) => r.json()).then((j) => { setRutas(j.rutas ?? []); return (j.rutas ?? []) as RutaBo[]; }).catch(() => { setRutas([]); return []; });
  useEffect(() => {
    cargar().then((rs) => { const r = new URLSearchParams(location.search).get("r"); const x = rs.find((y) => y.slug === r); if (x) setEditar(x); });
  }, []);
  const accion = async (body: Record<string, unknown>) => {
    const j = await post(body);
    if (j?.ok) setRutas(j.rutas); else alert(ERRORES[j?.error] ?? "No se pudo.");
  };
  const mover = (i: number, d: number) => {
    if (!rutas) return;
    const n = [...rutas]; [n[i], n[i + d]] = [n[i + d], n[i]];
    setRutas(n);
    accion({ accion: "orden", ids: n.map((r) => r.id) });
  };

  if (!rutas) return <p className="sl-muted">Cargando…</p>;
  if (editar) return <Editor key={editar === "nueva" ? "nueva" : `${editar.id}-${vuelta}`} yo={yo} ruta={editar === "nueva" ? null : editar}
    alCerrar={(rs) => { if (rs) setRutas(rs); setEditar(null); }}
    alGuardar={(rs, id) => { setRutas(rs); setVuelta(vuelta + 1); setEditar(rs.find((x) => x.id === id) ?? null); }} />;
  return (
    <div>
      <div className="bo-filtros">
        <button className="is-on" onClick={() => setEditar("nueva")}>+ Nueva ruta</button>
        <span className="sl-muted">Las fotos de cada parada se suben en la página de la ruta: ábrela con tu sesión y verás el modo edición.</span>
      </div>
      <table className="bo-tabla">
        <thead><tr><th>Orden</th><th>Ruta</th><th>Paradas</th><th>Fotos</th><th>Vistas 30 d</th><th>Firma</th><th>Estado</th><th /></tr></thead>
        <tbody>
          {rutas.map((r, i) => (
            <tr key={r.id}>
              <td className="bo-orden">
                <button disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir">↑</button>
                <button disabled={i === rutas.length - 1} onClick={() => mover(i, 1)} aria-label="Bajar">↓</button>
              </td>
              <td><b>{r.titulo}</b><br /><small className="sl-muted">{r.lugar} · {r.modo} · {r.actualizado}</small></td>
              <td>{r.paradas.length}</td><td>{r.fotos || "—"}</td><td>{r.v30}</td><td>{r.autor}</td>
              <td>
                <select value={r.estado} onChange={(e) => accion({ accion: "estado", id: r.id, estado: e.target.value })} aria-label="Estado">
                  {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </td>
              <td className="bo-acciones">
                <button className="sl-btn sl-btn-ghost" onClick={() => setEditar(r)}>Editar</button>
                <a className="sl-btn sl-btn-ghost" href={`/fotografos/rutas/${r.slug}/`} target="_blank" rel="noopener">Ver y fotos ↗</a>
                {yo.rol === "admin" && r.estado !== "publicada" && <button className="sl-btn sl-btn-ghost" onClick={() => confirm(`¿Borrar «${r.titulo}» y sus fotos? No se puede deshacer.`) && accion({ accion: "borrar", id: r.id })}>Borrar</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Parada en el editor: los lugares que aún no son spot (o no se han guardado) juntan sus fotos aquí y se suben al guardar.
type ParadaEd = ParadaCurada & { _fotos?: File[] };

function Editor({ yo, ruta, alCerrar, alGuardar }: { yo: Yo; ruta: RutaBo | null; alCerrar: (rutas?: RutaBo[]) => void; alGuardar: (rutas: RutaBo[], id: number) => void }) {
  const [fotos, setFotos] = useState<Record<string, FotoR>>({});
  const [spotFotos, setSpotFotos] = useState<Record<string, SFoto[]>>({});
  const tomar = (j: Respuesta) => { setFotos(j.fotos ?? {}); setSpotFotos(j.spotFotos ?? {}); };
  const [firmaFotos, setFirmaFotos] = useState<Autoria>({ autor: "", credito: "" });
  const [spotAbierto, setSpotAbierto] = useState<string | null>(null);
  useEffect(() => { if (ruta) fetch(`/api/rutas.php?r=${ruta.slug}`, { credentials: "same-origin" }).then((r) => r.json()).then((j) => j.ok && tomar(j)).catch(() => {}); }, [ruta, spotAbierto]);
  const [f, setF] = useState({ titulo: ruta?.titulo ?? "", lugar: ruta?.lugar ?? "", modo: ruta?.modo ?? "a pie", resumen: ruta?.resumen ?? "", cuando: ruta?.cuando ?? "", ojo: ruta?.ojo ?? "", estado: ruta?.estado ?? "borrador" });
  const [paradas, setParadas] = useState<ParadaEd[]>(ruta?.paradas ?? []);
  const [autoria, setAutoria] = useState<Autoria>({ autor: ruta ? (ruta.clienteId ? String(ruta.clienteId) : "ninguno") : "", credito: "" });
  const [spots, setSpots] = useState<SpotMini[]>([]);
  // Las fotos van amarradas a la clave de cada parada, que nace al guardar la ruta.
  // En una parada de spot (ya guardada como tal) las fotos son las del spot.
  const foto = (i: number) => {
    const p = paradas[i];
    if (!ruta || p.clave === undefined || !p.spot || !spotFotos[p.clave]) return <FotosPorSubir fotos={p._fotos ?? []} alCambiar={(x) => cambiar(i, { _fotos: x })} />;
    return <FotosSpotBo ruta={ruta.slug} parada={p.clave} fotos={spotFotos[p.clave]} autoria={firmaFotos} alCambiar={tomar} />;
  };
  // Para la portada se puede elegir cualquier foto publicada de los spots de la ruta (la ★ de cada parada primero).
  const opcionesPortada = Object.values(spotFotos).flatMap((l) => l.filter((x) => x.estado === "publicada"))
    .sort((a, b) => Number(!!b.principal) - Number(!!a.principal));

  const [buscar, setBuscar] = useState("");
  const [msg, setMsg] = useState("");
  const [guardando, setGuardando] = useState(false);
  useEffect(() => { fetch("/api/spots.php").then((r) => r.json()).then((j) => setSpots((j.spots ?? []).filter((s: SpotMini) => s.lat != null))).catch(() => {}); }, []);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const cambiar = (i: number, x: Partial<ParadaEd>) => setParadas(paradas.map((p, j) => (j === i ? { ...p, ...x } : p)));
  const mover = (i: number, d: number) => { const n = [...paradas]; [n[i], n[i + d]] = [n[i + d], n[i]]; setParadas(n); };
  const t = buscar.trim().toLowerCase();
  const resultados = useMemo(() => (t.length < 2 ? [] : spots.filter((s) => `${s.nombre} ${s.ciudad} ${s.entidad}`.toLowerCase().includes(t)).slice(0, 8)), [spots, t]);
  const validas = paradas.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && (p.lat !== 0 || p.lng !== 0));
  const medida = validas.length > 1 ? medir({ ...f, slug: "", paradas: validas } as RutaCurada) : null;

  const guardar = async () => {
    setGuardando(true); setMsg("");
    const j = await post({ accion: "guardar", id: ruta?.id ?? 0, ...f, autor: autoria.autor, paradas: paradas.map(({ _fotos, ...p }) => p) });
    if (!j?.ok) { setGuardando(false); return setMsg((ERRORES[j?.error] ?? "No se pudo guardar.") + (j?.detalle ? `: ${j.detalle}` : "")); }
    // Ya guardada, cada lugar nuevo es spot: se le suben las fotos que se juntaron (mismo orden de paradas).
    const nueva = (j.rutas as RutaBo[]).find((x) => x.id === j.id);
    const fallas: string[] = [];
    if (nueva) for (const [i, p] of paradas.entries()) {
      const clave = nueva.paradas[i]?.clave;
      if (!p._fotos?.length || !clave) continue;
      const r = await subirFotos(nueva.slug, clave, p._fotos, firmaFotos);
      if (!r?.ok && r?.error !== "repetida") fallas.push(`${nueva.paradas[i].nombre}: ${ERR_FOTO[r?.error] ?? "no se subieron las fotos"}`);
    }
    setGuardando(false);
    if (fallas.length) alert(`La ruta se guardó, pero:\n${fallas.join("\n")}`);
    alGuardar(j.rutas, j.id);
  };

  return (
    <div className="bo-spot sl-card">
      <div className="bo-acciones"><button className="sl-btn sl-btn-ghost" onClick={() => alCerrar()}>← Volver a las rutas</button>
        {ruta && <a className="sl-btn sl-btn-ghost" href={`/fotografos/rutas/${ruta.slug}/`} target="_blank" rel="noopener">Ver y subir fotos ↗</a>}</div>
      <h3 className="bo-sub">{ruta ? `Editar «${ruta.titulo}»` : "Nueva ruta"}</h3>
      <div className="bo-spot-grid">
        <div>
          <label>Título<input value={f.titulo} maxLength={120} onChange={set("titulo")} placeholder="Palacios del Centro Histórico" /></label>
          <div className="bo-dos">
            <label>Lugar<input value={f.lugar} maxLength={120} onChange={set("lugar")} placeholder="Ciudad de México" /></label>
            <label>Se recorre<select value={f.modo} onChange={set("modo")}><option value="a pie">a pie</option><option value="en coche">en coche</option></select></label>
            <label>Estado<select value={f.estado} onChange={set("estado")}>{Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          </div>
          <label>Resumen<textarea rows={2} maxLength={600} value={f.resumen} onChange={set("resumen")} placeholder="De dónde a dónde y qué se fotografía." /></label>
          <label>Cuándo ir<textarea rows={2} maxLength={600} value={f.cuando} onChange={set("cuando")} /></label>
          <label>Antes de salir (opcional)<textarea rows={2} maxLength={600} value={f.ojo} onChange={set("ojo")} placeholder="Permisos, cobros, horarios…" /></label>
          <SelectorAutor sinTexto etiqueta="Firma de la ruta" inicial={ruta ? { clienteId: ruta.clienteId, nombre: ruta.autor } : undefined} onCambio={setAutoria} />
          {ruta && <p className="sl-muted">Link: /fotografos/rutas/{ruta.slug}/ (no cambia aunque cambies el título).</p>}
        </div>
        <div>
          <div className="bo-rc-mapa">{validas.length > 0 ? <MapaRutaCurada paradas={validas} /> : <p className="sl-muted">Agrega paradas para ver el recorrido.</p>}</div>
          {medida && <p className="sl-muted">{validas.length} paradas · {kmTexto(medida.km)} {f.modo} · ~{horasTexto(medida.horas)}</p>}
        </div>
      </div>

      <h4 className="bo-sub">Fotos</h4>
      <div className="bo-rf-cabeza">
        <div><span className="bo-etq">Portada de la ruta</span>{ruta
          ? <FotoRutaBo ruta={ruta.slug} parada="" foto={fotos[""]} autoria={firmaFotos} alSubir={setFotos} opciones={opcionesPortada} />
          : <p className="sl-muted bo-rf-nota">Guarda la ruta para elegir su portada.</p>}</div>
        <div>
          <SelectorAutor etiqueta="Firma de las fotos que subas aquí" onCambio={setFirmaFotos} />
          <p className="sl-muted">Arrastra fotos sobre la portada o sobre cualquier parada, o haz clic para elegirlas. En las paradas que son spot, las fotos se suman al spot y la ★ principal es la que sale en la ruta y en el spot.</p>
        </div>
      </div>

      <h4 className="bo-sub">Paradas, en orden</h4>
      <ol className="bo-paradas">
        {paradas.map((p, i) => (
          <li key={p.clave ?? `${i}-${p.spot ?? p.nombre}`}>
            <div className="bo-parada-top">
              <b>{i + 1}.</b>
              <input value={p.nombre} onChange={(e) => cambiar(i, { nombre: e.target.value })} aria-label="Nombre de la parada" />
              <select value={p.momento} onChange={(e) => cambiar(i, { momento: e.target.value as Momento })} aria-label="Mejor momento">
                {Object.entries(luces).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <button disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir">↑</button>
              <button disabled={i === paradas.length - 1} onClick={() => mover(i, 1)} aria-label="Bajar">↓</button>
              <button onClick={() => confirm("¿Quitar esta parada de la ruta?") && setParadas(paradas.filter((_, j) => j !== i))}>Quitar</button>
            </div>
            <div className="bo-parada-cuerpo">
              {foto(i)}
              <div>
                <small className="sl-muted">{p.spot ? <>Spot del mapa: <a href={`/fotografos/spots/${p.spot}/`} target="_blank" rel="noopener">{p.spot}</a>
                  {" · "}<button type="button" className="bo-link" onClick={() => setSpotAbierto(p.spot!)}>Editar spot completo</button></> : <UbicacionLibre p={p} onCambio={(lat, lng) => cambiar(i, { lat, lng })} />}</small>
                <textarea rows={3} maxLength={400} value={p.nota} onChange={(e) => cambiar(i, { nota: e.target.value })} placeholder="Qué fotografiar aquí y por qué a esa hora." />
              </div>
            </div>
          </li>
        ))}
      </ol>
      <div className="bo-agregar">
        <label>Agregar un spot del mapa<input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Busca por nombre o ciudad" /></label>
        {resultados.length > 0 && (
          <ul className="bo-resultados">
            {resultados.map((s) => (
              <li key={s.slug}><button onClick={() => { setParadas([...paradas, { nombre: s.nombre, spot: s.slug, lat: s.lat!, lng: s.lng!, momento: "todo", nota: "" }]); setBuscar(""); }}>
                {s.mini && <img src={s.mini} alt="" />}<span>{s.nombre}<small>{[s.ciudad, s.entidad].filter(Boolean).join(", ")}</small></span></button></li>
            ))}
          </ul>
        )}
        <button className="sl-btn sl-btn-ghost" onClick={() => setParadas([...paradas, { nombre: "", lat: NaN, lng: NaN, momento: "todo", nota: "" }])}>+ Lugar que aún no está en el mapa</button>
      </div>
      {spotAbierto && (
        <div className="bo-modal" role="dialog" aria-modal="true" aria-label="Editar spot" onClick={(e) => e.target === e.currentTarget && setSpotAbierto(null)}>
          <div className="bo-modal-caja">
            <div className="bo-acciones"><b>Spot: {spotAbierto}</b><button className="sl-btn sl-btn-ghost" onClick={() => setSpotAbierto(null)}>Cerrar</button></div>
            <EditorSpot slug={spotAbierto} yo={yo} />
          </div>
        </div>
      )}
      {msg && <p className="q-alert" role="alert">{msg}</p>}
      <div className="bo-acciones">
        <button className="sl-btn sl-btn-primary" disabled={guardando} onClick={guardar}>{guardando ? "Guardando…" : ruta ? "Guardar cambios" : "Crear ruta"}</button>
        <button className="sl-btn sl-btn-ghost" onClick={() => alCerrar()}>Cancelar</button>
      </div>
    </div>
  );
}

// Ubicación de un lugar libre: liga de Google Maps o «lat, lng».
function UbicacionLibre({ p, onCambio }: { p: ParadaCurada; onCambio: (lat: number, lng: number) => void }) {
  const tiene = Number.isFinite(p.lat) && Number.isFinite(p.lng);
  const [t, setT] = useState(tiene ? `${p.lat}, ${p.lng}` : "");
  const [error, setError] = useState(false);
  const leer = async (v: string) => {
    const m = v.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
    let c: [number, number] | null = m ? [Number(m[1]), Number(m[2])] : coordsDeLiga(v);
    if (!c && v.startsWith("http")) {
      const j = await fetch("/api/admin/spots.php", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion: "resolver", url: v }) }).then((r) => r.json()).catch(() => null);
      if (j?.lat != null) c = [j.lat, j.lng];
    }
    setError(!c);
    if (c) { onCambio(c[0], c[1]); setT(`${c[0]}, ${c[1]}`); }
  };
  return (
    <span className="bo-libre">Lugar nuevo: al guardar se da de alta como spot del mapa · ubicación:{" "}
      <input value={t} onChange={(e) => setT(e.target.value)} onBlur={(e) => leer(e.target.value)} placeholder="Liga de Google Maps o 19.4326, -99.1332" />
      {error && <b> no reconozco esa ubicación</b>}
    </span>
  );
}

// Portada de la ruta: una de las fotos de sus spots (por referencia, ★ la elegida) o una que se sube aparte.
function FotoRutaBo({ ruta, parada, foto, autoria, alSubir, opciones = [] }: { ruta: string; parada: string; foto?: FotoR; autoria: Autoria; alSubir: (f: Record<string, FotoR>) => void; opciones?: SFoto[] }) {
  const [estado, setEstado] = useState("");
  const elegida = foto?.spotFotoId ?? null;
  const [ajustar, setAjustar] = useState(false);
  const encuadrar = async (e: string | null) => {
    setAjustar(false); setEstado("Guardando…");
    const j = await fetch("/api/rutas.php", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion: "encuadre", ruta, parada, encuadre: e ?? "" }) }).then((r) => r.json()).catch(() => null);
    if (j?.ok) { alSubir(j.fotos ?? {}); setEstado("✓ Encuadre guardado."); } else setEstado("No se pudo guardar.");
  };
  const elegir = async (x: SFoto) => {
    setEstado("Cambiando…");
    const j = await fetch("/api/rutas.php", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion: "elegir", ruta, parada, foto_id: x.id }) }).then((r) => r.json()).catch(() => null);
    if (j?.ok) { alSubir(j.fotos ?? {}); setEstado("✓ Portada cambiada."); } else setEstado("No se pudo cambiar.");
  };
  const subir = async (archivos: File[]) => {
    const a = archivos[0];
    if (!a) return;
    setEstado("Subiendo…");
    const f = new FormData();
    Object.entries({ accion: "subir", ruta, parada, ...autoria }).forEach(([k, v]) => f.append(k, v));
    f.append("foto", await reducir(a, 2400).catch(() => a), "foto.jpg");
    const j = await fetch("/api/rutas.php", { method: "POST", credentials: "same-origin", body: f }).then((r) => r.json()).catch(() => null);
    if (j?.ok) { alSubir(j.fotos ?? {}); setEstado("Lista."); } else setEstado(ERR_FOTO[j?.error] ?? "No se pudo subir.");
  };
  const ver = foto?.url;
  return (
    <div className="bo-rf">
      {ver ? <img src={ver} alt="" style={enfoque(foto?.encuadre)} /> : <span className="bo-rf-vacia" />}
      <small className="sl-muted">{foto ? `Foto: ${foto.credito}` : "Sin foto"}{estado && ` · ${estado}`}</small>
      {ver && <button type="button" className="bo-link bo-rf-ajustar" onClick={() => setAjustar(true)}>Ajustar encuadre</button>}
      {ajustar && ver && <Encuadre estilo="sl" src={ver} inicial={foto?.encuadre} titulo="Qué parte de la foto se ve" alCancelar={() => setAjustar(false)} alListo={({ encuadre }) => encuadrar(encuadre)} />}
      {opciones.length > 0 && (<>
        <small className="sl-muted">Elige una de las fotos de la ruta:</small>
        <div className="bo-rf-tira" role="group" aria-label="Elegir portada de las fotos de la ruta">
          {opciones.map((x) => (
            <button key={x.id} type="button" className={x.id === elegida ? "is-principal" : ""} title={`Usar de portada · ${x.autor.nombre}`} onClick={() => x.id !== elegida && elegir(x)}>
              <img src={x.mini} alt="" />{x.id === elegida && <span>★</span>}
            </button>
          ))}
        </div>
      </>)}
      <ZonaArchivos accept="image/jpeg,image/png,image/webp" compacta titulo={foto ? "O sube otra" : "O sube una"} onArchivos={subir} />
    </div>
  );
}

// Fotos de un lugar que aún no es spot (o de una ruta sin guardar): se juntan aquí y se suben al guardar la ruta.
function FotosPorSubir({ fotos, alCambiar }: { fotos: File[]; alCambiar: (f: File[]) => void }) {
  const urls = useMemo(() => fotos.map((f) => URL.createObjectURL(f)), [fotos]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  return (
    <div className="bo-rf">
      {urls[0] ? <img src={urls[0]} alt="" /> : <span className="bo-rf-vacia" />}
      <small className="sl-muted">{fotos.length ? `${fotos.length} foto${fotos.length > 1 ? "s" : ""} lista${fotos.length > 1 ? "s" : ""}: se suben al guardar la ruta` : "Sin fotos aún"}</small>
      {fotos.length > 1 && (
        <div className="bo-rf-tira" role="group" aria-label="Fotos por subir">
          {urls.map((u, k) => (
            <button key={u} type="button" className={k === 0 ? "is-principal" : ""} title={k === 0 ? "Principal" : "Hacer principal"}
              onClick={() => k && alCambiar([fotos[k], ...fotos.filter((_, n) => n !== k)])}>
              <img src={u} alt="" />{k === 0 && <span>★</span>}
            </button>
          ))}
        </div>
      )}
      {fotos.length > 0 && <button type="button" className="bo-link" onClick={() => alCambiar([])}>Quitar fotos</button>}
      <ZonaArchivos accept="image/jpeg,image/png,image/webp" multiple compacta titulo="Subir fotos al spot" ayuda="Se suben al guardar" onArchivos={(a) => alCambiar([...fotos, ...a].slice(0, 12))} />
    </div>
  );
}

// Sube fotos al spot de una parada ya guardada.
async function subirFotos(ruta: string, parada: string, archivos: File[], autoria: Autoria) {
  const f = new FormData();
  Object.entries({ accion: "subir", ruta, parada, ...autoria }).forEach(([k, v]) => f.append(k, v));
  for (const a of archivos.slice(0, 12)) f.append("huella[]", await huella(a));
  for (const a of archivos.slice(0, 12)) f.append("fotos[]", await reducir(a, 2400).catch(() => a), "foto.jpg");
  return fetch("/api/rutas.php", { method: "POST", credentials: "same-origin", body: f }).then((r) => r.json()).catch(() => null);
}

// Fotos del spot de una parada: se suben varias (arrastrar o elegir) y se toca una miniatura para hacerla la ★ principal,
// que es la que sale en la ruta y en el spot.
function FotosSpotBo({ ruta, parada, fotos, autoria, alCambiar }: { ruta: string; parada: string; fotos: SFoto[]; autoria: Autoria; alCambiar: (j: Respuesta) => void }) {
  const [estado, setEstado] = useState("");
  const mandar = async (datos: Record<string, string>, archivos: File[] = []) => {
    const f = new FormData();
    Object.entries({ ruta, parada, ...datos }).forEach(([k, v]) => f.append(k, v));
    for (const a of archivos.slice(0, 12)) f.append("huella[]", await huella(a));
    for (const a of archivos.slice(0, 12)) f.append("fotos[]", await reducir(a, 2400).catch(() => a), "foto.jpg");
    const j = await fetch("/api/rutas.php", { method: "POST", credentials: "same-origin", body: f }).then((r) => r.json()).catch(() => null);
    if (j?.ok) { alCambiar(j); setEstado(j.subidas ? `✓ ${j.subidas} subida${j.subidas > 1 ? "s" : ""}${j.repetidas ? `, ${j.repetidas} repetida${j.repetidas > 1 ? "s" : ""} omitida${j.repetidas > 1 ? "s" : ""}` : ""}` : "✓ Listo."); } else setEstado(ERR_FOTO[j?.error] ?? "No se pudo guardar.");
  };
  const principal = (fotos.find((x) => x.principal) ?? fotos.find((x) => x.estado === "publicada"))?.id;
  const vista = fotos.find((x) => x.id === principal);
  const [ajustar, setAjustar] = useState(false);
  return (
    <div className="bo-rf">
      {vista ? <img src={vista.mini} alt="" /> : <span className="bo-rf-vacia" />}
      {vista && <button type="button" className="bo-link bo-rf-ajustar" onClick={() => setAjustar(true)}>Ajustar encuadre de la ★</button>}
      {ajustar && vista && <Encuadre estilo="sl" src={vista.url} inicial={vista.encuadre} titulo="Qué parte de la foto se ve" ayuda="Es el mismo encuadre en la ruta, en el mapa y en la ficha del spot."
        alCancelar={() => setAjustar(false)} alListo={({ encuadre }) => { setAjustar(false); setEstado("Guardando…"); mandar({ accion: "encuadre", foto_id: String(vista.id), encuadre: encuadre ?? "" }); }} />}
      <small className="sl-muted">{fotos.length ? `${fotos.length} foto${fotos.length > 1 ? "s" : ""} del spot${vista ? ` · principal de ${vista.autor.nombre}` : ""}` : "El spot no tiene fotos"}{estado && ` · ${estado}`}</small>
      {fotos.length > 1 && (
        <div className="bo-rf-tira" role="group" aria-label="Elegir foto principal">
          {fotos.map((x) => (
            <button key={x.id} type="button" className={x.id === principal ? "is-principal" : ""} disabled={x.estado !== "publicada"}
              title={x.id === principal ? "Principal" : x.estado !== "publicada" ? "Pendiente de aprobar" : "Hacer principal"}
              onClick={() => x.id !== principal && mandar({ accion: "principal", foto_id: String(x.id) })}>
              <img src={x.mini} alt="" />{x.id === principal && <span>★</span>}
            </button>
          ))}
        </div>
      )}
      <ZonaArchivos accept="image/jpeg,image/png,image/webp" multiple compacta titulo="Subir fotos al spot" ayuda="Varias a la vez" onArchivos={(a) => { setEstado("Subiendo…"); mandar({ accion: "subir", ...autoria }, a); }} />
    </div>
  );
}
