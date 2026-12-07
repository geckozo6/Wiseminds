import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import FaqAnswer from "@/components/FaqAnswer";
import { faqGroups, faqs } from "@/lib/faqs";
import { faqSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Preguntas frecuentes",
  description: "Qué incluye la página web para profesionales de la salud de Wiseminds, cuánto cuesta y cómo empezar.",
  alternates: { canonical: "/preguntas-frecuentes/" },
};

export default function PreguntasFrecuentes() {
  return (
    <section className="section page">
      <JsonLd data={faqSchema} />
      <div className="wrap narrow">
        <h1 className="h2">Preguntas frecuentes</h1>
        {faqGroups.map((group, i) => (
          <section key={group} aria-labelledby={`grupo-${i + 1}`}>
            <h2 className="h3" id={`grupo-${i + 1}`}>{group}</h2>
            {faqs.filter((f) => f.group === group).map((f) => (
              <div key={f.id} id={f.id} className="faq-item">
                <h3>{f.q}</h3>
                <FaqAnswer a={f.a} />
              </div>
            ))}
          </section>
        ))}
      </div>
    </section>
  );
}
