"use client";
// Fotos de una ruta armada a mano. La página (estática) trae todo el texto; esto pone las fotos encima:
// la que subió el admin para esa parada o, si no hay, la primera foto del spot en el mapa.
// Si quien ve es admin, cada espacio de foto se puede subir, cambiar, quitar y acreditar ahí mismo.
import { createContext, useContext, useEffect, useState } from "react";
import Compartir from "./Compartir";

type Foto = { url: string; credito: string; ancho?: number; alto?: number };
type Estado = { fotos: Record<string, Foto>; minis: Record<string, string>; hay: Record<string, true>; admin: boolean; ruta: string; poner: (f: Record<string, Foto>) => void };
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
  useEffect(() => {
    let vivo = true;
    fetch(`/api/rutas.php?r=${ruta}&v=1`).then((r) => r.json()).then((j) => { if (vivo && j.ok) { setFotos(j.fotos ?? {}); setAdmin(!!j.admin); } }).catch(() => {});
    if (conSpots) fetch("/api/spots.php").then((r) => r.json()).then((j) => {
      if (!vivo) return;
      setHay(Object.fromEntries((j.spots ?? []).map((s: { slug: string }) => [s.slug, true])));
      setMinis(Object.fromEntries((j.spots ?? []).filter((s: { mini?: string }) => s.mini).map((s: { slug: string; mini: string }) => [s.slug, s.mini])));
    }).catch(() => {});
    return () => { vivo = false; };
  }, [ruta, conSpots]);
  return <Ctx.Provider value={{ fotos, minis, hay, admin, ruta, poner: setFotos }}>{admin && <p className="fx-rc-admin">Modo edición: puedes subir, cambiar o quitar la foto de cada parada. Solo tú lo ves.</p>}{children}</Ctx.Provider>;
}

// Un espacio de foto: parada = "" es la portada de la ruta. spot = slug del spot, para usar su foto si no hay una propia.
export function FotoParada({ parada, spot, alt, grande = false }: { parada: string; spot?: string; alt: string; grande?: boolean }) {
  const c = useContext(Ctx);
  const [msg, setMsg] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const propia = c?.fotos[parada];
  const [credito, setCredito] = useState("");
  useEffect(() => setCredito(propia?.credito ?? ""), [propia?.credito]);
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

  return (
    <figure className={`fx-rc-foto${grande ? " is-grande" : ""}${url ? "" : " is-vacia"}`}>
      {url ? <img src={url} alt={alt} loading={grande ? "eager" : "lazy"} /> : <span className="fx-rc-sinfoto" aria-hidden="true" />}
      {propia?.credito && <figcaption>Foto: {propia.credito}</figcaption>}
      {c.admin && (
        <div className="fx-rc-editar">
          <label className="fx-rc-btn">
            {ocupado ? "Subiendo…" : propia ? "Cambiar foto" : "Subir foto"}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={ocupado}
              onChange={(e) => { const a = e.target.files?.[0]; if (a) mandar({ accion: "subir", credito, foto: a }); e.target.value = ""; }} />
          </label>
          {propia && <button type="button" className="fx-rc-btn" disabled={ocupado} onClick={() => confirm("¿Quitar esta foto?") && mandar({ accion: "quitar" })}>Quitar</button>}
          <input className="fx-rc-credito" value={credito} maxLength={120} placeholder="Crédito (quién la tomó)" onChange={(e) => setCredito(e.target.value)}
            onBlur={() => propia && credito !== propia.credito && mandar({ accion: "credito", credito })} />
          {!propia && url && <small>Hoy se ve la foto del spot.</small>}
          {msg && <small role="status">{msg}</small>}
        </div>
      )}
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
