import type { Metadata } from "next";
import { FaseLunar } from "@/components/fx/Cielo";
import PaginaGuia from "@/components/fx/PaginaGuia";
import { fx } from "@/lib/fotografos";
import { ciudades } from "@/lib/horaDorada";

const description = "Fase lunar de hoy en México: porcentaje iluminado, a qué hora sale y se pone la luna en tu ciudad, y las próximas lunas llenas y nuevas.";
export const metadata: Metadata = {
  title: { absolute: `Fase lunar hoy en México y próximas lunas llenas | ${fx.name}` }, description,
  alternates: { canonical: "/fotografos/fase-lunar/" }, openGraph: { title: "Fase lunar hoy", description },
};

export default function Page() {
  return (
    <PaginaGuia actual="/fotografos/fase-lunar/" ruta={[{ href: "/fotografos/guias/", nombre: "Guías" }, { nombre: "Fase lunar" }]}
      eyebrow="Herramienta · Cielo" titulo={<>Fase lunar <em>hoy</em></>}
      lead="Cómo está la luna hoy, a qué hora sale y se pone en tu ciudad, y cuándo son las próximas lunas llenas (para paisaje con luna) y nuevas (para estrellas).">
      <FaseLunar inicial={ciudades[0]} />
    </PaginaGuia>
  );
}
