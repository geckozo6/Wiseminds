import type { Metadata } from "next";
import Link from "next/link";
import PaginaGuia from "@/components/fx/PaginaGuia";
import PortadasRutas from "@/components/fx/PortadasRutas";
import RutasComunidad from "@/components/fx/RutasComunidad";
import { medir, rutasCuradas } from "@/lib/rutasCuradas";
import { horasTexto, kmTexto } from "@/lib/rutas";
import { fx } from "@/lib/fotografos";

const description = "Rutas fotográficas en México para hacer en un día: paradas en orden, la mejor hora de luz de cada una, distancias y el recorrido listo para abrir en Google Maps.";
export const metadata: Metadata = { title: `Rutas fotográficas en México | ${fx.name}`, description, alternates: { canonical: "/fotografos/rutas/" } };

export default function Page() {
  const rutas = rutasCuradas.map((r) => ({ ...r, ...medir(r) }));
  return (
    <PaginaGuia actual="/fotografos/rutas/" ruta={[{ nombre: "Rutas" }]}
      eyebrow="Rutas fotográficas" titulo={<>Un día, <em>varias fotos</em></>}
      lead="Recorridos para hacer de un jalón: cada parada en orden, a la hora en que mejor pega la luz, con la distancia entre una y otra y el recorrido listo para el celular.">
      <PortadasRutas>
        {rutas.map((r) => (
          <Link key={r.slug} href={`/fotografos/rutas/${r.slug}/`} className="fx-rc-tarjeta" data-ruta={r.slug}>
            <span className="fx-rc-tarjeta-foto"><span className="fx-rc-sinfoto" aria-hidden="true" /></span>
            <span className="fx-rc-tarjeta-txt">
              <small>{r.lugar} · {r.modo}</small>
              <b>{r.titulo}</b>
              <span>{r.paradas.length} paradas · {kmTexto(r.km)} · ~{horasTexto(r.horas)}</span>
            </span>
          </Link>
        ))}
      </PortadasRutas>
      <section className="fx-rc-armar">
        <div>
          <h2 className="fx-h2">Arma <em>tu ruta</em></h2>
          <p className="fx-muted">Junta tus spots favoritos en el orden en que los harías, o remezcla una de estas. Se comparte con un link; si queda buena, pide que sea oficial.</p>
        </div>
        <Link href="/fotografos/rutas/armar/" className="fx-btn fx-btn-light">Arma una ruta</Link>
      </section>
      <RutasComunidad />
      <section className="fx-rc-auto">
        <h2 className="fx-h2">¿Tu ciudad no está? <em>Hay una por cercanía.</em></h2>
        <p className="fx-muted">En cada ciudad y en cada spot armamos una ruta con los spots que quedan cerca, en orden y respetando la mejor luz de cada uno.</p>
        <Link href="/fotografos/lugares-para-fotos/" className="fx-btn fx-btn-ghost">Ver lugares por ciudad →</Link>
      </section>
    </PaginaGuia>
  );
}
