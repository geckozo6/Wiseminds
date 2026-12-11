import type { Metadata } from "next";
import { Encabezado, Pie } from "@/components/fx/Marco";
import Experiencias from "@/components/fx/Experiencias";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = {
  title: { absolute: `Talleres, salidas fotográficas y cursos | ${fx.name}` },
  description: "Salidas fotográficas, talleres presenciales, workshops y cursos en línea que organizan fotógrafos de la comunidad. Aparta tu lugar.",
  alternates: { canonical: "/fotografos/experiencias/" },
};

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail"><div className="fx-wrap"><Experiencias /></div></main>
      <Pie />
    </div>
  );
}
