import type { Metadata } from "next";
import Link from "next/link";
import PaginaGuia from "@/components/fx/PaginaGuia";
import { Anteriores, EdicionConcurso, HechoEnMexico } from "@/components/fx/Ganadores";
import { edicionPorId, ediciones, mesAnio, mexicanosDe } from "@/lib/ganadores";
import { fx } from "@/lib/fotografos";

// Una página por edición (World Press Photo 2026, Sony 2027…): es lo que la gente busca y queda como histórico.
export const dynamicParams = false;
export function generateStaticParams() { return ediciones.map((c) => ({ edicion: c.id })); }

export async function generateMetadata({ params }: { params: Promise<{ edicion: string }> }): Promise<Metadata> {
  const c = edicionPorId((await params).edicion)!;
  const mx = mexicanosDe([c]).map((g) => g.nombre);
  const description = `Ganadores de ${c.concurso} ${c.edicion}: ${c.ganadores.slice(0, 2).map((g) => `${g.nombre} (${g.premio.toLowerCase()})`).join(", ")}${mx.length ? ` y los mexicanos premiados: ${mx.join(", ")}` : ""}. Con liga a la galería oficial.`;
  return {
    title: { absolute: `Ganadores ${c.concurso} ${c.edicion} | ${fx.name}` }, description,
    alternates: { canonical: `/fotografos/ganadores/${c.id}/` }, openGraph: { title: `Ganadores ${c.concurso} ${c.edicion}`, description },
  };
}

export default async function Page({ params }: { params: Promise<{ edicion: string }> }) {
  const c = edicionPorId((await params).edicion)!;
  return (
    <PaginaGuia ruta={[{ href: "/fotografos/calendario-fotografico/", nombre: "Escena" }, { href: "/fotografos/ganadores/", nombre: "Ganadores" }, { nombre: `${c.concurso} ${c.edicion}` }]}
      eyebrow={`Escena · Ganadores · ${mesAnio(c.anunciado)}`} titulo={<>{c.concurso} <em>{c.edicion}</em></>}
      lead={`Todos los premiados de ${c.concurso} ${c.edicion}, organizado por ${c.organiza}. Las fotos se ven en la galería oficial: son de sus autores.`}>
      <HechoEnMexico lista={mexicanosDe([c])} />
      <EdicionConcurso c={c} titulo="h1" />
      <Anteriores lista={ediciones.filter((x) => x.concurso === c.concurso)} aqui={c.id} />
      <p className="fx-fuentes"><Link href="/fotografos/ganadores/">← Ganadores de todos los concursos</Link></p>
    </PaginaGuia>
  );
}
