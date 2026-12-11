import type { Metadata } from "next";
import { Encabezado, Pie } from "@/components/fx/Marco";
import CierreCuenta from "@/components/fx/CierreCuenta";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = { title: { absolute: `Tu cuenta | ${fx.name}` }, robots: { index: false, follow: false } };

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail"><div className="fx-wrap"><CierreCuenta /></div></main>
      <Pie />
    </div>
  );
}
