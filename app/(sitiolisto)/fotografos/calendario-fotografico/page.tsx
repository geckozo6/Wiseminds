import type { Metadata } from "next";
import Link from "next/link";
import { LunasMes } from "@/components/fx/Cielo";
import PaginaGuia from "@/components/fx/PaginaGuia";
import { fx } from "@/lib/fotografos";
import { enMes, eventos, meses } from "@/lib/guias";

const description = "Calendario de fotografía en México mes por mes: mariposa monarca, jacarandas, luciérnagas, cempasúchil, ballenas, lluvias de estrellas, Vía Láctea y lunas llenas.";
export const metadata: Metadata = {
  title: { absolute: `Calendario fotográfico de México: qué fotografiar cada mes | ${fx.name}` }, description,
  alternates: { canonical: "/fotografos/calendario-fotografico/" }, openGraph: { title: "Calendario fotográfico de México", description },
};

export default function Page() {
  return (
    <PaginaGuia actual="/fotografos/calendario-fotografico/" ruta={[{ href: "/fotografos/guias/", nombre: "Guías" }, { nombre: "Calendario fotográfico" }]}
      eyebrow="Guía · Temporadas" titulo={<>Qué fotografiar en México <em>cada mes</em></>}
      lead="Temporadas de naturaleza, fiestas, lluvias de estrellas y lunas, mes por mes. Las fechas de temporada son aproximadas: cambian con el clima y cada lugar anuncia las suyas.">
      <ol className="fx-meses">
        {meses.map((nombre, i) => (
          <li key={nombre} className="fx-mes">
            <h2>{nombre}</h2>
            <LunasMes mes={i + 1} />
            <ul>
              {eventos.filter((ev) => enMes(ev, i + 1)).map((ev) => ev.hasta && ev.mes !== i + 1 ? (
                <li key={ev.nombre} className="fx-sigue">Sigue: {ev.liga ? <Link href={ev.liga}>{ev.nombre}</Link> : ev.nombre} <span>(hasta {meses[ev.hasta - 1]})</span></li>
              ) : (
                <li key={ev.nombre}>
                  <strong>{ev.liga ? <Link href={ev.liga}>{ev.nombre}</Link> : ev.nombre}</strong>
                  <p>{ev.detalle}{ev.donde ? ` · ${ev.donde}` : ""}</p>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <p className="fx-fuentes">Lluvias de estrellas: calendario 2027 de la <a href="https://www.imo.net/calendar/" rel="noopener" target="_blank">International Meteor Organization</a>. Lunas: cálculo astronómico, hora del centro de México. ¿Falta algo? <Link href="/fotografos/guias/#sugerir">Sugiérelo</Link>.</p>
    </PaginaGuia>
  );
}
