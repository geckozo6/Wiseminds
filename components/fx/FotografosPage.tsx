import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Locaciones from "./Locaciones";
import SpotsPortada from "./SpotsPortada";
import ComunidadPortada from "./ComunidadPortada";
import HeroFotos from "./HeroFotos";
import { Ejemplo, Encabezado, Pie } from "./Marco";
import { fx, locaciones, perfiles } from "@/lib/fotografos";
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
            <ComunidadPortada etiqueta={<Ejemplo>Perfiles de muestra</Ejemplo>} muestra={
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
            } />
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
          </div>
        </section>

        <section id="renta-tu-espacio" className="fx-section fx-alt fx-para-dueno">
          <div className="fx-wrap">
            <p className="fx-eyebrow">Renta tu espacio</p>
            <h2 className="fx-h2">¿Tienes una azotea, terraza o estudio fotogénico? <em>Réntalo a fotógrafos por hora.</em></h2>
            <ol className="fx-steps">
              {pasosDuenos.map((p, i) => (
                <li key={p.t}><span className="fx-num">0{i + 1}</span><h3>{p.t}</h3><p className="fx-muted">{p.d}</p></li>
              ))}
            </ol>
            <p className="fx-q"><Link href="/fotografos/publicar-locacion/" className="fx-btn fx-btn-accent">Publicar mi espacio</Link></p>
          </div>
        </section>

        <section id="unete" className="fx-section">
          <div className="fx-wrap">
            <p className="fx-eyebrow">Únete</p>
            <h2 className="fx-h2">¿Qué quieres hacer?</h2>
            <div className="fx-elige">
              <Link href="/fotografos/spots/agregar/" className="fx-elige-op fx-para-comunidad">
                <img src="/img/fotografos/bernal-ig.webp" alt="" loading="lazy" />
                <span className="fx-sello">Comunidad</span>
                <b>Quiero compartir mis spots y que me encuentren</b>
                <span className="fx-muted">Sube lugares y fotos al mapa con tu crédito y tus redes verificadas. Basta tu nombre y correo.</span>
                <span className="fx-elige-ir">Crear mi cuenta →</span>
              </Link>
              <Link href="/fotografos/empezar/" className="fx-elige-op fx-para-foto">
                <img src="/img/fotografos/iglesia.webp" alt="" loading="lazy" />
                <span className="fx-sello">Soy fotógrafo</span>
                <b>Quiero mi sitio con dominio y reservas</b>
                <span className="fx-muted">Portafolio con tu dominio, reservas de sesión y panel para tus fotos.</span>
                <span className="fx-elige-ir">Armar mi sitio →</span>
              </Link>
              <Link href="/fotografos/publicar-locacion/" className="fx-elige-op fx-para-dueno">
                <img src="/img/fotografos/loc-terraza.webp" alt="" loading="lazy" />
                <span className="fx-sello">Tengo un espacio</span>
                <b>Quiero rentar mi espacio a fotógrafos por hora</b>
                <span className="fx-muted">Azotea, terraza, estudio, casa o patio, con tus reglas, horarios y precio.</span>
                <span className="fx-elige-ir">Publicar mi espacio →</span>
              </Link>
            </div>
            <Link href="/fotografos/cuenta/" className="fx-ya-miembro">
              <span><b>¿Ya eres miembro?</b> Entra con tu correo a tus spots, tu perfil, tu página o tu espacio.</span>
              <span className="fx-btn fx-btn-chico">Entrar a mi panel →</span>
            </Link>
          </div>
        </section>

        <section className="fx-cta">
          <img src="/img/fotografos/playa.webp" alt="" loading="lazy" />
          <div className="fx-wrap">
            <h2 className="fx-display fx-display-sm">Sal a buscar <em>la hora dorada.</em></h2>
            <p><Link href="/fotografos/spots/" className="fx-btn fx-btn-light">Ver el mapa de spots</Link></p>
            <p className="fx-small fx-muted">¿Dudas? Escríbenos a <a href={`mailto:${sl.contactEmail}`}>{sl.contactEmail}</a></p>
          </div>
        </section>
      </main>
      <Pie />
    </div>
  );
}
