import type { Metadata } from "next";
import { Encabezado, Pie } from "@/components/fx/Marco";
import ArmarRuta from "@/components/fx/ArmarRuta";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = { title: `Arma tu ruta fotográfica | ${fx.name}`, robots: { index: false, follow: true } };

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail"><div className="fx-wrap"><ArmarRuta /></div></main>
      <Pie />
    </div>
  );
}
