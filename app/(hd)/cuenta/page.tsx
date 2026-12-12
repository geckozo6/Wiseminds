import type { Metadata } from "next";
import { Encabezado, Pie } from "@/components/fx/Marco";
import Panel from "@/components/fx/Panel";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = { title: { absolute: `Tu panel | ${fx.name}` }, robots: { index: false, follow: true } };

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail"><div className="fx-wrap"><Panel /></div></main>
      <Pie />
    </div>
  );
}
