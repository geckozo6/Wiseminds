"use client";
// Página de una ruta curada. La sirve api/pagina-ruta-curada.php en /fotografos/rutas/<slug>/ con los datos ya incrustados
// (<script id="ruta-datos">); si no vienen (por ejemplo, un borrador que solo ve el equipo), los pide a la API.
import { useEffect, useState } from "react";
import PaginaGuia from "./PaginaGuia";
import { CompartirRuta, FotoParada, FotosRuta, LigaSpot } from "./FotosRuta";
import MapaRutaCurada from "./MapaRutaCurada";
import { clave, ligaMapsCurada, medir, type RutaCurada } from "@/lib/rutasCuradas";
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

  const { km, horas, tramos } = medir(r);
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
        <div className="fx-rc-cuerpo">
          <ol className="fx-rc-paradas">
            {r.paradas.map((p, i) => (
              <li key={clave(p)} id={`parada-${i + 1}`}>
                <span className="fx-rc-num">{i + 1}</span>
                <FotoParada parada={clave(p)} spot={p.spot} alt={p.nombre} />
                <div className="fx-rc-txt">
                  <p className="fx-rc-momento">{luces[p.momento]}</p>
                  <h2><LigaSpot spot={p.spot}>{p.nombre}</LigaSpot></h2>
                  <p>{p.nota}</p>
                  {p.spot && <span className="fx-rc-acciones"><LigaSpot spot={p.spot} className="fx-link-sutil" soloSiHay>Fotos, acceso y cómo llegar →</LigaSpot><LigaSpot spot={p.spot} ancla="#sube-tu-foto" className="fx-rc-subir" soloSiHay>¿Ya fuiste? Sube tu foto</LigaSpot></span>}
                </div>
                {i < r.paradas.length - 1 && <p className="fx-rc-tramo">{kmTexto(tramos[i])} hasta la siguiente</p>}
              </li>
            ))}
          </ol>
          <aside className="fx-rc-lado">
            <div className="fx-rc-mapa"><MapaRutaCurada paradas={r.paradas} /></div>
            <a href={ligaMapsCurada(r)} className="fx-btn fx-btn-accent" target="_blank" rel="noopener" data-externo>Abrir la ruta en Google Maps</a>
            <p className="fx-muted fx-small">Distancias aproximadas. Los horarios y cobros de cada lugar cambian: confírmalos antes de ir.</p>
          </aside>
        </div>
      </FotosRuta>
      <p className="fx-fuentes"><a href="/fotografos/rutas/">← Todas las rutas</a></p>
    </PaginaGuia>
  );
}
