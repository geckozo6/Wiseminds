import type { Metadata } from "next";
import Link from "next/link";
import ExplorarSpots from "@/components/fx/ExplorarSpots";
import LigasSpots from "@/components/fx/LigasSpots";
import { Encabezado, Pie } from "@/components/fx/Marco";
import { fx, locaciones } from "@/lib/fotografos";

export const metadata: Metadata = {
  title: { absolute: `Spots para fotografiar en México | ${fx.name}` },
  description: "Mapa de spots fotografiables en México que comparte la comunidad: miradores, murales, cenotes, pueblos y espacios en renta por hora.",
  alternates: { canonical: "/fotografos/spots/" },
};

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail">
        <div className="fx-wrap">
          <div className="fx-detail-head">
            <div>
              <p className="fx-eyebrow">Spots · Comunidad</p>
              <h1 className="fx-h1">Spots para <em>fotografiar</em></h1>
              <p className="fx-lead fx-lead-dark">Lugares que comparten fotógrafos de todo México, con fotos reales y tips de luz. Y espacios que se rentan por hora.</p>
            </div>
            <div className="fx-detail-actions">
              <a href="/fotografos/spots/?aporta=1#gana-puntos" className="fx-btn fx-btn-ghost fx-btn-gana">★ Gana puntos</a>
              <Link href="/fotografos/spots/top/" className="fx-btn fx-btn-ghost">Top de la comunidad</Link>
              <Link href="/fotografos/spots/agregar/" className="fx-btn fx-btn-accent">+ Comparte un spot</Link>
            </div>
          </div>
          <ExplorarSpots rentas={locaciones.map(({ slug, name, zona, lat, lng, img }) => ({ slug, name, zona, lat, lng, img }))} />
          <LigasSpots />
        </div>
      </main>
      <Pie />
    </div>
  );
}
