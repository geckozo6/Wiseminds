import type { Metadata } from "next";
import Formulario from "@/components/fx/Formulario";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = { title: { absolute: `Publica tu locación | ${fx.name}` } };

export default function Page() {
  return <Formulario tipo="locaciones" />;
}
