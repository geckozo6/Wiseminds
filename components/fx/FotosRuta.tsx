"use client";
// Fotos de una ruta armada a mano. Portada y paradas que aún no son spot: una foto propia de la ruta. Paradas de spot: la foto
// principal del spot (la misma que sale en el mapa y en su ficha).
// Si quien ve es del equipo, ahí mismo sube fotos (varias a la vez en las paradas de spot), elige la ★ principal y la firma.
// La autoría sale del perfil de quien sube, salvo que elija otro perfil, un crédito escrito o la marca.
import { createContext, useContext, useEffect, useState } from "react";
import Compartir from "./Compartir";
import SelectorAutor, { cargarYo, type Autoria, type Yo } from "../admin/SelectorAutor";
import { reducir } from "./reducir";
import { huella } from "@/lib/huella";
import ImgEncuadre from "./ImgEncuadre";
import { relleno } from "./Encuadre";
import Encuadre from "./Encuadre";

type Foto = { spotFotoId?: number; encuadre?: string | null; url: string; credito: string; autor_url?: string; cliente_id?: number | null; texto?: string; ancho?: number; alto?: number };
type SFoto = { id: number; url: string; mini: string; estado: string; encuadre?: string | null; principal?: boolean; autor: { nombre: string; url?: string }; clienteId?: number | null; credito?: string };
type Estado = { spotFotos: Record<string, SFoto[]>; tomar: (j: { fotos?: Record<string, Foto>; spotFotos?: Record<string, SFoto[]> }) => void; fotos: Record<string, Foto>; minis: Record<string, string>; hay: Record<string, true>; admin: boolean; rol: string; ruta: string; poner: (f: Record<string, Foto>) => void };
const Ctx = createContext<Estado | null>(null);

const errores: Record<string, string> = {
  chica: "La foto es muy chica: súbela de al menos 1,000 px por lado (ideal 2,000 o más).",
  tipo: "Usa JPG, PNG o WebP.", repetida: "Esa foto ya está en el spot: no se subió otra vez.", sesion: "Tu sesión de admin se venció: vuelve a entrar.", origen: "No se pudo guardar desde aquí.",
};

// ¿Quien ve es del equipo? (para editar ahí mismo).
export const useEquipoRuta = () => !!useContext(Ctx)?.admin;

export function FotosRuta({ ruta, conSpots = true, children }: { ruta: string; conSpots?: boolean; children: React.ReactNode }) {
  const [fotos, setFotos] = useState<Record<string, Foto>>({});
  const [spotFotos, setSpotFotos] = useState<Record<string, SFoto[]>>({});
  const tomar = (j: { fotos?: Record<string, Foto>; spotFotos?: Record<string, SFoto[]> }) => { setFotos(j.fotos ?? {}); setSpotFotos(j.spotFotos ?? {}); };
  const [minis, setMinis] = useState<Record<string, string>>({});
  const [hay, setHay] = useState<Record<string, true>>({});
  const [admin, setAdmin] = useState(false);
  const [rol, setRol] = useState("");
  const [yo, setYo] = useState<Yo | null>(null);
  useEffect(() => { if (admin) cargarYo().then(setYo); }, [admin]);
  useEffect(() => {
    let vivo = true;
    fetch(`/api/rutas.php?r=${ruta}&v=1`).then((r) => r.json()).then((j) => { if (vivo && j.ok) { tomar(j); setAdmin(!!j.admin); setRol(j.rol ?? ""); } }).catch(() => {});
    if (conSpots) fetch("/api/spots.php").then((r) => r.json()).then((j) => {
      if (!vivo) return;
      setHay(Object.fromEntries((j.spots ?? []).map((s: { slug: string }) => [s.slug, true])));
      setMinis(Object.fromEntries((j.spots ?? []).filter((s: { mini?: string }) => s.mini).map((s: { slug: string; mini: string }) => [s.slug, s.mini])));
    }).catch(() => {});
    return () => { vivo = false; };
  }, [ruta, conSpots]);
  return (
    <Ctx.Provider value={{ spotFotos, tomar, fotos, minis, hay, admin, rol, ruta, poner: setFotos }}>
      {admin && (
        <div className="fx-rc-admin">
          <p><b>Modo edición</b> · entraste como <b>{yo?.correo ?? "…"}</b> ({yo ? (yo.dueno ? "dueño" : yo.rol) : "equipo"}).
            {" "}Lo que subas sale firmado por <b>{yo?.perfil?.nombre ?? "Hora Dorada"}</b>, salvo que elijas otra firma en cada foto.</p>
          <p>Haz clic en «Subir foto» o arrastra imágenes sobre el espacio de cada parada. En las paradas que son spot puedes subir varias y tocar una miniatura para hacerla la ★ principal (la misma en la ruta y en el spot). Solo el equipo ve esto. <a href={`/admin/?tab=rutas&r=${ruta}`}>Editar textos y paradas en el back →</a></p>
        </div>
      )}
      {children}
    </Ctx.Provider>
  );
}

// Un espacio de foto: parada = "" es la portada de la ruta. spot = slug del spot: su foto principal es la de la parada y, para el
// equipo, ahí se suben fotos al spot (varias) y se elige la principal.
export function FotoParada({ parada, spot, alt, grande = false }: { parada: string; spot?: string; alt: string; grande?: boolean }) {
  const c = useContext(Ctx);
  const [msg, setMsg] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [autoria, setAutoria] = useState<Autoria>({ autor: "", credito: "" });
  const [cambio, setCambio] = useState(false);
  const [encima, setEncima] = useState(false);
  const [ajustar, setAjustar] = useState(false);
  if (!c) return null;
  const deSpot = spot ? c.spotFotos[parada] : undefined; // al público solo le llega la principal
  const propia = deSpot ? undefined : c.fotos[parada];
  const principal = deSpot && (deSpot.find((x) => x.principal) ?? deSpot.find((x) => x.estado === "publicada"));
  const url = principal?.url ?? propia?.url ?? (spot ? c.minis[spot] : undefined);
  const guardado = principal ? principal.encuadre : propia?.encuadre;
  // La portada de la ruta siempre llena su marco: si la foto solo luce «completa» con relleno, no es foto de portada.
  // (Es la misma foto del spot por referencia: ahí se queda su relleno; aquí se recorta al centro.)
  const encuadre = parada === "" && relleno(guardado) ? null : guardado;
  // Portada: el equipo la puede tomar de cualquier foto publicada de los spots de la ruta (la ★ de cada parada primero).
  const opciones = parada === "" && c.admin ? Object.values(c.spotFotos).flatMap((l) => l.filter((x) => x.estado === "publicada")).sort((a, b) => Number(!!b.principal) - Number(!!a.principal)) : [];

  const mandar = async (datos: Record<string, string>, archivos: File[] = []) => {
    setOcupado(true); setMsg("");
    const f = new FormData();
    Object.entries({ ruta: c.ruta, parada, ...datos }).forEach(([k, v]) => f.append(k, v));
    // Las fotos grandes se reducen en el navegador (el servidor las deja en 2,400 px de todos modos).
    for (const a of archivos) {
      f.append(deSpot ? "huella[]" : "huella", await huella(a));
      const b = new File([await reducir(a, 2400).catch(() => a)], "foto.jpg", { type: "image/jpeg" });
      f.append(deSpot ? "fotos[]" : "foto", b);
    }
    const j = await fetch("/api/rutas.php", { method: "POST", body: f }).then((r) => r.json()).catch(() => null);
    setOcupado(false);
    if (j?.ok) { c.tomar(j); setMsg(j.subidas ? `✓ ${j.subidas === 1 ? "Foto subida" : `${j.subidas} fotos subidas`} al spot.${j.repetidas ? ` ${j.repetidas} ya estaba${j.repetidas > 1 ? "n" : ""} y no se repitió.` : ""}` : "✓ Guardado."); } else setMsg(errores[j?.error] ?? "No se pudo guardar.");
    return !!j?.ok;
  };
  const subir = async (lista: File[]) => {
    const validas = lista.filter((a) => /^image\/(jpeg|png|webp)$/.test(a.type)).slice(0, deSpot ? 12 : 1);
    if (!validas.length) return setMsg(errores.tipo);
    if (await mandar({ accion: "subir", ...autoria }, validas)) setCambio(false);
  };
  const soltar = c.admin ? {
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setEncima(true); },
    onDragLeave: () => setEncima(false),
    onDrop: (e: React.DragEvent) => { e.preventDefault(); setEncima(false); if (!ocupado) subir(Array.from(e.dataTransfer.files ?? [])); },
  } : {};
  const firmada = principal ?? propia;
  const inicial = principal ? { clienteId: principal.clienteId ?? null, nombre: principal.autor.nombre, credito: principal.credito }
    : propia ? { clienteId: propia.cliente_id ?? null, nombre: propia.credito, credito: propia.texto } : undefined;

  return (
    <figure className={`fx-rc-foto${grande ? " is-grande" : ""}${url ? "" : " is-vacia"}${encima ? " is-encima" : ""}${c.admin ? " is-edita" : ""}`} {...soltar}>
      {c.admin ? (
        // Para el equipo, todo el espacio de la foto es zona de arrastre (y de clic) con su pista visible.
        <label className="fx-rc-zona">
          {url ? <ImgEncuadre src={url} alt={alt} loading={grande ? "eager" : "lazy"} encuadre={encuadre} /> : <span className="fx-rc-sinfoto" aria-hidden="true" />}
          <span className="fx-rc-pista">{ocupado ? "Subiendo…" : url ? (deSpot ? "Arrastra aquí más fotos" : "Arrastra aquí otra foto") : (deSpot ? "Arrastra aquí tus fotos o haz clic" : "Arrastra aquí la foto o haz clic")}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" hidden multiple={!!deSpot} disabled={ocupado}
            onChange={(e) => { const a = Array.from(e.target.files ?? []); if (a.length) subir(a); e.target.value = ""; }} />
        </label>
      ) : url ? <ImgEncuadre src={url} alt={alt} loading={grande ? "eager" : "lazy"} encuadre={encuadre} /> : <span className="fx-rc-sinfoto" aria-hidden="true" />}
      {principal ? <figcaption>Foto: {principal.autor.url ? <a href={principal.autor.url}>{principal.autor.nombre}</a> : principal.autor.nombre}</figcaption>
        : propia?.credito && <figcaption>Foto: {propia.autor_url ? <a href={propia.autor_url}>{propia.credito}</a> : propia.credito}</figcaption>}
      {c.admin && (
        <div className="fx-rc-editar">
          <label className="fx-rc-btn">
            {ocupado ? "Subiendo…" : deSpot ? "Subir fotos al spot" : parada === "" && opciones.length ? "O sube otra" : propia ? "Cambiar foto" : "Subir foto"}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden multiple={!!deSpot} disabled={ocupado}
              onChange={(e) => { const a = Array.from(e.target.files ?? []); if (a.length) subir(a); e.target.value = ""; }} />
          </label>
          {propia && c.rol === "admin" && <button type="button" className="fx-rc-btn" disabled={ocupado} onClick={() => confirm("¿Quitar esta foto?") && mandar({ accion: "quitar" })}>Quitar</button>}
          {parada === "" && opciones.length > 0 && (<>
            <small>Elige la portada de las fotos de la ruta:</small>
            <div className="fx-rc-tira" role="group" aria-label="Elegir portada de las fotos de la ruta">
              {opciones.map((x) => (
                <button key={x.id} type="button" className={x.id === propia?.spotFotoId ? "is-principal" : ""} disabled={ocupado}
                  title={x.id === propia?.spotFotoId ? "Portada" : `Usar de portada · ${x.autor.nombre}`}
                  onClick={() => x.id !== propia?.spotFotoId && mandar({ accion: "elegir", foto_id: String(x.id) })}>
                  <img src={x.mini} alt="" />{x.id === propia?.spotFotoId && <span>★</span>}
                </button>
              ))}
            </div>
          </>)}
          {deSpot && deSpot.length > 1 && (
            <div className="fx-rc-tira" role="group" aria-label="Elegir foto principal">
              {deSpot.map((x) => (
                <button key={x.id} type="button" className={x.id === principal?.id ? "is-principal" : ""} disabled={ocupado || x.estado !== "publicada"}
                  title={x.id === principal?.id ? "Principal" : x.estado !== "publicada" ? "Pendiente de aprobar" : "Hacer principal"}
                  onClick={() => x.id !== principal?.id && mandar({ accion: "principal", foto_id: String(x.id) })}>
                  <img src={x.mini} alt="" />{x.id === principal?.id && <span>★</span>}
                </button>
              ))}
            </div>
          )}
          <SelectorAutor key={`${parada}-${firmada ? ("id" in firmada ? firmada.id : firmada.url) : ""}`} etiqueta="Firma" inicial={inicial}
            onCambio={(a) => { setAutoria(a); setCambio(true); }} />
          {firmada && cambio && <button type="button" className="fx-rc-btn" disabled={ocupado}
            onClick={() => mandar({ accion: "autor", ...autoria, ...(principal ? { foto_id: String(principal.id) } : {}) }).then(() => setCambio(false))}>
            {principal ? "Guardar firma de la principal" : "Guardar firma"}</button>}
          {(principal || propia) && <button type="button" className="fx-rc-btn" disabled={ocupado} onClick={() => setAjustar(true)}>Ajustar encuadre</button>}
          {ajustar && (principal || propia) && <Encuadre src={(principal ?? propia)!.url} inicial={encuadre} sinCompleta={parada === ""} titulo="Qué parte de la foto se ve"
            ayuda={principal ? "Es el mismo encuadre en la ruta, en el mapa y en la ficha del spot." : undefined} alCancelar={() => setAjustar(false)}
            alListo={({ encuadre }) => { setAjustar(false); mandar({ accion: "encuadre", encuadre: encuadre ?? "", ...(principal ? { foto_id: String(principal.id) } : {}) }); }} />}
          {deSpot && <small>{deSpot.length ? `${deSpot.length} foto${deSpot.length > 1 ? "s" : ""} del spot · la ★ sale aquí y en el spot` : "El spot aún no tiene fotos."}</small>}
          {!deSpot && !propia && url && <small>Hoy se ve la foto del spot.</small>}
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
