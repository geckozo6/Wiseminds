import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Locaciones from "./Locaciones";
import SpotsPortada from "./SpotsPortada";
import ComunidadPortada from "./ComunidadPortada";
import Cifras from "./Cifras";
import HeroFotos from "./HeroFotos";
import { Ejemplo, Encabezado, Pie } from "./Marco";
import { fx, locaciones, perfiles, plantillas } from "@/lib/fotografos";
import { money } from "@/lib/site";
import { sector, sl } from "@/lib/sitiolisto";

// Mismo orden que «Únete»: de lo que cualquiera puede usar hoy a lo que se contrata.
const ejes = [
  { n: "01", t: "Que te encuentren por lo que fotografías", d: "Cada spot y cada foto que compartes lleva tu nombre y tus redes. Tu aporte al mapa trabaja como portafolio.", tag: "Comunidad · solo tu correo", href: "/fotografos/comunidad/", cta: "Conocer la comunidad", img: "/img/fotografos/mural-1.webp" },
  { n: "02", t: "Llega sabiendo dónde sale la foto", d: "Un mapa que arman fotógrafos: fotos reales del lugar, a qué hora pega la luz y si piden permiso. Menos scouting a ciegas.", tag: "Spots · abierto a todos", href: "/fotografos/spots/", cta: "Explorar el mapa", img: "/img/fotografos/cdmx-noche.webp" },
  { n: "03", t: "Que te reserven sin perseguir a nadie por DM", d: "Tu página con tus paquetes y precios; el cliente pide fecha, tú confirmas y queda apartada con anticipo.", tag: "Tu sitio · página de reservas", href: "/fotografos/ejemplo/", cta: "Ver un sitio de ejemplo", img: "/img/fotografos/ejemplo-sitio.webp" },
  { n: "04", t: "Renta tu azotea, terraza o estudio por hora", d: "Publica tu espacio con tus reglas, horarios y precio. El fotógrafo pide fecha y tú confirmas.", tag: "Espacios en renta", href: "#renta-tu-espacio", cta: "Publicar mi espacio", img: "/img/fotografos/loc-terraza.webp" },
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
        name: `${fx.name}: sitio, comunidad y spots para fotógrafos`,
        description: s.lead,
        audience: { "@type": "Audience", audienceType: "Fotógrafos y quienes rentan espacios para sesiones" },
        offers: [
          { "@type": "Offer", name: "Alta con dominio", price: String(s.setup), priceCurrency: "MXN" },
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
          <HeroFotos />
          <div className="fx-wrap fx-hero-in">
            <p className="fx-eyebrow">Comunidad · Spots · Tu sitio · Espacios en renta</p>
            <h1 className="fx-display">La luz ya está.<br /><em>Falta el lugar.</em></h1>
            <p className="fx-lead">Una comunidad de fotógrafos de todo México: un mapa de spots que armamos entre todos, un perfil para que te encuentren, una página para que te reserven y espacios que se rentan por hora para tus sesiones.</p>
            <div className="fx-actions">
              <a href="#unete" className="fx-btn fx-btn-light">Únete a la comunidad</a>
              <Link href="/fotografos/spots/" className="fx-btn fx-btn-ghost">Explorar el mapa de spots</Link>
            </div>
            <p className="fx-ya-cliente">¿Ya eres miembro? <Link href="/fotografos/cuenta/">Entra a tu panel →</Link></p>
          </div>
        </section>

        <section className="fx-ejes" aria-label="Qué es">
          <div className="fx-wrap fx-ejes-grid">
            {ejes.map((e) => (
              <Link key={e.n} href={e.href} className="fx-eje">
                <span className="fx-eje-foto"><img src={e.img} alt="" loading="lazy" /><b>{e.n}</b></span>
                <span className="fx-num">{e.tag}</span><h2>{e.t}</h2><p className="fx-muted">{e.d}</p>
                <span className="fx-eje-cta">{e.cta} →</span>
              </Link>
            ))}
          </div>
        </section>

        <section id="comunidad" className="fx-section fx-claro">
          <div className="fx-wrap">
            <ComunidadPortada relleno={perfiles.map((p) => (
              <article key={p.slug} className="fx-person fx-miembro fx-person-ejemplo">
                <span className="fx-miembro-foto">
                  <img src={p.img} alt={p.alt} loading="lazy" width={592} height={658} />
                  <span className="fx-miembro-sello">● Disponible</span>
                </span>
                <div>
                  <h3>{p.name}</h3>
                  <p className="fx-muted">{p.specialty} · {p.city}</p>
                  <p className="fx-small">Sesiones desde <b data-ejemplo="">{money(p.desde)}</b></p>
                  <p className="fx-ejemplo-nota">Perfil de ejemplo</p>
                </div>
              </article>
            ))} />
          </div>
        </section>

        <section id="spots" className="fx-section">
          <div className="fx-wrap">
            <div className="fx-head">
              <div>
                <p className="fx-eyebrow">Spots</p>
                <h2 className="fx-h2">Dónde sale <em>la foto</em></h2>
                <p className="fx-lead fx-lead-dark">Miradores, murales, cenotes y pueblos que comparten fotógrafos de todo México, con fotos reales y tips de luz. Cualquiera puede sumar los suyos.</p>
              </div>
            </div>
            <SpotsPortada />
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
              <p>Alta con dominio: <strong>{money(s.setup!)}</strong></p>
              <p className="fx-muted fx-small">Incluye tu dominio .com o .mx el primer año, certificado de seguridad y la publicación.</p>
              <Link href="/fotografos/empezar/" className="fx-btn fx-btn-accent">Armar mi sitio</Link>
              <Link href="/fotografos/ejemplo/" className="fx-price-ejemplo">Ver un sitio de ejemplo y sus 5 diseños →</Link>
            </div>
          </div>
          <div className="fx-wrap fx-disenos">
            <Link href="/fotografos/ejemplo/" className="fx-disenos-grande">
              <span className="fx-disenos-barra" aria-hidden="true"><i /><i /><i /><em>marianarios.mx</em></span>
              <img src="/img/fotografos/ejemplo-sitio.webp" alt="Sitio de ejemplo de una fotógrafa, con portada, galería y botón para reservar" loading="lazy" width={960} height={600} />
            </Link>
            <div>
              <p className="fx-eyebrow">5 diseños</p>
              <h3 className="fx-disenos-t">Elige cómo se ve. <em>Cámbialo cuando quieras.</em></h3>
              <ul className="fx-disenos-lista">
                {plantillas.map((t) => (
                  <li key={t.id}><Link href={`/fotografos/ejemplo/?tpl=${t.id}`}>
                    <img src={`/img/fotografos/disenos/${t.id}.webp`} alt="" loading="lazy" width={320} height={200} />
                    <span><b>{t.nombre}</b><small>{t.para}</small></span>
                  </Link></li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="locaciones" className="fx-section fx-alt">
          <div className="fx-wrap">
            <div className="fx-head">
              <div>
                <p className="fx-eyebrow">Espacios en renta</p>
                <h2 className="fx-h2">Espacios con buena luz, <em>por hora</em></h2>
              </div>
              <Ejemplo>Espacios de muestra</Ejemplo>
            </div>
            <Locaciones items={locaciones} />
            <div id="renta-tu-espacio" className="fx-dueno">
              <div>
                <p className="fx-eyebrow">¿El espacio es tuyo?</p>
                <h3 className="fx-dueno-t">Tu azotea, terraza o estudio <em>también puede estar aquí.</em></h3>
                <p><Link href="/fotografos/publicar-locacion/" className="fx-btn fx-btn-accent">Publicar mi espacio</Link></p>
              </div>
              <ol className="fx-dueno-pasos">
                {pasosDuenos.map((p, i) => (
                  <li key={p.t}><span className="fx-num">0{i + 1}</span><b>{p.t}</b><span className="fx-muted">{p.d}</span></li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="unete" className="fx-cta">
          <img src="/img/fotografos/playa.webp" alt="" loading="lazy" />
          <div className="fx-wrap">
            <h2 className="fx-display fx-display-sm">Sal a buscar <em>la hora dorada.</em></h2>
            <Cifras />
            <div className="fx-actions">
              <Link href="/fotografos/spots/agregar/" className="fx-btn fx-btn-light">Únete a la comunidad</Link>
              <Link href="/fotografos/spots/" className="fx-btn fx-btn-ghost">Ver el mapa de spots</Link>
            </div>
            <p className="fx-cta-otros">
              <Link href="/fotografos/empezar/">¿Eres fotógrafo? Arma tu sitio →</Link>
              <Link href="/fotografos/publicar-locacion/">¿Tienes un espacio? Publícalo →</Link>
              <Link href="/fotografos/cuenta/">¿Ya eres miembro? Entra a tu panel →</Link>
            </p>
            <p className="fx-small fx-muted">¿Dudas? Escríbenos a <a href={`mailto:${sl.contactEmail}`}>{sl.contactEmail}</a></p>
          </div>
        </section>
      </main>
      <Pie />
    </div>
  );
}
