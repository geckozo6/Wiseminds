import type { Metadata } from "next";
import Link from "next/link";
import ExplorarSpots from "@/components/fx/ExplorarSpots";
import LigasSpots from "@/components/fx/LigasSpots";
import { Encabezado, Pie } from "@/components/fx/Marco";
import { fx } from "@/lib/fotografos";
import Migas from "@/components/fx/Migas";
import { textoTipo } from "@/lib/spots";

// Una página por tipo de spot: /fotografos/spots/tipo/<tipo>/ (miradores, murales, pueblos…).
export const dynamicParams = false;
export function generateStaticParams() { return Object.keys(textoTipo).map((tipo) => ({ tipo })); }

export async function generateMetadata({ params }: { params: Promise<{ tipo: string }> }): Promise<Metadata> {
  const { tipo } = await params;
  const t = textoTipo[tipo];
  return {
    title: { absolute: `${t.titulo} en México | ${fx.name}` }, description: `${t.intro} Mapa con fotos reales de la comunidad.`,
    alternates: { canonical: `/fotografos/spots/tipo/${tipo}/` }, openGraph: { title: `${t.titulo} en México`, description: t.intro },
  };
}

export default async function Page({ params }: { params: Promise<{ tipo: string }> }) {
  const { tipo } = await params;
  const t = textoTipo[tipo];
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail">
        <div className="fx-wrap">
          <Migas ruta={[{ href: "/fotografos/spots/", nombre: "Spots" }, { nombre: t.titulo }]} />
          <div className="fx-detail-head">
            <div>
              <p className="fx-eyebrow">Spots · México</p>
              <h1 className="fx-h1">{t.titulo}</h1>
              <p className="fx-lead fx-lead-dark">{t.intro}</p>
            </div>
            <div className="fx-detail-actions"><Link href="/fotografos/spots/agregar/" className="fx-btn fx-btn-accent">+ Comparte un spot</Link></div>
          </div>
          <ExplorarSpots inicial={{ cat: tipo }} rentas={[]} />
          <LigasSpots actual={tipo} />
        </div>
      </main>
      <Pie />
    </div>
  );
}
