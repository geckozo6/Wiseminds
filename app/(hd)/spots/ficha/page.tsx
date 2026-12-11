import type { Metadata } from "next";
import FichaSpot from "@/components/fx/FichaSpot";
import { Encabezado, Pie } from "@/components/fx/Marco";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = { title: { absolute: `Spot | ${fx.name}` } };

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail"><div className="fx-wrap"><FichaSpot /></div></main>
      <Pie />
    </div>
  );
}
