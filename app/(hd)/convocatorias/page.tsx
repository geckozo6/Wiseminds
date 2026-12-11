import type { Metadata } from "next";
import Link from "next/link";
import Convocatorias from "@/components/fx/Convocatorias";
import PaginaGuia from "@/components/fx/PaginaGuia";
import { fx } from "@/lib/fotografos";

const description = "Concursos, premios y convocatorias de fotografía abiertos para fotógrafos en México y del mundo, ordenados por fecha de cierre. Se revisan cada semana.";
export const metadata: Metadata = {
  title: { absolute: `Concursos y convocatorias de fotografía abiertos | ${fx.name}` }, description,
  alternates: { canonical: "/convocatorias/" }, openGraph: { title: "Concursos y convocatorias de fotografía", description },
};

export default function Page() {
  return (
    <PaginaGuia actual="/convocatorias/" ruta={[{ href: "/calendario-fotografico/", nombre: "Escena" }, { nombre: "Concursos y convocatorias" }]}
      eyebrow="Escena · Concursos y premios" titulo={<>Convocatorias <em>abiertas</em></>}
      lead="Concursos, premios y becas de fotografía, ordenados por la fecha en que cierran. Las revisamos cada semana y las que ya cerraron desaparecen solas.">
      <Convocatorias />
      <p className="fx-muted">¿Buscas qué fotografiar cada mes? Ve el <Link href="/calendario-fotografico/">calendario de fiestas y temporadas</Link>.</p>
    </PaginaGuia>
  );
}
