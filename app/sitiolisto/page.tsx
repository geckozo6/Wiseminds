import Link from "next/link";
import { money } from "@/lib/site";
import { incluye, sectores, tsl } from "@/lib/tsl";

const pasos = [
  { n: "1", t: "Llenas un cuestionario", d: "Tu nombre, tus datos de contacto, tus honorarios y cómo trabajas. Unos 10 minutos." },
  { n: "2", t: "Eliges tu plantilla", d: "Ves tu página con tus datos mientras escribes y eliges el estilo que más te guste." },
  { n: "3", t: "La dejamos lista", d: "Configuramos dominio, agenda, cobro y tu ficha de Google. Tú solo confirmas lo que pide tu firma." },
];

export default function SitioListo() {
  const salud = sectores.find((s) => s.id === "salud")!;
  return (
    <>
      <section className="sl-hero">
        <div className="sl-wrap sl-hero-grid">
          <div>
            <p className="sl-kicker">Para profesionales independientes</p>
            <h1 className="sl-display">
              Tu página web, <span className="sl-accent">lista para recibir clientes</span>
            </h1>
            <p className="sl-lead">
              Con agenda en línea, cobro al reservar y tu ficha en Google Business. Llenas un cuestionario y nosotros la configuramos.
            </p>
            <div className="sl-actions">
              <Link href={`${tsl.base}/salud/`} className="sl-btn sl-btn-primary">Empezar mi sitio</Link>
              <a href="#como-funciona" className="sl-btn sl-btn-ghost">Cómo funciona</a>
            </div>
          </div>
          <div className="sl-mock" aria-hidden="true">
            <div className="sl-mock-bar"><span /><span /><span /></div>
            <div className="sl-mock-body">
              <div className="sl-mock-h" />
              <div className="sl-mock-l" />
              <div className="sl-mock-l short" />
              <div className="sl-mock-cta" />
              <div className="sl-mock-cards"><div /><div /><div /></div>
            </div>
            <ul className="sl-mock-checks">
              <li>Dominio</li>
              <li>Agenda</li>
              <li>Cobro</li>
              <li>Google Business</li>
            </ul>
          </div>
        </div>
      </section>

      <section id="como-funciona" className="sl-section">
        <div className="sl-wrap">
          <h2 className="sl-h2">Cómo funciona</h2>
          <ol className="sl-steps">
            {pasos.map((p) => (
              <li key={p.n} className="sl-card">
                <span className="sl-step-n">{p.n}</span>
                <h3>{p.t}</h3>
                <p className="sl-muted">{p.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="sectores" className="sl-section sl-alt">
        <div className="sl-wrap">
          <h2 className="sl-h2">Sectores</h2>
          <div className="sl-grid3">
            {sectores.map((s) => (
              <article key={s.id} className={`sl-card ${s.ready ? "" : "is-soon"}`}>
                <h3>{s.name}</h3>
                <p className="sl-muted">{s.who}</p>
                {s.ready ? (
                  <Link href={`${tsl.base}/${s.id}/`} className="sl-link">Empezar →</Link>
                ) : (
                  <span className="sl-pill">Próximamente</span>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="precio" className="sl-section">
        <div className="sl-wrap sl-price-grid">
          <div>
            <h2 className="sl-h2">Qué incluye</h2>
            <ul className="sl-checks">
              {incluye.map((i) => <li key={i}>{i}</li>)}
            </ul>
          </div>
          <div className="sl-card sl-price">
            <p className="sl-label">Salud</p>
            <p className="sl-price-n">{money(salud.monthly!)}</p>
            <p className="sl-muted">al mes</p>
            <p>Configuración inicial: <strong>{money(salud.setup!)}</strong></p>
            <Link href={`${tsl.base}/salud/`} className="sl-btn sl-btn-primary">Empezar mi sitio</Link>
          </div>
        </div>
      </section>
    </>
  );
}
