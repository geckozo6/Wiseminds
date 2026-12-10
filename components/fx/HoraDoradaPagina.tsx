// Página de la calculadora (general o de una ciudad): encabezado, calculadora, explicación y ligas a las demás ciudades.
import Link from "next/link";
import HoraDorada from "./HoraDorada";
import { Encabezado, Pie } from "./Marco";
import CompartirPagina from "./CompartirPagina";
import Migas from "./Migas";
import { ciudades, type Ciudad } from "@/lib/horaDorada";

const preguntas = [
  ["¿Qué es la hora dorada?", "Es el rato después de que sale el sol y antes de que se meta, cuando el sol está bajo (entre 6° sobre el horizonte y 4° por debajo). La luz llega de lado, cálida y suave: las sombras se alargan, la piel se ve mejor y el cielo se pinta."],
  ["¿Cuánto dura?", "En México, entre 40 minutos y una hora, según la época del año y qué tan al norte estés. Cerca del ecuador el sol baja más rápido y dura menos; en invierno y más al norte dura un poco más."],
  ["¿Y la hora azul?", "Es el rato justo antes del amanecer y justo después del atardecer, con el sol entre 4° y 6° por debajo del horizonte. El cielo queda azul profundo y parejo, y las luces de la ciudad ya están prendidas: ideal para arquitectura y paisaje urbano."],
  ["¿Por qué en mi foto se acabó antes?", "Las horas se calculan con el horizonte despejado. Si hay montañas, edificios o árboles, el sol se esconde antes: llega 20 o 30 minutos antes de la hora y busca un punto alto o abierto."],
] as const;

export default function HoraDoradaPagina({ ciudad, general }: { ciudad: Ciudad; general?: boolean }) {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail">
        <div className="fx-wrap">
          <Migas ruta={general ? [{ href: "/fotografos/guias/", nombre: "Guías" }, { nombre: "Hora dorada" }]
            : [{ href: "/fotografos/guias/", nombre: "Guías" }, { href: "/fotografos/hora-dorada/", nombre: "Hora dorada" }, { nombre: ciudad.nombre }]} />
          <div className="fx-detail-head">
            <div>
              <p className="fx-eyebrow">Calculadora · Luz</p>
              <h1 className="fx-h1">{general ? <>Hora dorada <em>hoy</em></> : <>Hora dorada hoy <em>en {ciudad.nombre}</em></>}</h1>
              <p className="fx-lead fx-lead-dark">
                {general
                  ? "A qué hora es la hora dorada y la hora azul hoy en tu ciudad, por la mañana y por la tarde, y los próximos días. Y dónde aprovecharla cerca."
                  : `A qué hora es la hora dorada y la hora azul hoy en ${ciudad.nombre}, por la mañana y por la tarde, y los próximos días. Y spots cerca para aprovecharla.`}
              </p>
            </div>
            <div className="fx-detail-actions"><CompartirPagina frase="Hora dorada" sub={general ? "Hoy, en tu ciudad" : `Hoy en ${ciudad.nombre}`} geo={general ? undefined : { lat: ciudad.lat, lng: ciudad.lng }} /></div>
          </div>
          <HoraDorada inicial={ciudad} />
          <section className="fx-hd-info" aria-label="Preguntas frecuentes">
            {preguntas.map(([q, a]) => <div key={q}><h2>{q}</h2><p>{a}</p></div>)}
          </section>
          <nav className="fx-hd-ciudades" aria-label="Hora dorada en otras ciudades">
            <h2 className="fx-h3">Hora dorada en otras ciudades</h2>
            <ul>{ciudades.filter((c) => c.slug !== (general ? "" : ciudad.slug)).map((c) => <li key={c.slug}><Link href={`/fotografos/hora-dorada/${c.slug}/`}>{c.nombre}</Link></li>)}</ul>
          </nav>
        </div>
      </main>
      <Pie />
    </div>
  );
}
