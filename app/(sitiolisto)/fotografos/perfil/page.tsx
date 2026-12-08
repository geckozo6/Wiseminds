import type { Metadata } from "next";
import { Encabezado, Pie } from "@/components/fx/Marco";
import PerfilPublico from "@/components/fx/PerfilPublico";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = { title: { absolute: fx.name } };

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado sobre />
      <main id="contenido"><PerfilPublico /></main>
      <Pie />
    </div>
  );
}
