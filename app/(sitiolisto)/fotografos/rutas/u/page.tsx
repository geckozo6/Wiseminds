import type { Metadata } from "next";
import { Encabezado, Pie } from "@/components/fx/Marco";
import RutaUsuario from "@/components/fx/RutaUsuario";
import { fx } from "@/lib/fotografos";

// Plantilla de las rutas de la comunidad: api/pagina-ruta.php la sirve en /fotografos/rutas/u/<codigo>/ con su título e imagen.
export const metadata: Metadata = { title: `Ruta fotográfica de la comunidad | ${fx.name}`, robots: { index: false, follow: true } };

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail"><div className="fx-wrap"><RutaUsuario /></div></main>
      <Pie />
    </div>
  );
}
