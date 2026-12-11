"use client";
// Página de una ruta curada. La sirve api/pagina-ruta-curada.php en /fotografos/rutas/<slug>/ con los datos ya incrustados
// (<script id="ruta-datos">); si no vienen (por ejemplo, un borrador que solo ve el equipo), los pide a la API.
import { useEffect, useState } from "react";
import PaginaGuia from "./PaginaGuia";
import { CompartirRuta, FotoParada, FotosRuta, LigaSpot, useEquipoRuta } from "./FotosRuta";
import { useOrdenArrastre } from "./useOrdenArrastre";
import MapaRutaCurada from "./MapaRutaCurada";
import { clave, ligaMapsCurada, medir, type ParadaCurada, type RutaCurada } from "@/lib/rutasCuradas";
import { horasTexto, kmTexto } from "@/lib/rutas";
import { luces } from "@/lib/spots";

const ESTADO: Record<string, string> = { borrador: "Borrador: solo el equipo la ve", oculta: "Oculta: solo el equipo la ve" };

export default function RutaCuradaVista() {
  const [r, setR] = useState<RutaCurada | null | undefined>(undefined);
  useEffect(() => {
    const incrustada = document.getElementById("ruta-datos")?.textContent;
    if (incrustada) { try { setR(JSON.parse(incrustada)); return; } catch { /* se pide abajo */ } }
    const slug = new URLSearchParams(location.search).get("r") ?? location.pathname.match(/\/fotografos\/rutas\/([a-z0-9-]+)\/?$/)?.[1] ?? "";
    if (!slug || slug === "ver") { setR(null); return; }
    fetch(`/api/rutas.php?r=${slug}`, { credentials: "same-origin" }).then((x) => x.json()).then((j) => setR(j.ok ? j.ruta : null)).catch(() => setR(null));
  }, []);
  // Al hidratar, Next vuelve a poner el título de la plantilla: se corrige después.
  useEffect(() => {
    if (!r) return;
    const t = `${r.titulo}: ruta fotográfica ${r.modo} | Hora Dorada`;
    document.title = t;
    const k = [setTimeout(() => { document.title = t; }, 300), setTimeout(() => { document.title = t; }, 1500)];
    return () => k.forEach(clearTimeout);
  }, [r]);

  if (r === undefined) return <PaginaGuia compartir={false} ruta={[{ href: "/fotografos/rutas/", nombre: "Rutas" }, { nombre: "…" }]} eyebrow="Ruta" titulo={<>Cargando la ruta…</>} lead=""><div style={{ minHeight: "40vh" }} /></PaginaGuia>;
  if (r === null) return (
    <PaginaGuia compartir={false} ruta={[{ href: "/fotografos/rutas/", nombre: "Rutas" }]} eyebrow="Ruta" titulo={<>No encontramos esta ruta</>} lead="Puede que haya cambiado de nombre o que ya no esté publicada.">
      <p><a href="/fotografos/rutas/" className="fx-btn fx-btn-ghost">Ver todas las rutas</a></p>
    </PaginaGuia>
  );

  const { km, horas } = medir(r);
  return (
    <PaginaGuia compartir={false} ruta={[{ href: "/fotografos/rutas/", nombre: "Rutas" }, { nombre: r.titulo }]}
      eyebrow={`Ruta · ${r.lugar}`} titulo={<>{r.titulo}</>} lead={r.resumen}>
      {r.estado && ESTADO[r.estado] && <p className="fx-rc-admin"><b>{ESTADO[r.estado]}.</b> Publícala desde el back cuando esté lista.</p>}
      <FotosRuta ruta={r.slug}>
        <div className="fx-rc-cabeza">
          <FotoParada parada="" alt={`${r.titulo}, ${r.lugar}`} grande />
          <ul className="fx-rc-datos">
            <li><b>{r.paradas.length}</b> paradas</li>
            <li><b>{kmTexto(km)}</b> {r.modo}</li>
            <li><b>~{horasTexto(horas)}</b> con tiempo para fotografiar</li>
          </ul>
          <div className="fx-ru-botones">
            <CompartirRuta ruta={r.slug} titulo={r.titulo} sub={`${r.paradas.length} paradas · ${kmTexto(km)} ${r.modo} · ${r.lugar}`} spots={r.paradas.flatMap((p) => (p.spot ? [p.spot] : []))} puntos={r.paradas.map((p) => ({ lat: p.lat, lng: p.lng }))} />
            <a href={`/fotografos/rutas/armar/?base=${r.slug}`} className="fx-btn fx-btn-ghost">Remezclar esta ruta</a>
          </div>
        </div>
        <div className="fx-rc-cuando">
          {r.cuando && <p><b>Cuándo ir.</b> {r.cuando}</p>}
          {r.ojo && <p><b>Antes de salir.</b> {r.ojo}</p>}
        </div>
        <Cuerpo r={r} alCambiar={(paradas) => setR({ ...r, paradas })} />
      </FotosRuta>
      <p className="fx-fuentes"><a href="/fotografos/rutas/">← Todas las rutas</a></p>
    </PaginaGuia>
  );
}

// Paradas y mapa. Si quien ve es del equipo, puede reordenar las paradas arrastrándolas ahí mismo (el mapa y las distancias se actualizan en vivo).
function Cuerpo({ r, alCambiar }: { r: RutaCurada; alCambiar: (p: ParadaCurada[]) => void }) {
  const equipo = useEquipoRuta();
  const [orden, setOrden] = useState<ParadaCurada[] | null>(null);
  const [msg, setMsg] = useState("");
  const paradas = orden ?? r.paradas;
  const { tramos } = medir({ ...r, paradas });
  const mover = (de: number, a: number) => setOrden((o) => { const n = [...(o ?? r.paradas)]; const [x] = n.splice(de, 1); n.splice(a, 0, x); return n; });
  const { arrastrando, asa } = useOrdenArrastre(mover);
  const cambio = !!orden && orden.some((p, i) => clave(p) !== clave(r.paradas[i]));
  const guardar = async () => {
    setMsg("Guardando…");
    const j = await fetch("/api/admin/rutas-curadas.php", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion: "orden_paradas", slug: r.slug, claves: paradas.map(clave) }) }).then((x) => x.json()).catch(() => null);
    if (!j?.ok) return setMsg("No se pudo guardar el orden. Intenta de nuevo.");
    alCambiar(j.paradas); setOrden(null); setMsg("Listo ✓ Orden guardado.");
  };
  const editando = orden !== null;
  return (
    <>
      {equipo && (
        <div className={`fx-orden-barra${editando ? " is-on" : ""}`} role="status">
          {editando ? <>
            <span><b>Arrastra las paradas</b> desde su número (o usa ↑ ↓). El mapa se actualiza en vivo.</span>
            <button type="button" className="fx-link" onClick={() => { setOrden(null); setMsg(""); }}>Cancelar</button>
            <button type="button" className="fx-btn fx-btn-accent fx-btn-chico" disabled={!cambio} onClick={guardar}>Guardar orden</button>
          </> : <>
            <span>{msg || "¿El orden no es el mejor para caminarla?"}</span>
            <button type="button" className="fx-btn fx-btn-ghost fx-btn-chico" onClick={() => { setOrden([...r.paradas]); setMsg(""); }}>⇅ Reordenar paradas</button>
          </>}
        </div>
      )}
      <div className="fx-rc-cuerpo">
        <ol className={`fx-rc-paradas${editando ? " is-ordenando" : ""}`}>
          {paradas.map((p, i) => (
            <li key={clave(p)} id={`parada-${i + 1}`} data-orden={i} className={arrastrando === i ? "is-arrastra" : ""}>
              {editando ? <span className="fx-rc-num fx-asa" {...asa(i)} aria-label={`Arrastra para mover ${p.nombre}`}>{i + 1}</span> : <span className="fx-rc-num">{i + 1}</span>}
              {editando && <span className="fx-orden-flechas"><button type="button" disabled={i === 0} onClick={() => mover(i, i - 1)} aria-label="Subir">↑</button><button type="button" disabled={i === paradas.length - 1} onClick={() => mover(i, i + 1)} aria-label="Bajar">↓</button></span>}
              <FotoParada parada={clave(p)} spot={p.spot} alt={p.nombre} />
              <div className="fx-rc-txt">
                <p className="fx-rc-momento">{luces[p.momento]}</p>
                <h2><LigaSpot spot={p.spot}>{p.nombre}</LigaSpot></h2>
                <p>{p.nota}</p>
                {p.spot && <span className="fx-rc-acciones"><LigaSpot spot={p.spot} className="fx-link-sutil" soloSiHay>Fotos, acceso y cómo llegar →</LigaSpot><LigaSpot spot={p.spot} ancla="#sube-tu-foto" className="fx-rc-subir" soloSiHay>¿Ya fuiste? Sube tu foto</LigaSpot></span>}
              </div>
              {i < paradas.length - 1 && <p className="fx-rc-tramo">{kmTexto(tramos[i])} hasta la siguiente</p>}
            </li>
          ))}
        </ol>
        <aside className="fx-rc-lado">
          <div className="fx-rc-mapa"><MapaRutaCurada paradas={paradas} /></div>
          <a href={ligaMapsCurada({ ...r, paradas })} className="fx-btn fx-btn-accent" target="_blank" rel="noopener" data-externo>Abrir la ruta en Google Maps</a>
          <p className="fx-muted fx-small">Distancias aproximadas. Los horarios y cobros de cada lugar cambian: confírmalos antes de ir.</p>
        </aside>
      </div>
    </>
  );
}
