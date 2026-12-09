import type { Metadata } from "next";
import HoraDoradaPagina from "@/components/fx/HoraDoradaPagina";
import { fx } from "@/lib/fotografos";
import { ciudades } from "@/lib/horaDorada";

const description = "¿A qué hora es la hora dorada hoy? Calculadora de hora dorada y hora azul en tu ciudad, por la mañana y por la tarde, con los próximos 7 días y spots cerca para fotografiar.";
export const metadata: Metadata = {
  title: { absolute: `Hora dorada hoy: calculadora para fotógrafos en México | ${fx.name}` }, description,
  alternates: { canonical: "/fotografos/hora-dorada/" }, openGraph: { title: "Hora dorada hoy", description },
};

export default function Page() {
  return <HoraDoradaPagina ciudad={ciudades[0]} general />;
}
