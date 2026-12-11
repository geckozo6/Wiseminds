"use client";
// Fotos de una ruta armada a mano: la que subió el equipo para esa parada o, si no hay, la primera foto del spot en el mapa.
// Si quien ve es del equipo, cada espacio de foto se puede subir, cambiar y firmar ahí mismo (quitar, solo admin).
// La autoría sale del perfil de quien sube, salvo que elija otro perfil, un crédito escrito o la marca.
import { createContext, useContext, useEffect, useState } from "react";
import Compartir from "./Compartir";
import SelectorAutor, { cargarYo, type Autoria, type Yo } from "../admin/SelectorAutor";
import { reducir } from "./reducir";

type Foto = { url: string; credito: string; autor_url?: string; cliente_id?: number | null; texto?: string; ancho?: number; alto?: number };
type Estado = { fotos: Record<string, Foto>; minis: Record<string, string>; hay: Record<string, true>; admin: boolean; rol: string; ruta: string; poner: (f: Record<string, Foto>) => void };
const Ctx = createContext<Estado | null>(null);

const errores: Record<string, string> = {
  chica: "La foto es muy chica: súbela de al menos 1,000 px por lado (ideal 2,000 o más).",
  tipo: "Usa JPG, PNG o WebP.", sesion: "Tu sesión de admin se venció: vuelve a entrar.", origen: "No se pudo guardar desde aquí.",
};

export function FotosRuta({ ruta, conSpots = true, children }: { ruta: string; conSpots?: boolean; children: React.ReactNode }) {
  const [fotos, setFotos] = useState<Record<string, Foto>>({});
  const [minis, setMinis] = useState<Record<string, string>>({});
  const [hay, setHay] = useState<Record<string, true>>({});
  const [admin, setAdmin] = useState(false);
  const [rol, setRol] = useState("");
  const [yo, setYo] = useState<Yo | null>(null);
  useEffect(() => { if (admin) cargarYo().then(setYo); }, [admin]);
  useEffect(() => {
    let vivo = true;
    fetch(`/api/rutas.php?r=${ruta}&v=1`).then((r) => r.json()).then((j) => { if (vivo && j.ok) { setFotos(j.fotos ?? {}); setAdmin(!!j.admin); setRol(j.rol ?? ""); } }).catch(() => {});
    if (conSpots) fetch("/api/spots.php").then((r) => r.json()).then((j) => {
      if (!vivo) return;
      setHay(Object.fromEntries((j.spots ?? []).map((s: { slug: string }) => [s.slug, true])));
      setMinis(Object.fromEntries((j.spots ?? []).filter((s: { mini?: string }) => s.mini).map((s: { slug: string; mini: string }) => [s.slug, s.mini])));
    }).catch(() => {});
    return () => { vivo = false; };
  }, [ruta, conSpots]);
  return (
    <Ctx.Provider value={{ fotos, minis, hay, admin, rol, ruta, poner: setFotos }}>
      {admin && (
        <div className="fx-rc-admin">
          <p><b>Modo edición</b> · entraste como <b>{yo?.correo ?? "…"}</b> ({yo ? (yo.dueno ? "dueño" : yo.rol) : "equipo"}).
            {" "}Lo que subas sale firmado por <b>{yo?.perfil?.nombre ?? "Hora Dorada"}</b>, salvo que elijas otra firma en cada foto.</p>
          <p>Haz clic en «Subir foto» o arrastra la imagen sobre el espacio de cada parada. Solo el equipo ve esto. <a href={`/admin/?tab=rutas&r=${ruta}`}>Editar textos y paradas en el back →</a></p>
        </div>
      )}
      {children}
    </Ctx.Provider>
  );
}

// Un espacio de foto: parada = "" es la portada de la ruta. spot = slug del spot, para usar su foto si no hay una propia.
export function FotoParada({ parada, spot, alt, grande = false }: { parada: string; spot?: string; alt: string; grande?: boolean }) {
  const c = useContext(Ctx);
  const [msg, setMsg] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const propia = c?.fotos[parada];
  const [autoria, setAutoria] = useState<Autoria>({ autor: "", credito: "" });
  const [cambio, setCambio] = useState(false);
  const [encima, setEncima] = useState(false);
  if (!c) return null;
  const url = propia?.url ?? (spot ? c.minis[spot] : undefined);

  const mandar = async (datos: Record<string, string | Blob>) => {
    setOcupado(true); setMsg("");
    const f = new FormData();
    Object.entries({ ruta: c.ruta, parada, ...datos }).forEach(([k, v]) => f.append(k, v));
    const j = await fetch("/api/rutas.php", { method: "POST", body: f }).then((r) => r.json()).catch(() => null);
    setOcupado(false);
    if (j?.ok) { c.poner(j.fotos ?? {}); setMsg("Guardado."); } else setMsg(errores[j?.error] ?? "No se pudo guardar.");
  };
  // Las fotos grandes se reducen en el navegador (el servidor las deja en 2,400 px de todos modos).
  const subir = async (a: File) => {
    if (!/^image\/(jpeg|png|webp)$/.test(a.type)) return setMsg(errores.tipo);
    await mandar({ accion: "subir", ...autoria, foto: new File([await reducir(a, 2400).catch(() => a)], "foto.jpg", { type: "image/jpeg" }) });
    setCambio(false);
  };
  const soltar = c.admin ? {
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setEncima(true); },
    onDragLeave: () => setEncima(false),
    onDrop: (e: React.DragEvent) => { e.preventDefault(); setEncima(false); const a = e.dataTransfer.files?.[0]; if (a && !ocupado) subir(a); },
  } : {};

  return (
    <figure className={`fx-rc-foto${grande ? " is-grande" : ""}${url ? "" : " is-vacia"}${encima ? " is-encima" : ""}`} {...soltar}>
      {url ? <img src={url} alt={alt} loading={grande ? "eager" : "lazy"} /> : <span className="fx-rc-sinfoto" aria-hidden="true" />}
      {propia?.credito && <figcaption>Foto: {propia.autor_url ? <a href={propia.autor_url}>{propia.credito}</a> : propia.credito}</figcaption>}
      {c.admin && (
        <div className="fx-rc-editar">
          <label className="fx-rc-btn">
            {ocupado ? "Subiendo…" : propia ? "Cambiar foto" : "Subir foto"}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={ocupado}
              onChange={(e) => { const a = e.target.files?.[0]; if (a) subir(a); e.target.value = ""; }} />
          </label>
          {propia && c.rol === "admin" && <button type="button" className="fx-rc-btn" disabled={ocupado} onClick={() => confirm("¿Quitar esta foto?") && mandar({ accion: "quitar" })}>Quitar</button>}
          <SelectorAutor key={`${parada}-${propia?.url ?? ""}`} etiqueta="Firma" inicial={propia ? { clienteId: propia.cliente_id ?? null, nombre: propia.credito, credito: propia.texto } : undefined}
            onCambio={(a) => { setAutoria(a); setCambio(true); }} />
          {propia && cambio && <button type="button" className="fx-rc-btn" disabled={ocupado} onClick={() => mandar({ accion: "autor", ...autoria }).then(() => setCambio(false))}>Guardar firma</button>}
          {!propia && url && <small>Hoy se ve la foto del spot.</small>}
          {msg && <small role="status">{msg}</small>}
        </div>
      )}
      {c.admin && encima && <span className="fx-rc-soltar">Suelta para subir</span>}
    </figure>
  );
}

// Liga a la ficha del spot. Las fichas las sirve el servidor (no existen en el HTML estático),
// así que la liga solo aparece cuando el spot sí está publicado.
export function LigaSpot({ spot, children, className, soloSiHay = false, ancla = "" }: { spot?: string; children: React.ReactNode; className?: string; soloSiHay?: boolean; ancla?: string }) {
  const c = useContext(Ctx);
  if (!spot || !c?.hay[spot]) return soloSiHay ? null : <>{children}</>;
  return <a href={`/fotografos/spots/${spot}/${ancla}`} className={className}>{children}</a>;
}

// Compartir una ruta armada a mano: usa la portada que subió el admin o, si no hay, la foto del primer spot que tenga.
export function CompartirRuta({ ruta, titulo, sub, spots, puntos }: { ruta: string; titulo: string; sub: string; spots: string[]; puntos: { lat: number; lng: number }[] }) {
  const c = useContext(Ctx);
  const minis = spots.map((s) => c?.minis[s]?.replace("t=1&", "")).filter((m): m is string => !!m);
  const fotos = [c?.fotos[""]?.url, ...minis].filter((f): f is string => !!f).slice(0, 3);
  return <Compartir url={`/fotografos/rutas/${ruta}/`} corto={`/r/${ruta}`} frase="Ruta fotográfica" titulo={titulo} sub={sub} fotos={fotos} puntos={puntos} geo={puntos[0]} texto={`Ruta para fotografiar: ${titulo}`} clase="fx-btn fx-btn-light fx-compartir-btn" />;
}
