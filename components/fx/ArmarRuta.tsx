"use client";
// Armar o remezclar una ruta con spots del mapa. Se puede empezar de cero, de una ruta armada a mano (?base=slug),
// de la ruta de alguien más (?remezclar=codigo) o editar la propia (?c=codigo). Solo entran spots que existen;
// si falta uno, se da de alta (con foto y datos completos) y entra en cuanto se guarda, aunque siga en revisión.
// Lo que se va armando se guarda en el navegador: si hay que entrar o crear cuenta, no se pierde.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Migas from "./Migas";
import { useOrdenArrastre } from "./useOrdenArrastre";
import { km } from "@/lib/horaDorada";
import { MAX_PARADAS, medirParadas, urlRutaU, type ParadaU } from "@/lib/rutasUsuario";
import { cargarRutasCuradas } from "@/lib/rutasCuradas";
import { horasTexto, kmTexto } from "@/lib/rutas";

const Mapa = dynamic(() => import("./Mapa"), { ssr: false, loading: () => <div className="fx-mapa fx-mapa-carga" style={{ height: "100%" }} /> });

type S = ParadaU & { categoria?: string };
type Borrador = { titulo: string; descripcion: string; paradas: { id: number; nota: string }[] };
const LLAVE = "fx-ruta-borrador";
const errores: Record<string, string> = {
  titulo: "Ponle un nombre de al menos 4 letras.", paradas: "La ruta necesita al menos 2 paradas que estén en el mapa.", muchas: `Máximo ${MAX_PARADAS} paradas.`,
  limite: "Guardaste muchas veces seguidas: espera un rato.", origen: "No se pudo guardar desde aquí.",
};
const sinAcentos = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export default function ArmarRuta() {
  const [spots, setSpots] = useState<S[]>([]);
  const [sesion, setSesion] = useState<boolean | null>(null);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [paradas, setParadas] = useState<{ id: number; nota: string }[]>([]);
  const [faltan, setFaltan] = useState<string[]>([]);
  const [origen, setOrigen] = useState<{ base: string; codigo: string; nombre: string; editar: boolean }>({ base: "", codigo: "", nombre: "", editar: false });
  const [buscar, setBuscar] = useState("");
  const [msg, setMsg] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [listo, setListo] = useState(false);
  const clave = typeof location !== "undefined" ? location.search : "";

  // Carga spots (publicados + los propios en revisión) y el punto de partida.
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const base = q.get("base") ?? "", c = q.get("c") ?? "", remix = q.get("remezclar") ?? "";
    (async () => {
      const pub = await fetch("/api/spots.php").then((r) => r.json()).catch(() => ({ spots: [] }));
      const mios = await fetch("/api/mis-spots.php", { credentials: "same-origin" }).then((r) => { setSesion(r.ok); return r.ok ? r.json() : { spots: [] }; }).catch(() => ({ spots: [] }));
      const todos: S[] = [...(pub.spots ?? []), ...(mios.spots ?? []).filter((s: S) => s.estado === "pendiente")].filter((s: S) => s.lat != null);
      setSpots(todos);
      const porSlug = new Map(todos.map((s) => [s.slug, s]));
      let inicial: Borrador = { titulo: "", descripcion: "", paradas: [] };
      if (base) {
        const r = (await cargarRutasCuradas()).rutas.find((x) => x.slug === base);
        if (r) {
          inicial = { titulo: `Mi versión de ${r.titulo}`, descripcion: "", paradas: r.paradas.flatMap((p) => (p.spot && porSlug.get(p.spot) ? [{ id: porSlug.get(p.spot)!.id, nota: "" }] : [])) };
          setFaltan(r.paradas.filter((p) => !p.spot || !porSlug.get(p.spot)).map((p) => p.nombre));
          setOrigen({ base, codigo: "", nombre: r.titulo, editar: false });
        }
      } else if (c || remix) {
        const j = await fetch(`/api/rutas-usuario.php?c=${c || remix}`, { credentials: "same-origin" }).then((r) => r.json()).catch(() => null);
        if (j?.ok) {
          const r = j.ruta;
          const editar = !!c && r.mia;
          inicial = { titulo: editar ? r.titulo : `Mi versión de ${r.titulo}`, descripcion: editar ? r.descripcion : "", paradas: (r.paradas ?? []).map((p: ParadaU) => ({ id: p.id, nota: p.nota ?? "" })) };
          setOrigen({ base: editar ? r.base : `u:${r.codigo}`, codigo: editar ? r.codigo : "", nombre: r.titulo, editar });
        }
      }
      // Si había un borrador de esta misma ruta (por ejemplo, antes de entrar a su cuenta), se recupera.
      try {
        const b = JSON.parse(localStorage.getItem(LLAVE) ?? "null");
        if (b && b.clave === location.search) inicial = b.datos;
      } catch { /* nada */ }
      setTitulo(inicial.titulo); setDescripcion(inicial.descripcion); setParadas(inicial.paradas);
      setListo(true);
    })();
  }, []);

  useEffect(() => {
    if (!listo) return;
    try { localStorage.setItem(LLAVE, JSON.stringify({ clave, datos: { titulo, descripcion, paradas } })); } catch { /* nada */ }
  }, [listo, clave, titulo, descripcion, paradas]);

  const porId = useMemo(() => new Map(spots.map((s) => [s.id, s])), [spots]);
  const elegidas = paradas.map((p) => ({ ...porId.get(p.id)!, nota: p.nota })).filter((s) => s.id);
  const { km: total, horas, tramos, modo } = medirParadas(elegidas);
  const ids = new Set(paradas.map((p) => p.id));

  // Búsqueda por nombre o ciudad; sin búsqueda, los más cercanos a la ruta.
  const sugeridos = useMemo(() => {
    const libres = spots.filter((s) => !ids.has(s.id));
    const t = sinAcentos(buscar.trim());
    if (t.length >= 2) return libres.filter((s) => sinAcentos(`${s.nombre} ${s.ciudad} ${s.entidad}`).includes(t)).slice(0, 8);
    if (!elegidas.length) return [];
    const ult = elegidas[elegidas.length - 1];
    return libres.map((s) => ({ s, d: km(ult, s) })).filter((x) => x.d < 30).sort((a, b) => a.d - b.d).slice(0, 6).map((x) => x.s);
  }, [spots, buscar, paradas]); // eslint-disable-line react-hooks/exhaustive-deps

  const mover = (i: number, d: number) => setParadas((p) => { const n = [...p]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); return n; });
  const { arrastrando, asa } = useOrdenArrastre((de, a) => setParadas((p) => { const n = [...p]; const [x] = n.splice(de, 1); n.splice(a, 0, x); return n; }));
  const quitar = (i: number) => setParadas((p) => p.filter((_, k) => k !== i));
  const agregar = (s: S) => { if (paradas.length >= MAX_PARADAS) return setMsg(errores.muchas); setParadas((p) => [...p, { id: s.id, nota: "" }]); setBuscar(""); setMsg(""); };
  const nota = (i: number, v: string) => setParadas((p) => p.map((x, k) => (k === i ? { ...x, nota: v } : x)));

  const guardar = async () => {
    setMsg("");
    if (titulo.trim().length < 4) return setMsg(errores.titulo);
    if (paradas.length < 2) return setMsg(errores.paradas);
    setGuardando(true);
    const j = await fetch("/api/rutas-usuario.php", { method: "POST", credentials: "same-origin", body: new URLSearchParams({ accion: "guardar", codigo: origen.codigo, titulo, descripcion, base: origen.base, paradas: JSON.stringify(paradas) }) })
      .then((r) => r.json()).catch(() => null);
    setGuardando(false);
    if (j?.error === "sesion") { setSesion(false); return; }
    if (!j?.ok) return setMsg(errores[j?.error] ?? "No se pudo guardar. Intenta de nuevo.");
    try { localStorage.removeItem(LLAVE); } catch { /* nada */ }
    location.assign(urlRutaU(j.codigo));
  };

  const puntos = elegidas.map((s, i) => ({ id: String(s.id), lat: s.lat, lng: s.lng, tipo: "libre" as const, titulo: `${i + 1}. ${s.nombre}`, href: `/fotografos/spots/${s.slug}/`, mini: s.mini, num: i + 1 }));

  return (
    <>
      <Migas ruta={[{ href: "/fotografos/rutas/", nombre: "Rutas" }, { nombre: origen.editar ? "Editar ruta" : "Arma tu ruta" }]} />
      <div className="fx-detail-head">
        <div>
          <p className="fx-eyebrow">{origen.editar ? "Editar tu ruta" : origen.nombre ? `Remezcla de ${origen.nombre}` : "Arma tu ruta"}</p>
          <h1 className="fx-h1">{origen.editar ? "Ajusta tu ruta" : <>Tu ruta, <em>tus paradas</em></>}</h1>
          <p className="fx-lead fx-lead-dark">Elige spots del mapa, ordénalos como los harías y compártela. Se ve con su link; si queda buena, pide que sea oficial.</p>
        </div>
      </div>
      {!listo ? <p className="fx-muted">Cargando spots…</p> : (
        <div className="fx-ar">
          <div className="fx-ar-editor">
            <label className="fx-ar-campo"><span>Nombre de la ruta</span><input value={titulo} maxLength={90} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej. Murales de la Roma al atardecer" /></label>
            <label className="fx-ar-campo"><span>De qué va <small>(opcional; para ser oficial, al menos 40 caracteres)</small></span><textarea value={descripcion} maxLength={400} rows={3} onChange={(e) => setDescripcion(e.target.value)} placeholder="Qué se fotografía, a qué hora conviene salir, qué llevar…" /></label>

            <h2 className="fx-h3">Paradas <small className="fx-muted">{paradas.length} de {MAX_PARADAS}</small></h2>
            {faltan.length > 0 && <p className="fx-ar-aviso">Estas paradas de la ruta original todavía no están en el mapa: <b>{faltan.join(", ")}</b>. Si tienes fotos, <Link href="/fotografos/spots/agregar/" target="_blank">dalas de alta</Link> y luego agrégalas aquí.</p>}
            {!elegidas.length && <p className="fx-muted">Todavía no hay paradas. Busca un spot abajo para empezar.</p>}
            {elegidas.length > 1 && <p className="fx-muted fx-small">Arrastra cada parada desde su número para cambiar el orden.</p>}
            <ol className="fx-ar-lista">
              {elegidas.map((s, i) => (
                <li key={s.id} data-orden={i} className={arrastrando === i ? "is-arrastra" : ""}>
                  <span className="fx-rc-num fx-asa" {...asa(i)} title="Arrastra para cambiar el orden" aria-label={`Arrastra para mover ${s.nombre}`}>{i + 1}</span>
                  {s.mini ? <img src={s.mini} alt="" /> : <span className="fx-ar-sinfoto" />}
                  <div className="fx-ar-info">
                    <b>{s.nombre}</b>{s.estado !== "publicado" && <small className="fx-muted"> · en revisión</small>}
                    <small className="fx-muted">{s.ciudad || s.entidad}{i > 0 ? ` · ${kmTexto(tramos[i - 1])} desde la anterior` : ""}</small>
                    <input value={paradas[i].nota} maxLength={200} onChange={(e) => nota(i, e.target.value)} placeholder="Tip para esta parada (opcional)" aria-label={`Tip para ${s.nombre}`} />
                  </div>
                  <div className="fx-ar-mover">
                    <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Subir ${s.nombre}`}>↑</button>
                    <button type="button" onClick={() => mover(i, 1)} disabled={i === elegidas.length - 1} aria-label={`Bajar ${s.nombre}`}>↓</button>
                    <button type="button" onClick={() => quitar(i)} aria-label={`Quitar ${s.nombre}`}>✕</button>
                  </div>
                </li>
              ))}
            </ol>

            <div className="fx-ar-agregar">
              <label className="fx-ar-campo"><span>Agregar parada</span><input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Busca un spot por nombre o ciudad" /></label>
              {sugeridos.length > 0 && <p className="fx-muted fx-small">{buscar.trim().length >= 2 ? "Resultados" : "Cerca de tu última parada"}</p>}
              <ul className="fx-ar-sugeridos">
                {sugeridos.map((s) => (
                  <li key={s.id}><button type="button" onClick={() => agregar(s)}>
                    {s.mini ? <img src={s.mini} alt="" /> : <span className="fx-ar-sinfoto" />}
                    <span><b>{s.nombre}</b><small className="fx-muted">{s.ciudad || s.entidad}{s.estado !== "publicado" ? " · en revisión" : ""}</small></span>
                    <span aria-hidden="true">+</span>
                  </button></li>
                ))}
              </ul>
              {buscar.trim().length >= 2 && !sugeridos.length && <p className="fx-muted fx-small">No está en el mapa.</p>}
              <p className="fx-small">¿Tu parada no está? <Link href="/fotografos/spots/agregar/" target="_blank">Dala de alta</Link>: necesita al menos una foto tuya, ubicación y tips. Entra a tu ruta en cuanto la mandas, y los demás la ven cuando se aprueba.</p>
            </div>
          </div>

          <aside className="fx-ar-lado">
            <div className="fx-rc-mapa">{elegidas.length ? <Mapa puntos={puntos} ruta alto="100%" /> : <div className="fx-ar-mapa-vacio">Tus paradas aparecen aquí</div>}</div>
            {elegidas.length > 0 && <ul className="fx-rc-datos"><li><b>{elegidas.length}</b> paradas</li>{elegidas.length > 1 && <li><b>{kmTexto(total)}</b> {modo}</li>}<li><b>~{horasTexto(horas)}</b></li></ul>}
            {sesion === false ? (
              <div className="fx-ar-sesion">
                <p><b>Para guardarla y compartirla, entra a tu cuenta.</b> Lo que armaste se queda guardado en este navegador: al entrar, la encuentras en tu panel, en «Mis rutas».</p>
                <Link href="/fotografos/cuenta/" className="fx-btn fx-btn-light">Entrar</Link>
                <Link href="/fotografos/spots/agregar/" className="fx-btn fx-btn-ghost">Crear cuenta</Link>
              </div>
            ) : (
              <button type="button" className="fx-btn fx-btn-light" onClick={guardar} disabled={guardando}>{guardando ? "Guardando…" : origen.editar ? "Guardar cambios" : "Guardar y compartir"}</button>
            )}
            {msg && <p className="fx-ar-error" role="alert">{msg}</p>}
          </aside>
        </div>
      )}
    </>
  );
}
