import type { Metadata } from "next";
import RutaCuradaVista from "@/components/fx/RutaCuradaVista";
import { fx } from "@/lib/fotografos";

// Plantilla de las rutas curadas: api/pagina-ruta-curada.php la sirve en /fotografos/rutas/<slug>/ con su título,
// descripción, imagen y los datos de la ruta ya incrustados (las rutas viven en la base y las edita el equipo).
// Sin robots aquí: el noindex viajaría en los datos de React y se colaría en las rutas publicadas (PHP lo pone cuando toca).
export const metadata: Metadata = { title: `Ruta fotográfica | ${fx.name}` };

export default function Page() {
  return <RutaCuradaVista />;
}
