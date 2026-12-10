import type { Metadata } from "next";
import Link from "next/link";
import ListaSpots from "@/components/fx/ListaSpots";
import RutaCercana from "@/components/fx/RutaCercana";
import PaginaGuia from "@/components/fx/PaginaGuia";
import { fx } from "@/lib/fotografos";
import { ciudadesLugares, RADIO_CIUDAD, sesiones } from "@/lib/guias";
import { slugDe } from "@/lib/spots";

// Una página por ciudad con suficientes spots: «lugares para tomar fotos en Morelia».
export const dynamicParams = false;
export function generateStaticParams() { return ciudadesLugares.map((c) => ({ ciudad: c.slug })); }
const ciudadDe = (s: string) => ciudadesLugares.find((c) => c.slug === s)!;

export async function generateMetadata({ params }: { params: Promise<{ ciudad: string }> }): Promise<Metadata> {
  const c = ciudadDe((await params).ciudad);
  const description = `Lugares para tomar fotos en ${c.nombre} y alrededores: spots que comparten fotógrafos, con fotos reales, la mejor hora de luz, si piden permiso y cómo llegar.`;
  return {
    title: { absolute: `Lugares para tomar fotos en ${c.nombre} | ${fx.name}` }, description,
    alternates: { canonical: `/fotografos/lugares-para-fotos/${c.slug}/` }, openGraph: { title: `Lugares para tomar fotos en ${c.nombre}`, description },
  };
}

export default async function Page({ params }: { params: Promise<{ ciudad: string }> }) {
  const c = ciudadDe((await params).ciudad);
  return (
    <PaginaGuia ruta={[{ href: "/fotografos/spots/", nombre: "Spots" }, { href: "/fotografos/lugares-para-fotos/", nombre: "Lugares para fotos" }, { nombre: c.nombre }]}
      eyebrow={`Spots · ${c.entidad}`} titulo={<>Lugares para tomar fotos <em>en {c.nombre}</em></>}
      lead={`Spots en ${c.nombre} y a menos de ${RADIO_CIUDAD} km que comparten fotógrafos de la comunidad. Abre cada uno para ver fotos, la mejor hora de luz, si cobran o piden permiso, y cómo llegar.`}>
      <ListaSpots centro={c} radio={RADIO_CIUDAD} limite={15} />
      <RutaCercana ciudad={c} radio={RADIO_CIUDAD} compartir={{ url: `/fotografos/lugares-para-fotos/${c.slug}/`, corto: `/c/${c.slug}` }} />
      <section className="fx-seccion">
        <h2 className="fx-h3">Antes de salir</h2>
        <ul className="fx-consejos">
          <li><h3>La luz de hoy</h3><p>Revisa a qué hora es la <Link href={`/fotografos/hora-dorada/${c.slug}/`}>hora dorada hoy en {c.nombre}</Link> y llega media hora antes.</p></li>
          <li><h3>Permisos</h3><p>Museos, iglesias y zonas arqueológicas suelen pedir permiso para sesiones. Revisa la <Link href="/fotografos/guias/permisos-para-fotografiar/">guía de permisos</Link>.</p></li>
          <li><h3>Más spots</h3><p>Mira todos los <Link href={`/fotografos/spots/en/${slugDe(c.entidad)}/`}>spots en {c.entidad}</Link> o <Link href="/fotografos/spots/agregar/">comparte uno que conozcas</Link>.</p></li>
        </ul>
      </section>
      <section className="fx-seccion">
        <h2 className="fx-h3">Por tipo de sesión</h2>
        <nav className="fx-hd-ciudades" aria-label="Lugares por tipo de sesión" style={{ marginTop: 0 }}>
          <ul>{sesiones.map((s) => <li key={s.slug}><Link href={`/fotografos/lugares-para-sesion-de-fotos/${s.slug}/`}>{s.nombre}</Link></li>)}</ul>
        </nav>
      </section>
    </PaginaGuia>
  );
}
