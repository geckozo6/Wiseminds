import type { Metadata } from "next";
import Link from "next/link";
import ListaSpots from "@/components/fx/ListaSpots";
import PaginaGuia from "@/components/fx/PaginaGuia";
import { AvisoEdicionGuias, TextoGuia } from "@/components/fx/GuiasEditable";
import { fx } from "@/lib/fotografos";
import { ciudadesLugares, sesiones, sesionPorSlug } from "@/lib/guias";
import { categorias } from "@/lib/spots";

// Una página por tipo de sesión: «lugares para sesión de fotos de XV años».
export const dynamicParams = false;
export function generateStaticParams() { return sesiones.map((s) => ({ tipo: s.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ tipo: string }> }): Promise<Metadata> {
  const s = sesionPorSlug((await params).tipo)!;
  return {
    title: { absolute: `${s.titulo} en México | ${fx.name}` }, description: s.intro,
    alternates: { canonical: `/fotografos/lugares-para-sesion-de-fotos/${s.slug}/` }, openGraph: { title: s.titulo, description: s.intro },
  };
}

export default async function Page({ params }: { params: Promise<{ tipo: string }> }) {
  const s = sesionPorSlug((await params).tipo)!;
  return (
    <PaginaGuia ruta={[{ href: "/fotografos/spots/", nombre: "Spots" }, { href: "/fotografos/lugares-para-fotos/", nombre: "Lugares para fotos" }, { nombre: s.nombre }]}
      eyebrow="Spots · Sesiones" titulo={<>{s.titulo.replace(/ de .*$|$/, "")} <em>{s.titulo.match(/ de .*$/)?.[0].trim() ?? ""}</em></>} lead={<TextoGuia clave={`sesion:${s.slug}:intro`} inicial={s.intro} className="fx-lead fx-lead-dark" />}>
      <AvisoEdicionGuias />
      <ListaSpots categorias={s.categorias} ciudades={ciudadesLugares} limite={15} />
      <p className="fx-muted fx-small">Mostramos spots de tipo {s.categorias.map((k) => categorias[k].toLowerCase()).join(", ")}. Cada ficha dice si el lugar cobra entrada o pide permiso para sesiones.</p>
      <section className="fx-seccion">
        <h2 className="fx-h3">Consejos para la sesión</h2>
        <ul className="fx-consejos">{s.consejos.map(([t, p], i) => <li key={t}><TextoGuia como="h3" clave={`sesion:${s.slug}:consejo:${i}:t`} inicial={t} /><TextoGuia clave={`sesion:${s.slug}:consejo:${i}:p`} inicial={p} /></li>)}</ul>
      </section>
      <section className="fx-seccion">
        <h2 className="fx-h3">Otros tipos de sesión</h2>
        <nav className="fx-hd-ciudades" aria-label="Otros tipos de sesión" style={{ marginTop: 0 }}>
          <ul>{sesiones.filter((x) => x.slug !== s.slug).map((x) => <li key={x.slug}><Link href={`/fotografos/lugares-para-sesion-de-fotos/${x.slug}/`}>{x.nombre}</Link></li>)}</ul>
        </nav>
      </section>
      <p><Link href="/fotografos/comunidad/" className="fx-link">¿Buscas fotógrafo para tu sesión? Conoce a la comunidad →</Link></p>
    </PaginaGuia>
  );
}
