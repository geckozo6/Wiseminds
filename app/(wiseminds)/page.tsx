import type { Metadata } from "next";
import Link from "next/link";
import BlackHole from "@/components/BlackHole";
import FaqAnswer from "@/components/FaqAnswer";
import { homeFaqs } from "@/lib/faqs";
import { servicios } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const ciclo = ["Atraer", "Medir", "Atender", "Automatizar", "Vigilar"];

export default function Home() {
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
          <p className="tag kicker">|| Monitoreo · Automatización · Agentes de IA ||</p>
          <h1 className="wordmark">Wiseminds</h1>
          <p className="lead">Monitoreo de plataformas, automatización y agentes de IA para tu negocio.</p>
          <div className="actions">
            <a href="#servicios" className="btn btn-primary">Ver servicios</a>
            <a href="#contacto" className="btn btn-ghost">Contacto</a>
          </div>
        </div>
      </section>

      <section id="servicios" className="section">
        <div className="wrap">
          <div className="section-head"><span className="tag">[ 02 / 04 ]</span><span className="tag">[ SERVICIOS ]</span></div>
          <h2 className="h2">Cinco servicios, un mismo sistema</h2>
          <div className="svc">
            {servicios.map((s, i) => (
              <article key={s.id} className="svc-item">
                <span className="tag svc-n">{String(i + 1).padStart(2, "0")} · {s.etapa}</span>
                <h3>{s.name}</h3>
                <p className="muted">{s.summary}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="como-trabajamos" className="section">
        <div className="wrap">
          <div className="section-head"><span className="tag">[ 03 / 04 ]</span><span className="tag">[ CÓMO CONVIVEN ]</span></div>
          <h2 className="h2">Cada servicio alimenta al siguiente</h2>
          <ol className="cycle">
            {ciclo.map((c) => <li key={c}><span className="tag">{c}</span></li>)}
          </ol>
          <p className="lead left">
            El contenido atrae visitas; la medición te dice qué funciona; los agentes atienden a quien llega; la automatización da el seguimiento; el monitoreo cuida que todo siga arriba.
          </p>
        </div>
      </section>

      <section id="preguntas" className="section">
        <div className="wrap narrow">
          <div className="section-head"><span className="tag">[ 04 / 04 ]</span><span className="tag">[ PREGUNTAS ]</span></div>
          <h2 className="h2">Preguntas frecuentes</h2>
          {homeFaqs.map((f) => (
            <details key={f.id} className="faq">
              <summary>{f.q}</summary>
              <FaqAnswer a={f.a} />
            </details>
          ))}
          <p><Link href="/preguntas-frecuentes/">Ver todas las preguntas</Link></p>
        </div>
      </section>
    </>
  );
}
