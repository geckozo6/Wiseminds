import type { Metadata } from "next";
import Link from "next/link";
import Convocatorias from "@/components/fx/Convocatorias";
import AgregarEvento from "@/components/fx/AgregarEvento";
import CalendarioMeses from "@/components/fx/CalendarioMeses";
import PaginaGuia from "@/components/fx/PaginaGuia";
import { fx } from "@/lib/fotografos";

const description = "Calendario de fotografía en México mes por mes: Guelaguetza, Día de Muertos, carnavales, parachicos, Globo de León, mariposa monarca, ballenas, luciérnagas, tiburón ballena, lluvias de estrellas y lunas llenas.";
export const metadata: Metadata = {
  title: { absolute: `Calendario fotográfico de México: qué fotografiar cada mes | ${fx.name}` }, description,
  alternates: { canonical: "/fotografos/calendario-fotografico/" }, openGraph: { title: "Calendario fotográfico de México", description },
};

export default function Page() {
  return (
    <PaginaGuia actual="/fotografos/calendario-fotografico/" ruta={[{ href: "/fotografos/calendario-fotografico/", nombre: "Calendario" }, { nombre: "Qué fotografiar" }]}
      eyebrow="Calendario · Fiestas y temporadas" titulo={<>Qué fotografiar en México <em>cada mes</em></>}
      lead="Fiestas, temporadas de naturaleza, lluvias de estrellas y lunas, mes por mes. Las fechas de temporada son aproximadas: cambian con el clima y cada lugar anuncia las suyas.">
      <section className="fx-guia-seccion fx-conv-portada">
        <h2>Concursos que cierran pronto</h2>
        <Convocatorias limite={3} />
        <p><Link href="/fotografos/convocatorias/" className="fx-link-flecha">Ver todas las convocatorias abiertas →</Link></p>
      </section>
      <CalendarioMeses />
      <p className="fx-fuentes">Lluvias de estrellas: calendario 2027 de la <a href="https://www.imo.net/calendar/" rel="noopener" target="_blank">International Meteor Organization</a>. Lunas: cálculo astronómico, hora del centro de México. Fechas de fiestas: anuncios oficiales de cada estado; confírmalas antes de viajar.</p>
      <section id="agregar-evento" className="fx-guia-seccion">
        <h2>¿Falta un evento?</h2>
        <p className="fx-muted">Fiestas de tu pueblo, temporadas de aves, floraciones… Agrégalo y, cuando lo revisemos, aparece en el calendario con tu crédito.</p>
        <AgregarEvento />
      </section>
    </PaginaGuia>
  );
}
