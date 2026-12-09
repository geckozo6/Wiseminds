import type { Metadata } from "next";
import Link from "next/link";
import ExplorarSpots from "@/components/fx/ExplorarSpots";
import LigasSpots from "@/components/fx/LigasSpots";
import { Encabezado, Pie } from "@/components/fx/Marco";
import { fx, locaciones } from "@/lib/fotografos";
import Migas from "@/components/fx/Migas";
import { entidades, slugDe } from "@/lib/spots";

// Una página por estado: /fotografos/spots/en/<estado>/ (búsquedas tipo «dónde tomar fotos en Oaxaca»).
export const dynamicParams = false;
export function generateStaticParams() { return entidades.map((e) => ({ estado: slugDe(e) })); }
const nombre = (slug: string) => entidades.find((e) => slugDe(e) === slug) ?? slug;

export async function generateMetadata({ params }: { params: Promise<{ estado: string }> }): Promise<Metadata> {
  const e = nombre((await params).estado);
  const description = `Spots para fotografiar en ${e}: miradores, pueblos, murales, naturaleza y más, con fotos reales de la comunidad, mejor hora de luz y cómo llegar.`;
  return {
    title: { absolute: `Dónde tomar fotos en ${e}: spots para fotografiar | ${fx.name}` }, description,
    alternates: { canonical: `/fotografos/spots/en/${slugDe(e)}/` }, openGraph: { title: `Spots para fotografiar en ${e}`, description },
  };
}

export default async function Page({ params }: { params: Promise<{ estado: string }> }) {
  const e = nombre((await params).estado);
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail">
        <div className="fx-wrap">
          <Migas ruta={[{ href: "/fotografos/spots/", nombre: "Spots" }, { nombre: e }]} />
          <div className="fx-detail-head">
            <div>
              <p className="fx-eyebrow">Spots · {e}</p>
              <h1 className="fx-h1">Dónde tomar fotos <em>en {e}</em></h1>
              <p className="fx-lead fx-lead-dark">Spots en {e} que comparten fotógrafos de la comunidad, con fotos reales, la mejor hora de luz, si cobran entrada o piden permiso, y cómo llegar.</p>
            </div>
            <div className="fx-detail-actions"><Link href="/fotografos/spots/agregar/" className="fx-btn fx-btn-accent">+ Comparte un spot en {e}</Link></div>
          </div>
          <ExplorarSpots inicial={{ entidad: e }} rentas={locaciones.map(({ slug, name, zona, lat, lng, img }) => ({ slug, name, zona, lat, lng, img }))} />
          <LigasSpots actual={e} />
        </div>
      </main>
      <Pie />
    </div>
  );
}
