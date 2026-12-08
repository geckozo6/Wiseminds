"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { accesos, categorias, comoLlegar, errSpot, luces, type Spot, type SpotFoto } from "@/lib/spots";
import { reducir } from "./reducir";
import ZonaArchivos from "./ZonaArchivos";

const Mapa = dynamic(() => import("./Mapa"), { ssr: false, loading: () => <div className="fx-mapa fx-mapa-carga" style={{ height: 300 }} /> });

// Ficha de un spot. La dirección es /fotografos/spots/<slug>/ (o ?s=<slug> en local).
export default function FichaSpot() {
  const [s, setS] = useState<(Spot & { fotos: SpotFoto[]; personas: number }) | null | undefined>(undefined);
  const [previa, setPrevia] = useState(false);
  const [sesion, setSesion] = useState(false);
  const [grande, setGrande] = useState<SpotFoto | null>(null);
  const cargar = async (slug: string) => {
    const r = await fetch(`/api/spots.php?s=${encodeURIComponent(slug)}`).catch(() => null);
    const j = r?.ok ? await r.json() : null;
    setS(j?.spot ?? null);
    setPrevia(!!j?.vistaPrevia);
    if (j?.spot) document.title = `${j.spot.nombre} · Spot en ${j.spot.ciudad || j.spot.entidad} | Hora Dorada`;
  };
  useEffect(() => {
    const partes = location.pathname.split("/").filter(Boolean);
    const slug = new URLSearchParams(location.search).get("s") || (partes[2] !== "ficha" ? partes[2] : "") || "";
    if (!slug) return setS(null);
    cargar(slug);
    fetch("/api/yo.php", { credentials: "same-origin" }).then((r) => setSesion(r.ok)).catch(() => {});
  }, []);

  if (s === undefined) return <p className="fx-muted">Cargando…</p>;
  if (s === null) return <div className="fx-empty"><p>No encontramos este spot.</p><Link href="/fotografos/spots/" className="fx-btn fx-btn-ghost">Ver el mapa de spots</Link></div>;
  const lugar = [s.ciudad, s.entidad].filter(Boolean).join(", ");

  const credito = (f: SpotFoto) => (f.autor.url ? <a href={f.autor.url}>{f.autor.nombre}</a> : f.autor.nombre);
  return (
    <>
      {previa && <p className="fx-nota-panel">Vista previa: este spot todavía no está publicado. Solo tú (admin) lo ves.</p>}
      <nav className="fx-crumbs" aria-label="Ruta"><Link href="/fotografos/spots/">Spots</Link> / <span>{s.nombre}</span></nav>
      <div className="fx-detail-head">
        <div>
          <p className="fx-eyebrow">{lugar || "México"}{s.categoria && ` · ${categorias[s.categoria]}`}</p>
          <h1 className="fx-h1">{s.nombre}</h1>
          <p className="fx-muted fx-small">
            Compartido por {s.autor?.url ? <a href={s.autor.url}>{s.autor.nombre}</a> : s.autor?.nombre ?? "Hora Dorada"}
            {s.fotos.length > 0 && <> · {s.fotos.length} {s.fotos.length === 1 ? "foto" : "fotos"} de {s.personas} {s.personas === 1 ? "persona" : "personas"}</>}
          </p>
        </div>
        {s.lat !== null && <div className="fx-detail-actions"><a className="fx-btn fx-btn-light" href={comoLlegar(s.lat, s.lng!)} target="_blank" rel="noopener">Cómo llegar</a></div>}
      </div>
      {s.fotos.length > 0 ? (
        <div className="fx-spot-fotos">
          {s.fotos.map((f) => (
            <figure key={f.id}>
              <button onClick={() => setGrande(f)} aria-label={`Ver foto de ${f.autor.nombre}`}>
                <img src={f.mini} alt={`${s.nombre}, foto de ${f.autor.nombre}`} loading="lazy" width={f.ancho} height={f.alto} />
              </button>
              <figcaption>Foto: {credito(f)}{f.estado === "pendiente" && " · pendiente"}</figcaption>
            </figure>
          ))}
        </div>
      ) : <p className="fx-empty">Este spot todavía no tiene fotos. ¿Ya fuiste? Sube la primera.</p>}
      <div className="fx-detail-grid">
        <div>
          {s.descripcion && <><h2 className="fx-h3">Tips</h2><p className="fx-texto">{s.descripcion}</p></>}
          <dl className="fx-datos-spot">
            {s.luz && <><dt>Mejor luz</dt><dd>{luces[s.luz]}</dd></>}
            {s.acceso && <><dt>Acceso</dt><dd>{accesos[s.acceso]}{s.costo && ` · ${s.costo}`}</dd></>}
            {lugar && <><dt>Dónde</dt><dd>{lugar}</dd></>}
          </dl>
          <SubirFoto spot={s} sesion={sesion} alSubir={() => cargar(s.slug)} />
        </div>
        {s.lat !== null && <Mapa puntos={[{ id: "x", lat: s.lat, lng: s.lng!, tipo: "libre", titulo: s.nombre, href: comoLlegar(s.lat, s.lng!) }]} alto={300} />}
      </div>
      {grande && (
        <div className="tp-visor" role="dialog" aria-modal="true" onClick={() => setGrande(null)}>
          <img src={grande.url} alt={`${s.nombre}, foto de ${grande.autor.nombre}`} />
          <p>Foto: {grande.autor.nombre}</p>
        </div>
      )}
    </>
  );
}

function SubirFoto({ spot, sesion, alSubir }: { spot: Spot; sesion: boolean; alSubir: () => void }) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [derechos, setDerechos] = useState(false);
  const [msg, setMsg] = useState("");
  if (!sesion) return <p className="fx-nota-panel">¿Fotografiaste aquí? <Link href="/fotografos/spots/agregar/">Crea tu cuenta</Link> o <Link href="/fotografos/cuenta/">entra</Link> para subir tus fotos a este spot.</p>;
  const subir = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!archivo) return;
    const f = new FormData();
    f.append("accion", "foto"); f.append("spot", String(spot.id)); f.append("derechos", derechos ? "1" : "0");
    f.append("foto", await reducir(archivo, 2000).catch(() => archivo), "foto.jpg");
    const r = await fetch("/api/mis-spots.php", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
    const j = r ? await r.json().catch(() => null) : null;
    setMsg(j?.ok ? "¡Gracias! Tu foto aparece aquí cuando la revisemos." : errSpot[j?.error] ?? "No se pudo subir.");
    if (j?.ok) { setArchivo(null); alSubir(); }
  };
  return (
    <form className="fx-subir-spot" onSubmit={subir}>
      <h2 className="fx-h3">Sube tu foto de este spot</h2>
      <ZonaArchivos accept="image/jpeg,image/png,image/webp" compacta titulo={archivo ? `Elegida: ${archivo.name}` : "Arrastra tu foto aquí o haz clic"} ayuda="Sale con tu nombre, junto a las de los demás." onArchivos={(f) => setArchivo(f[0])} />
      <label className="fx-check"><input type="checkbox" checked={derechos} onChange={(e) => setDerechos(e.target.checked)} /> La foto es mía y doy permiso de mostrarla con mi nombre.</label>
      <button className="fx-btn fx-btn-accent" disabled={!archivo}>Subir foto</button>
      <p className="fx-muted fx-small">Tus fotos las administras (o borras) en <Link href="/fotografos/cuenta/">tu panel</Link>.</p>
      {msg && <p role="status" className="fx-small">{msg}</p>}
    </form>
  );
}
