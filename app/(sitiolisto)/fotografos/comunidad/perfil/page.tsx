import type { Metadata } from "next";
import PerfilComunidad from "@/components/fx/PerfilComunidad";
import { Encabezado, Pie } from "@/components/fx/Marco";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = { title: { absolute: `Perfil | ${fx.name}` } };

// Plantilla del perfil de comunidad. /fotografos/comunidad/<slug>/ la sirve PHP con su título y descripción.
export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail"><div className="fx-wrap"><PerfilComunidad /></div></main>
      <Pie />
    </div>
  );
}
