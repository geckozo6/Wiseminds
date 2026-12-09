import type { Metadata } from "next";
import Link from "next/link";
import AgregarPagina from "@/components/fx/AgregarPagina";
import { Encabezado, Pie } from "@/components/fx/Marco";
import Migas from "@/components/fx/Migas";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = { title: { absolute: `Comparte un spot | ${fx.name}` }, alternates: { canonical: "/fotografos/spots/agregar/" } };

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail">
        <div className="fx-wrap">
          <Migas ruta={[{ href: "/fotografos/spots/", nombre: "Spots" }, { nombre: "Compartir un spot" }]} />
          <h1 className="fx-h1">Comparte <em>un spot</em></h1>
          <p className="fx-lead fx-lead-dark">Ese mirador, mural o rincón donde siempre sale buena foto. Súmalo al mapa de la comunidad.</p>
          <AgregarPagina />
        </div>
      </main>
      <Pie />
    </div>
  );
}
