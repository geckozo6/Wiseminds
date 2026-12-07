import { money, planSalud, site } from "@/lib/site";

// Preguntas frecuentes. Mismo texto en /preguntas-frecuentes/ (con FAQPage), portada (las `home`) y llms.txt.
export type Parte = string | { text: string; href: string };
export type Faq = { id: string; group: string; q: string; a: Parte[]; home?: boolean };

export const faqGroups = ["El servicio", "Costos y pagos", "Cómo empezar"] as const;

export const faqs: Faq[] = [
  {
    id: "que-incluye",
    group: "El servicio",
    home: true,
    q: "¿Qué incluye la página web para profesionales de la salud?",
    a: [`${planSalud.includes.join(", ")}.`],
  },
  {
    id: "cuanto-cuesta",
    group: "Costos y pagos",
    home: true,
    q: "¿Cuánto cuesta?",
    a: [`La configuración inicial cuesta ${money(planSalud.setup)} y la suscripción ${money(planSalud.monthly)} al mes.`],
  },
  {
    id: "ejemplo",
    group: "Cómo empezar",
    home: true,
    q: "¿Puedo ver un ejemplo?",
    a: ["Sí. Revisa los sitios del ", { text: "directorio", href: "/directorio/" }, "."],
  },
];

const homeOrder = ["que-incluye", "cuanto-cuesta", "ejemplo"];
export const homeFaqs = homeOrder.map((id) => faqs.find((f) => f.id === id)!);

const absoluta = (href: string) => (href.startsWith("/") ? `${site.url}${href}` : href);
export const answerText = (a: Parte[]) => a.map((p) => (typeof p === "string" ? p : p.text)).join("");
export const answerHtml = (a: Parte[]) =>
  a.map((p) => (typeof p === "string" ? p : `<a href="${absoluta(p.href)}">${p.text}</a>`)).join("");
export const answerMd = (a: Parte[]) => a.map((p) => (typeof p === "string" ? p : `[${p.text}](${absoluta(p.href)})`)).join("");
