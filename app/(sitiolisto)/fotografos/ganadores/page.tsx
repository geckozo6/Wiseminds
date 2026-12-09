import type { Metadata } from "next";
import Link from "next/link";
import PaginaGuia from "@/components/fx/PaginaGuia";
import Revision from "@/components/fx/Revision";
import { Anteriores, EdicionConcurso, HechoEnMexico } from "@/components/fx/Ganadores";
import { anteriores, mexicanosDe, revisado, vigentes } from "@/lib/ganadores";
import { fx } from "@/lib/fotografos";

const anio = vigentes[0]?.anunciado.slice(0, 4) ?? "";
const description = "Quién ganó los grandes concursos de fotografía: World Press Photo, Sony World Photography Awards, Wildlife Photographer of the Year y más, con los fotógrafos mexicanos premiados primero.";
export const metadata: Metadata = {
  title: { absolute: `Ganadores de concursos de fotografía ${anio}: mexicanos premiados | ${fx.name}` }, description,
  alternates: { canonical: "/fotografos/ganadores/" }, openGraph: { title: "Ganadores de concursos de fotografía", description },
};

// Portada: la edición más reciente de cada concurso (los primeros lugares) y el histórico abajo.
export default function Page() {
  return (
    <PaginaGuia actual="/fotografos/ganadores/" ruta={[{ href: "/fotografos/calendario-fotografico/", nombre: "Escena" }, { nombre: "Ganadores" }]}
      eyebrow="Escena · Ganadores" titulo={<>Quién <em>ganó</em></>}
      lead="Los resultados de los grandes concursos de fotografía, con los mexicanos primero. Las fotos se ven en el sitio de cada concurso: son de sus autores.">
      <Revision fecha={revisado} />
      <HechoEnMexico lista={mexicanosDe(vigentes)} />
      {vigentes.map((c) => <EdicionConcurso key={c.id} c={c} limite={3} />)}
      <Anteriores lista={anteriores} />
      <p className="fx-fuentes">Fuentes: comunicados oficiales de cada concurso. ¿Ganaste o conoces a un mexicano premiado que falte? <Link href="/fotografos/guias/#sugerir">Avísanos</Link>.</p>
    </PaginaGuia>
  );
}
