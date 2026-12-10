import type { Metadata } from "next";
import { Encabezado, Pie } from "@/components/fx/Marco";
import CompletarGrupo from "@/components/fx/CompletarGrupo";
import Migas from "@/components/fx/Migas";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = {
  title: `Ayuda a completar el mapa de spots | ${fx.name}`,
  description: "Spots a los que les falta una foto, tips para fotografiar o cómo es el acceso. Llena los que conozcas y sale publicado con tu nombre.",
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail"><div className="fx-wrap">
        <Migas ruta={[{ href: "/fotografos/spots/", nombre: "Spots" }, { nombre: "Por completar" }]} />
        <CompletarGrupo />
      </div></main>
      <Pie />
    </div>
  );
}
