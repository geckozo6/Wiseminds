import type { Metadata } from "next";
import PerfilPublico from "@/components/fx/PerfilPublico";
import { fx } from "@/lib/fotografos";

// La página del fotógrafo es suya: sin el menú de Hora Dorada, solo una mención en el pie.
export const metadata: Metadata = { title: { absolute: fx.name } };

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <main id="contenido"><PerfilPublico /></main>
    </div>
  );
}
