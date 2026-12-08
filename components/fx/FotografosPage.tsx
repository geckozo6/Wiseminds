import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Cuestionario from "@/components/sl/Cuestionario";
import Locaciones from "./Locaciones";
import { Ejemplo, Encabezado, Pie } from "./Marco";
import { fx, locaciones, perfiles } from "@/lib/fotografos";
import { money } from "@/lib/site";
import { sector, sl } from "@/lib/sitiolisto";

const ejes = [
  { n: "01", t: "Tu sitio", d: "Portafolio con tu dominio, paquetes claros y solicitudes de reserva que confirmas desde tu panel." },
  { n: "02", t: "La comunidad", d: "Tu perfil junto al de otros fotógrafos. Ahí te encuentran clientes y colegas." },
  { n: "03", t: "Las locaciones", d: "Azoteas, terrazas, estudios y patios que se rentan por hora, con reglas y horarios claros." },
];

const pasosDuenos = [
  { t: "Publicas tu espacio", d: "Fotos, reglas, horarios y precio por hora. Tú decides qué se permite y cuándo." },
  { t: "Te piden fecha", d: "El fotógrafo elige fecha, horas y personas, y te manda la solicitud." },
  { t: "Confirmas y apartas", d: "Confirmas si está libre, se aparta con el anticipo y el resto se liquida el día de la sesión." },
];

export default function FotografosPage() {
  const s = sector("fotografos");
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: `${fx.name}: sitio, comunidad y locaciones para fotógrafos`,
        description: s.lead,
        audience: { "@type": "Audience", audienceType: "Fotógrafos y dueños de locaciones" },
        offers: [
          { "@type": "Offer", name: "Configuración inicial", price: String(s.setup), priceCurrency: "MXN" },
          { "@type": "Offer", name: "Suscripción mensual", price: String(s.monthly), priceCurrency: "MXN" },
        ],
      },
    ],
  };

  return (
    <div className="sl sl-fotografos fx">
      <JsonLd data={schema} />
      <Encabezado sobre />

      <main id="contenido">
        <section className="fx-hero">
          <picture>
            <source media="(max-width: 700px)" srcSet="/img/fotografos/hero-bernal-m.webp" />
            <img src="/img/fotografos/hero-bernal.webp" alt="Atardecer sobre la Peña de Bernal y los techos del pueblo" fetchPriority="high" width={1920} height={1080} />
          </picture>
          <div className="fx-wrap fx-hero-in">
            <p className="fx-eyebrow">Fotógrafos · Comunidad · Locaciones</p>
            <h1 className="fx-display">La luz ya está.<br /><em>Falta el lugar.</em></h1>
            <p className="fx-lead">Tu portafolio con solicitudes de reserva, una comunidad donde te encuentran, y locaciones que se rentan por hora.</p>
            <div className="fx-actions">
              <a href="#para-fotografos" className="fx-btn fx-btn-light">Soy fotógrafo</a>
              <a href="#para-duenos" className="fx-btn fx-btn-ghost">Tengo una locación</a>
            </div>
          </div>
          <p className="fx-credit">Peña de Bernal, Querétaro · 7:12 p. m.</p>
        </section>

        <section className="fx-ejes" aria-label="Qué es">
          <div className="fx-wrap fx-ejes-grid">
            {ejes.map((e) => (
              <div key={e.n}><span className="fx-num">{e.n}</span><h2>{e.t}</h2><p className="fx-muted">{e.d}</p></div>
            ))}
          </div>
        </section>

        <section id="locaciones" className="fx-section">
          <div className="fx-wrap">
            <div className="fx-head">
              <div>
                <p className="fx-eyebrow">Locaciones</p>
                <h2 className="fx-h2">Lugares con buena luz, <em>por hora</em></h2>
              </div>
              <Ejemplo>Locaciones de muestra</Ejemplo>
            </div>
            <Locaciones items={locaciones} />
          </div>
        </section>

        <section id="comunidad" className="fx-section fx-alt">
          <div className="fx-wrap">
            <div className="fx-head">
              <div>
                <p className="fx-eyebrow">Comunidad</p>
                <h2 className="fx-h2">Fotógrafos <em>que se dejan encontrar</em></h2>
              </div>
              <Ejemplo>Perfiles de muestra</Ejemplo>
            </div>
            <div className="fx-people">
              {perfiles.map((p) => (
                <article key={p.slug} className="fx-person">
                  <img src={p.img} alt={p.alt} loading="lazy" width={592} height={658} />
                  <div>
                    <h3>{p.name}</h3>
                    <p className="fx-muted">{p.specialty} · {p.city}</p>
                    <p className="fx-small">Sesiones desde <b data-ejemplo="">{money(p.desde)}</b></p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="para-fotografos" className="fx-section">
          <div className="fx-wrap fx-split">
            <div>
              <p className="fx-eyebrow">Para fotógrafos</p>
              <h2 className="fx-h2">Tu sitio, tu agenda <em>y tus reservas</em></h2>
              <ul className="fx-checks">{s.incluye.map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
            <div className="fx-price">
              <p className="fx-eyebrow">Suscripción</p>
              <p className="fx-price-n">{money(s.monthly!)}</p>
              <p className="fx-muted">al mes</p>
              <p>Configuración inicial: <strong>{money(s.setup!)}</strong></p>
              <a href="#empezar-fotografo" className="fx-btn fx-btn-accent">Armar mi sitio</a>
            </div>
          </div>
          <div id="empezar-fotografo" className="fx-wrap fx-q">
            <h3 className="fx-h3">Configura tu sitio</h3>
            <p className="fx-muted">Se guarda en este navegador. A la derecha ves tu página con tus datos.</p>
            <Cuestionario id="fotografos" />
          </div>
        </section>

        <section id="para-duenos" className="fx-section fx-alt">
          <div className="fx-wrap">
            <p className="fx-eyebrow">Para dueños de locaciones</p>
            <h2 className="fx-h2">¿Tienes una azotea con vista? <em>Réntala por hora.</em></h2>
            <ol className="fx-steps">
              {pasosDuenos.map((p, i) => (
                <li key={p.t}><span className="fx-num">0{i + 1}</span><h3>{p.t}</h3><p className="fx-muted">{p.d}</p></li>
              ))}
            </ol>
            <div className="fx-q">
              <h3 className="fx-h3">Publica tu locación</h3>
              <p className="fx-muted">Revisamos cada espacio antes de publicarlo. Te contactamos con las condiciones.</p>
              <Cuestionario id="locaciones" />
            </div>
          </div>
        </section>

        <section className="fx-cta">
          <img src="/img/fotografos/playa.webp" alt="" loading="lazy" />
          <div className="fx-wrap">
            <h2 className="fx-display fx-display-sm">Sal a buscar <em>la hora dorada.</em></h2>
            <p><Link href="/fotografos/#locaciones" className="fx-btn fx-btn-light">Ver locaciones</Link></p>
            <p className="fx-small fx-muted">¿Dudas? Escríbenos a <a href={`mailto:${sl.contactEmail}`}>{sl.contactEmail}</a></p>
          </div>
        </section>
      </main>
      <Pie />
    </div>
  );
}
