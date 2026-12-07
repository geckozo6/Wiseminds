import { servicios, site } from "@/lib/site";
import { answerHtml, faqs } from "@/lib/faqs";

// Datos estructurados (schema.org). Todo sale de lib/site.ts.
const ids = { org: `${site.url}/#organizacion`, sitio: `${site.url}/#sitio` };
const sameAs = site.profiles.map((p) => p.url);

const org = {
  "@type": ["Organization", "ProfessionalService"],
  "@id": ids.org,
  name: site.name,
  ...(site.legalName ? { legalName: site.legalName } : {}),
  url: site.url,
  description: site.description,
  email: site.email,
  ...(site.phone ? { telephone: site.phone } : {}),
  areaServed: { "@type": "Country", name: "México" },
  address: { "@type": "PostalAddress", addressLocality: site.city, addressCountry: site.country },
  makesOffer: servicios.map((s) => ({
    "@type": "Offer",
    itemOffered: { "@type": "Service", name: s.name, description: s.summary, provider: { "@id": ids.org } },
  })),
  ...(sameAs.length ? { sameAs } : {}),
};

const sitio = {
  "@type": "WebSite",
  "@id": ids.sitio,
  url: site.url,
  name: site.name,
  inLanguage: "es-MX",
  publisher: { "@id": ids.org },
};

const graph = (...nodes: object[]) => ({ "@context": "https://schema.org", "@graph": nodes });

export const baseSchema = graph(org, sitio);

export const faqSchema = graph({
  "@type": "FAQPage",
  "@id": `${site.url}/preguntas-frecuentes/#preguntas`,
  url: `${site.url}/preguntas-frecuentes/`,
  inLanguage: "es-MX",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: answerHtml(f.a) },
  })),
});
