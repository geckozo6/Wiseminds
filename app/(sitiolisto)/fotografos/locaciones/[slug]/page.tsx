import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Guardar from "@/components/fx/Guardar";
import { Ejemplo, Encabezado, Pie } from "@/components/fx/Marco";
import Reserva from "@/components/fx/Reserva";
import { fx, locacion, locaciones } from "@/lib/fotografos";
import Migas from "@/components/fx/Migas";
import { money } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => locaciones.map((l) => ({ slug: l.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = locacion((await params).slug);
  return l ? { title: { absolute: `${l.name}, ${l.zona} | ${fx.name}` }, alternates: { canonical: `/fotografos/locaciones/${l.slug}/` } } : {};
}

export default async function Page({ params }: Props) {
  const l = locacion((await params).slug);
  if (!l) notFound();
  const otras = locaciones.filter((x) => x.slug !== l.slug).slice(0, 3);

  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail">
        <div className="fx-wrap">
          <Migas ruta={[{ href: "/fotografos/spots/", nombre: "Spots" }, { href: "/fotografos/#locaciones", nombre: "En renta" }, { nombre: l.name }]} />
          <div className="fx-detail-head">
            <div>
              <p className="fx-eyebrow">{l.zona}</p>
              <h1 className="fx-h1">{l.name}</h1>
            </div>
            <div className="fx-detail-actions"><Ejemplo>Espacio de muestra</Ejemplo><Guardar slug={l.slug} name={l.name} /></div>
          </div>
          <img className="fx-detail-img" src={l.img} alt={l.alt} width={800} height={584} />
          <div className="fx-detail-grid">
            <div>
              <p className="fx-lead fx-lead-dark">{l.descripcion}</p>
              <ul className="fx-tags">{l.etiquetas.map((t) => <li key={t}>{t}</li>)}</ul>
              <dl className="fx-facts">
                <div><dt>Precio</dt><dd><span data-ejemplo="">{money(l.precioHora)}</span> / hora</dd></div>
                <div><dt>Reserva</dt><dd>De {l.minHoras} a {l.maxHoras} horas</dd></div>
                <div><dt>Capacidad</dt><dd>Hasta {l.capacidad} personas</dd></div>
              </dl>
              <h2 className="fx-h3">Horarios</h2>
              <table className="fx-table"><tbody>{l.horarios.map((h) => <tr key={h.dias}><th scope="row">{h.dias}</th><td>{h.horas}</td></tr>)}</tbody></table>
              <h2 className="fx-h3">Reglas del espacio</h2>
              <ul className="fx-rules">{l.reglas.map((r) => <li key={r}>{r}</li>)}</ul>
              <h2 className="fx-h3">Incluye</h2>
              <ul className="fx-checks">{l.incluye.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
            <aside><Reserva l={l} /></aside>
          </div>

          <h2 className="fx-h2 fx-more">Otras locaciones</h2>
          <div className="fx-more-grid">
            {otras.map((o) => (
              <Link key={o.slug} href={`/fotografos/locaciones/${o.slug}/`} className="fx-mini">
                <img src={o.img} alt={o.alt} loading="lazy" width={800} height={584} />
                <span><b>{o.name}</b><small>{o.zona}</small></span>
              </Link>
            ))}
          </div>
        </div>
      </main>
      <Pie />
    </div>
  );
}
