import type { Metadata } from "next";
import { directorio } from "@/lib/directorio";

export const metadata: Metadata = {
  title: "Directorio de profesionales de la salud",
  description: "Profesionales de la salud con página web, agenda en línea y ficha en Google Business hecha por Wiseminds.",
  alternates: { canonical: "/directorio/" },
};

export default function Directorio() {
  return (
    <section className="section page">
      <div className="wrap">
        <h1 className="h2">Directorio</h1>
        <div className="cards">
          {directorio.map((f) => (
            <article key={f.slug} className="card">
              <h2 className="h3">{f.name}</h2>
              <p>{f.specialty}</p>
              <p className="muted small">{f.city} · {f.modality}</p>
              <p><a href={f.url} target="_blank" rel="noopener">{f.url.replace("https://", "")}</a></p>
              {f.googleBusiness && <p><a href={f.googleBusiness} target="_blank" rel="noopener" className="small">Ver en Google Maps</a></p>}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
