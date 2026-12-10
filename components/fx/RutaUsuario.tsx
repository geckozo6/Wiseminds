"use client";
// Una ruta de la comunidad, por link. Quien la armó la puede editar, compartir, borrar y pedir que sea oficial.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import Migas from "./Migas";
import Compartir from "./Compartir";
import { estadosRuta, ligaMapsParadas, medirParadas, type RutaU } from "@/lib/rutasUsuario";
import { rutasCuradas } from "@/lib/rutasCuradas";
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
  const [msg, setMsg] = useState("");
  const cargar = (c: string, contar = false) =>
    fetch(`/api/rutas-usuario.php?c=${c}${contar ? "&v=1" : ""}`, { credentials: "same-origin" }).then((x) => x.json()).then((j) => setR(j.ok ? j.ruta : null)).catch(() => setR(null));
  useEffect(() => { const c = codigoDeUrl(); if (c) cargar(c, true); else setR(null); }, []);
  useEffect(() => { if (r) document.title = `${r.titulo} · Ruta de ${r.autor.nombre} | Hora Dorada`; }, [r]);

  if (r === undefined) return <p className="fx-muted" style={{ padding: "60px 0" }}>Cargando la ruta…</p>;
  if (r === null) return (
    <div className="fx-empty"><p>No encontramos esta ruta. Puede que su autor la haya borrado.</p><Link href="/fotografos/rutas/" className="fx-btn fx-btn-ghost">Ver todas las rutas</Link></div>
  );

  const p = r.paradas ?? [];
  const { km, horas, tramos, modo } = medirParadas(p);
  const base = rutasCuradas.find((x) => x.slug === r.base);
  const enRevision = p.filter((x) => x.estado !== "publicado").length;
  const fotos = p.flatMap((x) => (x.mini ? [x.mini.replace("&t=1", "").replace("t=1&", "")] : [])).slice(0, 3);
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
          {base && <p className="fx-muted fx-small">Basada en la ruta <Link href={`/fotografos/rutas/${base.slug}/`}>{base.titulo}</Link></p>}
        </div>
      </div>

      {r.mia && (
        <div className="fx-ru-mia">
          <p><b>Es tu ruta.</b> {estadosRuta[r.estado]}{r.vistas ? ` · ${r.vistas.total} ${r.vistas.total === 1 ? "vista" : "vistas"} (${r.vistas.d30} en 30 días)` : ""}</p>
          {r.motivo && r.estado === "link" && <p className="fx-small">Lo que le falta para ser oficial: {r.motivo}</p>}
          {enRevision > 0 && <p className="fx-small">{enRevision === 1 ? "1 parada está" : `${enRevision} paradas están`} en revisión: solo tú las ves hasta que se aprueben.</p>}
          <div className="fx-ru-botones">
            <Link href={`/fotografos/rutas/armar/?c=${r.codigo}`} className="fx-btn fx-btn-ghost">Editar</Link>
            {r.estado === "link" && <button type="button" className="fx-btn fx-btn-ghost" onClick={() => accion("oficializar")}>Pedir que sea oficial</button>}
            <button type="button" className="fx-btn fx-btn-ghost" onClick={() => accion("borrar", "¿Borrar esta ruta? Su link deja de funcionar.")}>Borrar</button>
          </div>
          {msg && <p className="fx-small" role="status">{msg}</p>}
        </div>
      )}

      <div className="fx-rc-cabeza">
        <ul className="fx-rc-datos">
          <li><b>{p.length}</b> paradas</li>
          {p.length > 1 && <li><b>{kmTexto(km)}</b> {modo}</li>}
          <li><b>~{horasTexto(horas)}</b> con tiempo para fotografiar</li>
        </ul>
        <div className="fx-ru-botones">
          <Compartir url={`/fotografos/rutas/u/${r.codigo}/`} corto={`/r/${r.codigo}`} frase={r.mia ? "Mi ruta" : "Una ruta para fotografiar"} titulo={r.titulo}
            sub={`${p.length} paradas · ${kmTexto(km)} ${modo}${p[0] ? ` · ${p[0].ciudad || p[0].entidad}` : ""}`} fotos={fotos} puntos={p} geo={p[0]} autor={r.autor.nombre} texto={r.mia ? `Armé esta ruta para fotografiar: ${r.titulo}` : r.titulo} clase="fx-btn fx-btn-light fx-compartir-btn" />
          <Link href={`/fotografos/rutas/armar/?remezclar=${r.codigo}`} className="fx-btn fx-btn-ghost">Remezclar</Link>
        </div>
      </div>

      <div className="fx-rc-cuerpo">
        <ol className="fx-rc-paradas">
          {p.map((x, i) => (
            <li key={x.id} id={`parada-${i + 1}`}>
              <span className="fx-rc-num">{i + 1}</span>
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
