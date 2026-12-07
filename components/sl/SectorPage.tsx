import Link from "next/link";
import Cuestionario from "./Cuestionario";
import JsonLd from "@/components/JsonLd";
import { money, PENDIENTE } from "@/lib/site";
import { directorio, sector, sl, type Sector } from "@/lib/sitiolisto";

const pasos = [
  { t: "Llenas un cuestionario", d: "Tus datos de contacto, tus precios y cómo trabajas. Unos 10 minutos." },
  { t: "Eliges tu plantilla", d: "Ves tu página con tus datos mientras escribes y eliges el estilo que más te guste." },
  { t: "La dejamos lista", d: "Configuramos dominio, agenda, cobro y tu ficha de Google. Tú solo confirmas lo que pide tu firma." },
];

// Página completa de un sector: presentación, precio, ejemplos y cuestionario.
export default function SectorPage({ id }: { id: Sector["id"] }) {
  const s = sector(id);
  const hechos = directorio.filter((x) => x.sector === id);
  const precio = (n: number | null, dato: string) => (n ? money(n) : PENDIENTE(dato));
  // Las ofertas con precio van como datos estructurados: así la verificación las reconoce como oficiales.
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: `${sl.name}: ${s.label}`,
        description: s.lead,
        audience: { "@type": "Audience", audienceType: s.who },
        offers: [
          ...(s.setup ? [{ "@type": "Offer", name: "Configuración inicial", price: String(s.setup), priceCurrency: "MXN" }] : []),
          ...(s.monthly ? [{ "@type": "Offer", name: "Suscripción mensual", price: String(s.monthly), priceCurrency: "MXN" }] : []),
        ],
      },
    ],
  };

  return (
    <div className={`sl sl-${id}`}>
      <JsonLd data={schema} />
      <header className="sl-nav">
        <div className="sl-wrap sl-nav-bar">
          <Link href={`/${id}/`} className="sl-brand"><span className="sl-logo" aria-hidden="true">✓</span>{sl.name}</Link>
          <nav className="sl-links" aria-label="Principal">
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#precio">Precio</a>
            {hechos.length > 0 && <a href="#ejemplos">Ejemplos</a>}
          </nav>
          <a href="#empezar" className="sl-btn sl-btn-primary">Empezar</a>
        </div>
      </header>

      <main id="contenido">
        <section className="sl-hero">
          <div className="sl-wrap sl-hero-grid">
            <div>
              <p className="sl-kicker">{s.kicker}</p>
              <h1 className="sl-display">{s.title}</h1>
              <p className="sl-lead">{s.lead}</p>
              <div className="sl-actions">
                <a href="#empezar" className="sl-btn sl-btn-primary">Empezar mi sitio</a>
                <a href="#como-funciona" className="sl-btn sl-btn-ghost">Cómo funciona</a>
              </div>
            </div>
            <div className="sl-mock" aria-hidden="true">
              <div className="sl-mock-bar"><span /><span /><span /></div>
              <div className="sl-mock-body">
                <div className="sl-mock-h" /><div className="sl-mock-l" /><div className="sl-mock-l short" />
                <div className="sl-mock-cta" />
                <div className="sl-mock-cards"><div /><div /><div /></div>
              </div>
              <ul className="sl-mock-checks"><li>Dominio</li><li>Agenda</li><li>Cobro</li><li>Google Business</li></ul>
            </div>
          </div>
        </section>

        <section id="como-funciona" className="sl-section">
          <div className="sl-wrap">
            <h2 className="sl-h2">Cómo funciona</h2>
            <ol className="sl-steps">
              {pasos.map((p, i) => (
                <li key={p.t} className="sl-card"><span className="sl-step-n">{i + 1}</span><h3>{p.t}</h3><p className="sl-muted">{p.d}</p></li>
              ))}
            </ol>
          </div>
        </section>

        <section id="precio" className="sl-section sl-alt">
          <div className="sl-wrap sl-price-grid">
            <div>
              <h2 className="sl-h2">Qué incluye</h2>
              <ul className="sl-checks">{s.incluye.map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
            <div className="sl-card sl-price">
              <p className="sl-label">{s.label}</p>
              <p className="sl-price-n">{precio(s.monthly, "precio mensual")}</p>
              <p className="sl-muted">al mes</p>
              <p>Configuración inicial: <strong>{precio(s.setup, "configuración")}</strong></p>
              <a href="#empezar" className="sl-btn sl-btn-primary">Empezar mi sitio</a>
            </div>
          </div>
        </section>

        {hechos.length > 0 && (
          <section id="ejemplos" className="sl-section">
            <div className="sl-wrap">
              <h2 className="sl-h2">Sitios hechos</h2>
              <div className="sl-grid3">
                {hechos.map((h) => (
                  <article key={h.url} className="sl-card">
                    <h3>{h.name}</h3>
                    <p className="sl-muted">{h.specialty} · {h.city}</p>
                    <p><a className="sl-link" href={h.url} target="_blank" rel="noopener">{h.url.replace("https://", "")}</a></p>
                    {h.maps && <p><a className="sl-link" href={h.maps} target="_blank" rel="noopener">Ver en Google Maps</a></p>}
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        <section id="empezar" className="sl-section sl-alt">
          <div className="sl-wrap">
            <h2 className="sl-h2">Configura tu sitio</h2>
            <p className="sl-lead sl-narrow">Se guarda en este navegador, así que puedes dejarlo y volver. A la derecha ves tu página con tus datos.</p>
            <Cuestionario id={id} />
          </div>
        </section>
      </main>

      <footer className="sl-footer">
        <div className="sl-wrap sl-footer-grid">
          <div>
            <p className="sl-brand"><span className="sl-logo" aria-hidden="true">✓</span>{sl.name}</p>
            <p className="sl-muted">Tu página web, agenda y cobro, listos para recibir clientes.</p>
          </div>
          <div>
            <p className="sl-label">Contacto</p>
            <p><a className="sl-muted" href={`mailto:${sl.contactEmail}`}>{sl.contactEmail}</a></p>
            <p><Link className="sl-muted" href="/aviso-de-privacidad/">Aviso de privacidad</Link></p>
          </div>
        </div>
      </footer>
    </div>
  );
}
