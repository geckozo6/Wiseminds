import type { Metadata } from "next";
import Link from "next/link";
import ListaSpots from "@/components/fx/ListaSpots";
import PaginaGuia from "@/components/fx/PaginaGuia";
import { fx } from "@/lib/fotografos";
import { ciudadesLugares, sesiones } from "@/lib/guias";

const description = "Lugares para tomar fotos en México: miradores, pueblos, arquitectura, murales y naturaleza que comparten fotógrafos, con fotos reales, la mejor hora de luz y si piden permiso.";
export const metadata: Metadata = {
  title: { absolute: `Lugares para tomar fotos en México | ${fx.name}` }, description,
  alternates: { canonical: "/fotografos/lugares-para-fotos/" }, openGraph: { title: "Lugares para tomar fotos en México", description },
};

export default function Page() {
  return (
    <PaginaGuia actual="/fotografos/lugares-para-fotos/" ruta={[{ href: "/fotografos/spots/", nombre: "Spots" }, { nombre: "Lugares para fotos" }]}
      eyebrow="Spots · Guía" titulo={<>Lugares para tomar fotos <em>en México</em></>}
      lead="Spots que comparten fotógrafos de la comunidad, con fotos reales, la mejor hora de luz y si cobran o piden permiso. Elige tu ciudad o el tipo de lugar.">
      <ListaSpots ciudades={ciudadesLugares} limite={15} />
      <section className="fx-seccion">
        <h2 className="fx-h3">Por ciudad</h2>
        <nav className="fx-hd-ciudades" aria-label="Lugares por ciudad" style={{ marginTop: 0 }}>
          <ul>{ciudadesLugares.map((c) => <li key={c.slug}><Link href={`/fotografos/lugares-para-fotos/${c.slug}/`}>{c.nombre}</Link></li>)}</ul>
        </nav>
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
