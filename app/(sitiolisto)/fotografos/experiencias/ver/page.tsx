import type { Metadata } from "next";
import { Encabezado, Pie } from "@/components/fx/Marco";
import ExperienciaVista from "@/components/fx/ExperienciaVista";
import { fx } from "@/lib/fotografos";

// Ficha de una experiencia: /fotografos/experiencias/ver/?c=<código>.
export const metadata: Metadata = { title: `Taller fotográfico | ${fx.name}`, robots: { index: false, follow: true } };

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail"><div className="fx-wrap"><ExperienciaVista /></div></main>
      <Pie />
    </div>
  );
}
