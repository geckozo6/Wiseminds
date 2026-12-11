"use client";
// Una ruta de la comunidad, por link. Quien la armó la puede editar, compartir, borrar y pedir que sea oficial.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import Migas from "./Migas";
import CompartirRutaU from "./CompartirRutaU";
import { useOrdenArrastre } from "./useOrdenArrastre";
import { estadosRuta, ligaMapsParadas, medirParadas, type RutaU } from "@/lib/rutasUsuario";
import { cargarRutasCuradas, rutasSemilla, type RutaCurada } from "@/lib/rutasCuradas";
import { horasTexto, kmTexto } from "@/lib/rutas";
import { luces } from "@/lib/spots";

const Mapa = dynamic(() => import("./Mapa"), { ssr: false, loading: () => <div className="fx-mapa fx-mapa-carga" style={{ height: "100%" }} /> });

const errores: Record<string, string> = {
  oficial_paradas: "Para que sea oficial necesita al menos 3 paradas y que todas ya estén publicadas en el mapa.",
  oficial_descripcion: "Para que sea oficial, escríbele una descripción de al menos 40 caracteres: de qué va y cuándo conviene hacerla.",
  sesion: "Tu sesión se venció: vuelve a entrar.",
};

export const codigoDeUrl = () => {
  const q = new URLSearchParams(location.search).get("c");
  const m = location.pathname.match(/\/rutas\/u\/([a-z0-9]{6,12})\/?$/);
  return q || m?.[1] || "";
};

export default function RutaUsuario() {
  const [r, setR] = useState<RutaU | null | undefined>(undefined);
  const [curadas, setCuradas] = useState<RutaCurada[]>(rutasSemilla);
  useEffect(() => { cargarRutasCuradas().then((d) => setCuradas(d.rutas)); }, []);
  const [msg, setMsg] = useState("");
  const [orden, setOrden] = useState<RutaU["paradas"] | null>(null);
  const { arrastrando, asa } = useOrdenArrastre((de, a) => setOrden((o) => { if (!o) return o; const n = [...o]; const [x] = n.splice(de, 1); n.splice(a, 0, x); return n; }));
  const cargar = (c: string, contar = false) =>
    fetch(`/api/rutas-usuario.php?c=${c}${contar ? "&v=1" : ""}`, { credentials: "same-origin" }).then((x) => x.json()).then((j) => setR(j.ok ? j.ruta : null)).catch(() => setR(null));
  useEffect(() => { const c = codigoDeUrl(); if (c) cargar(c, true); else setR(null); }, []);
  useEffect(() => { if (r) document.title = `${r.titulo} · Ruta de ${r.autor.nombre} | Hora Dorada`; }, [r]);

  if (r === undefined) return <p className="fx-muted" style={{ padding: "60px 0" }}>Cargando la ruta…</p>;
  if (r === null) return (
    <div className="fx-empty"><p>No encontramos esta ruta. Puede que su autor la haya borrado.</p><Link href="/fotografos/rutas/" className="fx-btn fx-btn-ghost">Ver todas las rutas</Link></div>
  );

  const p = orden ?? r.paradas ?? [];
  const editando = orden !== null;
  const cambio = editando && orden!.some((x, i) => x.id !== r.paradas?.[i]?.id);
  const guardarOrden = async () => {
    setMsg("Guardando…");
    const j = await fetch("/api/rutas-usuario.php", { method: "POST", credentials: "same-origin", body: new URLSearchParams({ accion: "guardar", codigo: r.codigo, titulo: r.titulo, descripcion: r.descripcion ?? "", base: r.base ?? "", paradas: JSON.stringify(p.map((x) => ({ id: x.id, nota: x.nota ?? "" }))) }) }).then((x) => x.json()).catch(() => null);
    if (!j?.ok) return setMsg(errores[j?.error] ?? "No se pudo guardar el orden.");
    setOrden(null); setMsg("Listo ✓ Orden guardado."); cargar(r.codigo);
  };
  const mover = (de: number, a: number) => setOrden((o) => { const n = [...(o ?? p)]; const [x] = n.splice(de, 1); n.splice(a, 0, x); return n; });
  const { km, horas, tramos, modo } = medirParadas(p);
  const base = curadas.find((x) => x.slug === r.base);
  const enRevision = p.filter((x) => x.estado !== "publicado").length;
  const accion = async (a: string, confirmar?: string) => {
    if (confirmar && !confirm(confirmar)) return;
    setMsg("");
    const j = await fetch("/api/rutas-usuario.php", { method: "POST", credentials: "same-origin", body: new URLSearchParams({ accion: a, codigo: r.codigo }) }).then((x) => x.json()).catch(() => null);
    if (!j?.ok) return setMsg(errores[j?.error] ?? "No se pudo. Intenta de nuevo.");
    if (a === "borrar") return location.assign("/fotografos/cuenta/?tab=rutas");
    if (a === "oficializar") setMsg("Listo: la revisamos y te avisamos por correo.");
    cargar(r.codigo);
  };
  const puntos = p.map((x, i) => ({ id: String(x.id), lat: x.lat, lng: x.lng, tipo: "libre" as const, titulo: `${i + 1}. ${x.nombre}`, href: `/fotografos/spots/${x.slug}/`, mini: x.mini, num: i + 1 }));

  return (
    <>
      <Migas ruta={[{ href: "/fotografos/rutas/", nombre: "Rutas" }, { nombre: r.titulo }]} />
      <div className="fx-detail-head">
        <div>
          <p className="fx-eyebrow">{r.estado === "oficial" ? "Ruta oficial de la comunidad" : "Ruta de la comunidad"} · por {r.autor.url ? <Link href={r.autor.url}>{r.autor.nombre}</Link> : r.autor.nombre}</p>
          <h1 className="fx-h1">{r.titulo}</h1>
          {r.descripcion && <p className="fx-lead fx-lead-dark">{r.descripcion}</p>}
          {base && <p className="fx-muted fx-small">Basada en la ruta <a href={`/fotografos/rutas/${base.slug}/`}>{base.titulo}</a></p>}
        </div>
      </div>

      {r.mia && (
        <div className="fx-ru-mia">
          <p><b>Es tu ruta.</b> {estadosRuta[r.estado]}{r.vistas ? ` · ${r.vistas.total} ${r.vistas.total === 1 ? "vista" : "vistas"} (${r.vistas.d30} en 30 días)` : ""}</p>
          {r.motivo && r.estado === "link" && <p className="fx-small">Lo que le falta para ser oficial: {r.motivo}</p>}
          {enRevision > 0 && <p className="fx-small">{enRevision === 1 ? "1 parada está" : `${enRevision} paradas están`} en revisión: solo tú las ves hasta que se aprueben.</p>}
          <div className="fx-ru-botones">
            <Link href={`/fotografos/rutas/armar/?c=${r.codigo}`} className="fx-btn fx-btn-ghost">Editar</Link>
            {p.length > 2 && !editando && <button type="button" className="fx-btn fx-btn-ghost" onClick={() => { setOrden([...(r.paradas ?? [])]); setMsg(""); }}>⇅ Reordenar paradas</button>}
            {r.estado === "link" && <button type="button" className="fx-btn fx-btn-ghost" onClick={() => accion("oficializar")}>Pedir que sea oficial</button>}
            <button type="button" className="fx-btn fx-btn-ghost" onClick={() => accion("borrar", "¿Borrar esta ruta? Su link deja de funcionar.")}>Borrar</button>
          </div>
          {msg && <p className="fx-small" role="status">{msg}</p>}
        </div>
      )}
      {editando && (
        <div className="fx-orden-barra is-on" role="status">
          <span><b>Arrastra las paradas</b> desde su número (o usa ↑ ↓). El mapa se actualiza en vivo.</span>
          <button type="button" className="fx-link" onClick={() => { setOrden(null); setMsg(""); }}>Cancelar</button>
          <button type="button" className="fx-btn fx-btn-accent fx-btn-chico" disabled={!cambio} onClick={guardarOrden}>Guardar orden</button>
        </div>
      )}

      <div className="fx-rc-cabeza">
        <ul className="fx-rc-datos">
          <li><b>{p.length}</b> paradas</li>
          {p.length > 1 && <li><b>{kmTexto(km)}</b> {modo}</li>}
          <li><b>~{horasTexto(horas)}</b> con tiempo para fotografiar</li>
        </ul>
        <div className="fx-ru-botones">
          <CompartirRutaU ruta={r} />
          <Link href={`/fotografos/rutas/armar/?remezclar=${r.codigo}`} className="fx-btn fx-btn-ghost">Remezclar</Link>
        </div>
      </div>

      <div className="fx-rc-cuerpo">
        <ol className={`fx-rc-paradas${editando ? " is-ordenando" : ""}`}>
          {p.map((x, i) => (
            <li key={x.id} id={`parada-${i + 1}`} data-orden={i} className={arrastrando === i ? "is-arrastra" : ""}>
              {editando ? <span className="fx-rc-num fx-asa" {...asa(i)} aria-label={`Arrastra para mover ${x.nombre}`}>{i + 1}</span> : <span className="fx-rc-num">{i + 1}</span>}
              {editando && <span className="fx-orden-flechas"><button type="button" disabled={i === 0} onClick={() => mover(i, i - 1)} aria-label="Subir">↑</button><button type="button" disabled={i === p.length - 1} onClick={() => mover(i, i + 1)} aria-label="Bajar">↓</button></span>}
              <figure className="fx-rc-foto">{x.mini ? <img src={x.mini} alt={x.nombre} loading="lazy" /> : <span className="fx-rc-sinfoto" aria-hidden="true" />}</figure>
              <div className="fx-rc-txt">
                {x.luz && <p className="fx-rc-momento">{luces[x.luz]}</p>}
                <h2>{x.estado === "publicado" ? <Link href={`/fotografos/spots/${x.slug}/`}>{x.nombre}</Link> : <>{x.nombre} <small className="fx-muted">(en revisión)</small></>}</h2>
                {x.nota && <p>{x.nota}</p>}
                {x.estado === "publicado" && <span className="fx-rc-acciones"><Link href={`/fotografos/spots/${x.slug}/`} className="fx-link-sutil">Fotos, acceso y cómo llegar →</Link><Link href={`/fotografos/spots/${x.slug}/#sube-tu-foto`} className="fx-rc-subir">¿Ya fuiste? Sube tu foto</Link></span>}
              </div>
              {i < p.length - 1 && <p className="fx-rc-tramo">{kmTexto(tramos[i])} hasta la siguiente</p>}
            </li>
          ))}
        </ol>
        <aside className="fx-rc-lado">
          <div className="fx-rc-mapa"><Mapa puntos={puntos} ruta alto="100%" /></div>
          {p.length > 1 && <a href={ligaMapsParadas(p, modo)} className="fx-btn fx-btn-accent" target="_blank" rel="noopener" data-externo>Abrir la ruta en Google Maps</a>}
          <p className="fx-muted fx-small">Ruta armada por la comunidad. Distancias aproximadas; los horarios y cobros de cada lugar cambian: confírmalos antes de ir.</p>
        </aside>
      </div>
      <p className="fx-fuentes"><Link href="/fotografos/rutas/">← Todas las rutas</Link> · <Link href="/fotografos/rutas/armar/">Arma tu propia ruta</Link></p>
    </>
  );
}
