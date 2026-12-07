import type { Metadata } from "next";
import Link from "next/link";
import BlackHole from "@/components/BlackHole";
import FaqAnswer from "@/components/FaqAnswer";
import { homeFaqs } from "@/lib/faqs";
import { money, planSalud, servicios } from "@/lib/site";
import { directorio } from "@/lib/directorio";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const publicados = servicios.filter((s) => s.publicar);
  return (
    <>
      <section className="hero">
        <div className="hero-bg" aria-hidden="true" />
        <BlackHole />
        <div className="hero-rail wrap">
          <span className="tag">[ 01 / 04 ]</span>
          <span className="tag">[ WISEMINDS ]</span>
        </div>
        <div className="wrap hero-inner">
          <p className="tag kicker">|| Web, contenido y datos para tu negocio ||</p>
          <h1 className="display">
            Tu consulta, en línea.
            <br />
            Lista para que te encuentren.
          </h1>
          <p className="lead">
            Página web con agenda, cobro en línea y alta en Google Business para profesionales de la salud.
          </p>
          <div className="actions">
            <a href="#salud" className="btn btn-primary">Ver el plan</a>
            <Link href="/directorio/" className="btn btn-ghost">Ver ejemplos</Link>
          </div>
        </div>
      </section>

      <section id="salud" className="section">
        <div className="wrap">
          <div className="section-head">
            <span className="tag">[ 02 / 04 ]</span>
            <span className="tag">[ SALUD ]</span>
          </div>
          <h2 className="h2">{planSalud.name}</h2>
          <div className="plan">
            <ul className="plan-list">
              {planSalud.includes.map((i) => <li key={i}>{i}</li>)}
            </ul>
            <dl className="plan-price">
              <div><dt>{money(planSalud.setup)}</dt><dd>configuración inicial</dd></div>
              <div><dt>{money(planSalud.monthly)}</dt><dd>al mes</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <section id="servicios" className="section">
        <div className="wrap">
          <div className="section-head">
            <span className="tag">[ 03 / 04 ]</span>
            <span className="tag">[ SERVICIOS ]</span>
          </div>
          <h2 className="h2">También para tus campañas</h2>
          <div className="cards">
            {publicados.map((s) => (
              <article key={s.id} className="card">
                <h3>{s.name}</h3>
                <p className="muted">{s.summary}</p>
                <p className="tag">{s.price ? money(s.price) : "Se cotiza"}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="preguntas" className="section">
        <div className="wrap narrow">
          <div className="section-head">
            <span className="tag">[ 04 / 04 ]</span>
            <span className="tag">[ PREGUNTAS ]</span>
          </div>
          <h2 className="h2">Preguntas frecuentes</h2>
          {homeFaqs.map((f) => (
            <details key={f.id} className="faq">
              <summary>{f.q}</summary>
              <FaqAnswer a={f.a} />
            </details>
          ))}
          <p><Link href="/preguntas-frecuentes/">Ver todas las preguntas</Link></p>
          <p className="muted small">{directorio.length} sitio(s) en el directorio.</p>
        </div>
      </section>
    </>
  );
}
