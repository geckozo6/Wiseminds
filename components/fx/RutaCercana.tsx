"use client";
// «Ruta de un día»: spots cercanos que se pueden hacer de un jalón, ordenados por la mejor luz de cada uno.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { luces } from "@/lib/spots";
import Compartir from "./Compartir";
import { horasTexto, kmTexto, ligaMaps, rutaDeCiudad, rutaDesde, type SpotRuta } from "@/lib/rutas";

const Mapa = dynamic(() => import("./Mapa"), { ssr: false, loading: () => <div className="fx-mapa fx-mapa-carga" style={{ height: "100%" }} /> });

// compartir: página y dirección corta que lleva la imagen (la ruta se recalcula igual al abrirla, con los spots de ese momento).
type Props = { titulo?: React.ReactNode; compartir: { url: string; corto: string } } & ({ spot: { slug: string; lat: number; lng: number } } | { ciudad: { nombre: string; lat: number; lng: number }; radio: number });

export default function RutaCercana(props: Props) {
  const [todos, setTodos] = useState<SpotRuta[] | null>(null);
  useEffect(() => {
    let vivo = true;
    fetch("/api/spots.php").then((r) => r.json()).then((j) => vivo && setTodos(j.spots ?? [])).catch(() => vivo && setTodos([]));
    return () => { vivo = false; };
  }, []);
  const aqui = "spot" in props ? props.spot.slug : "";
  const ruta = useMemo(() => {
    if (!todos) return null;
    if ("spot" in props) return rutaDesde(props.spot, todos, 2) ?? rutaDesde(props.spot, todos, 12);
    return rutaDeCiudad(props.ciudad, todos, props.radio);
  }, [todos]); // eslint-disable-line react-hooks/exhaustive-deps
  // Si llegaron por el link de la ruta (#ruta), bajar a ella en cuanto existe (se arma después de cargar la página).
  useEffect(() => {
    if (ruta && location.hash === "#ruta") document.getElementById("ruta")?.scrollIntoView({ block: "start" });
  }, [ruta]);
  if (!ruta) return null;

  const { paradas } = ruta;
  const primero = paradas[0], ultimo = paradas[paradas.length - 1];
  const puntos = paradas.map((p, i) => ({ id: p.slug, lat: p.lat, lng: p.lng, tipo: "libre" as const, titulo: `${i + 1}. ${p.nombre}`, href: `/fotografos/spots/${p.slug}/`, mini: p.mini, num: i + 1 }));
  const zona = "ciudad" in props ? props.ciudad.nombre : paradas.find((p) => p.ciudad)?.ciudad || "la zona";
  const desde = paradas.find((p) => p.slug === aqui);
  // Fotos grandes para la imagen: la miniatura sin el recorte (como en las rutas de la comunidad).
  // El spot desde donde se armó va primero (es la foto grande).
  const fotos = [...(desde ? [desde] : []), ...paradas.filter((p) => p !== desde)]
    .flatMap((p) => (p.mini ? [p.mini.replace("&t=1", "").replace("t=1&", "")] : [])).slice(0, 3);

  return (
    <section className="fx-ruta" id="ruta" aria-label="Ruta de un día">
      <header>
        <p className="fx-eyebrow">Ruta de un día · {ruta.modo}</p>
        <h2 className="fx-h2">{props.titulo ?? <>{paradas.length} spots en {zona}, <em>de un jalón</em></>}</h2>
        <p className="fx-muted">
          {kmTexto(ruta.km)} {ruta.modo} entre spots, unas {horasTexto(ruta.horas)} con todo y fotos. {ruta.porLuz ? "Va por cercanía y respeta la mejor luz de cada spot" : "Va por cercanía, sin regresarte"}: empieza en <b>{primero.nombre}</b> y cierra en <b>{ultimo.nombre}</b>.
        </p>
      </header>
      <div className="fx-ruta-cuerpo">
        <ol className="fx-ruta-paradas">
          {paradas.map((p, i) => (
            <li key={p.slug} className={p.slug === aqui ? "is-aqui" : undefined}>
              {i > 0 && <span className="fx-ruta-tramo">{kmTexto(p.tramo)}</span>}
              <Link href={`/fotografos/spots/${p.slug}/`}>
                <span className="fx-ruta-num">{i + 1}</span>
                {p.mini ? <img src={p.mini} alt="" loading="lazy" width={160} height={120} /> : <span className="fx-ruta-sinfoto" aria-hidden>◎</span>}
                <span className="fx-ruta-txt">
                  <b>{p.nombre}</b>
                  <small>{p.slug === aqui ? "Estás aquí · " : ""}{luces[p.luz] ?? "Cualquier hora"}</small>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <div className="fx-ruta-mapa">
          <Mapa puntos={puntos} ruta alto="100%" />
        </div>
      </div>
      <p className="fx-ruta-pie">
        <a className="fx-btn fx-btn-light" href={ligaMaps(ruta)} target="_blank" rel="noopener">Abrir la ruta en Google Maps</a>
        <Compartir url={`${props.compartir.url}#ruta`} corto={props.compartir.corto} frase="Ruta de un día"
          titulo={desde ? `Un día de fotos desde ${desde.nombre}` : `${paradas.length} spots en ${zona}`}
          sub={`${paradas.length} paradas · ${kmTexto(ruta.km)} ${ruta.modo} · ${zona}`} fotos={fotos} puntos={paradas}
          geo={{ lat: primero.lat, lng: primero.lng, entidad: primero.entidad }} etiqueta="Compartir la ruta" />
        <span className="fx-muted fx-small">Calculada con los spots de la comunidad. Revisa horarios y accesos de cada uno antes de salir.</span>
      </p>
    </section>
  );
}
