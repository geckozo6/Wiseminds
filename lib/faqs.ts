import { servicios, site } from "@/lib/site";

// Preguntas frecuentes de Wiseminds. Mismo texto en /preguntas-frecuentes/ (con FAQPage), portada (las `home`) y llms.txt.
export type Parte = string | { text: string; href: string };
export type Faq = { id: string; group: string; q: string; a: Parte[]; home?: boolean };

export const faqGroups = ["Servicios", "Cómo trabajamos"] as const;

export const faqs: Faq[] = [
  {
    id: "que-servicios-ofrece",
    group: "Servicios",
    home: true,
    q: "¿Qué servicios ofrece Wiseminds?",
    a: [`${servicios.map((s) => s.name).join(", ")}.`],
  },
  {
    id: "puedo-contratar-solo-uno",
    group: "Servicios",
    home: true,
    q: "¿Puedo contratar solo un servicio?",
    a: ["Sí. Cada servicio funciona por separado, y se conectan entre sí cuando los combinas."],
  },
  {
    id: "cuanto-cuesta",
    group: "Cómo trabajamos",
    home: true,
    q: "¿Cuánto cuesta?",
    a: [`Cada proyecto se cotiza según su alcance. Escríbenos a ${site.email} y te respondemos con una propuesta.`],
  },
];

const homeOrder = ["que-servicios-ofrece", "puedo-contratar-solo-uno", "cuanto-cuesta"];
export const homeFaqs = homeOrder.map((id) => faqs.find((f) => f.id === id)!);

const absoluta = (href: string) => (href.startsWith("/") ? `${site.url}${href}` : href);
export const answerText = (a: Parte[]) => a.map((p) => (typeof p === "string" ? p : p.text)).join("");
export const answerHtml = (a: Parte[]) =>
  a.map((p) => (typeof p === "string" ? p : `<a href="${absoluta(p.href)}">${p.text}</a>`)).join("");
export const answerMd = (a: Parte[]) => a.map((p) => (typeof p === "string" ? p : `[${p.text}](${absoluta(p.href)})`)).join("");
