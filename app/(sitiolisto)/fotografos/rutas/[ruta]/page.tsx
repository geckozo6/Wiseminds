import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PaginaGuia from "@/components/fx/PaginaGuia";
import { CompartirRuta, FotoParada, FotosRuta, LigaSpot } from "@/components/fx/FotosRuta";
import MapaRutaCurada from "@/components/fx/MapaRutaCurada";
import { clave, ligaMapsCurada, medir, rutasCuradas } from "@/lib/rutasCuradas";
import { horasTexto, kmTexto } from "@/lib/rutas";
import { luces } from "@/lib/spots";
import { fx } from "@/lib/fotografos";

export function generateStaticParams() { return rutasCuradas.map((r) => ({ ruta: r.slug })); }
const buscar = async (params: Promise<{ ruta: string }>) => { const { ruta } = await params; return rutasCuradas.find((r) => r.slug === ruta); };

export async function generateMetadata({ params }: { params: Promise<{ ruta: string }> }): Promise<Metadata> {
  const r = await buscar(params);
  if (!r) return {};
  const description = `Ruta fotográfica ${r.modo} en ${r.lugar}: ${r.paradas.length} paradas en orden, con la mejor hora de luz de cada una. ${r.resumen}`.slice(0, 300);
  const title = `${r.titulo}: ruta fotográfica ${r.modo} | ${fx.name}`, url = `/fotografos/rutas/${r.slug}/`;
  const og = `/api/og-ruta.php?r=${r.slug}`; // su portada en JPG 1200×630 (o la general si aún no tiene fotos)
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: fx.name, locale: "es_MX", type: "article", images: [{ url: og, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [og] },
  };
}

export default async function Page({ params }: { params: Promise<{ ruta: string }> }) {
  const r = await buscar(params);
  if (!r) notFound();
  const { km, horas, tramos } = medir(r);
  return (
    <PaginaGuia compartir={false} ruta={[{ href: "/fotografos/rutas/", nombre: "Rutas" }, { nombre: r.titulo }]}
      eyebrow={`Ruta · ${r.lugar}`} titulo={<>{r.titulo}</>} lead={r.resumen}>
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
            <Link href={`/fotografos/rutas/armar/?base=${r.slug}`} className="fx-btn fx-btn-ghost">Remezclar esta ruta</Link>
          </div>
        </div>
        <div className="fx-rc-cuando">
          <p><b>Cuándo ir.</b> {r.cuando}</p>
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
      <p className="fx-fuentes"><Link href="/fotografos/rutas/">← Todas las rutas</Link></p>
    </PaginaGuia>
  );
}
