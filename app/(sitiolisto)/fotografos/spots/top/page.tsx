import type { Metadata } from "next";
import Link from "next/link";
import TopComunidad from "@/components/fx/TopComunidad";
import { Encabezado, Pie } from "@/components/fx/Marco";
import Migas from "@/components/fx/Migas";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = {
  title: { absolute: `Top de la comunidad · Spots | ${fx.name}` },
  description: "Los fotógrafos que más spots, fotos y datos han compartido en el mapa de Hora Dorada, con sus insignias.",
  alternates: { canonical: "/fotografos/spots/top/" },
};

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail">
        <div className="fx-wrap">
          <Migas ruta={[{ href: "/fotografos/spots/", nombre: "Spots" }, { nombre: "Top de la comunidad" }]} />
          <div className="fx-detail-head">
            <div>
              <p className="fx-eyebrow">Comunidad</p>
              <h1 className="fx-h1">Quienes arman <em>el mapa</em></h1>
              <p className="fx-lead fx-lead-dark">Sumas puntos por compartir: 10 por cada spot publicado, 3 por cada foto aprobada y 1 por cada spot donde actualizas datos. Las insignias se ganan solas.</p>
            </div>
            <div className="fx-detail-actions"><Link href="/fotografos/spots/agregar/" className="fx-btn fx-btn-accent">+ Comparte un spot</Link></div>
          </div>
          <TopComunidad />
        </div>
      </main>
      <Pie />
    </div>
  );
}
