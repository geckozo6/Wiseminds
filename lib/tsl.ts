// Sitio Listo: datos del concepto. En validación dentro de wiseminds.mx/sitiolisto/ (sin índice en Google).
import { PENDIENTE } from "@/lib/site";

export const tsl = {
  name: "Sitio Listo",
  domain: "sitiolisto.mx", // Aún no comprado.
  base: "/sitiolisto",
  // Adónde se envían las respuestas del cuestionario (Formspree, Tally, función propia…).
  // Vacío = modo prototipo: se guardan solo en el navegador y se avisa en pantalla.
  formEndpoint: "",
  contactEmail: PENDIENTE("correo de Sitio Listo"),
};

export type Sector = { id: string; name: string; who: string; ready: boolean; setup?: number; monthly?: number };

export const sectores: Sector[] = [
  { id: "salud", name: "Salud", who: "Psicólogos, nutriólogos, fisioterapeutas y dentistas", ready: true, setup: 2500, monthly: 650 },
  { id: "legal", name: "Legal", who: "Abogados, contadores y asesores fiscales", ready: false },
  { id: "fotografos", name: "Fotógrafos", who: "Portafolio, sesiones y locaciones", ready: false },
];

export const incluye = [
  "Tu página web con tu propio dominio",
  "Agenda en línea para que reserven contigo",
  "Cobro de tus sesiones al agendar",
  "Alta y configuración de tu ficha en Google Business",
  "Preguntas frecuentes listas para Google y asistentes de IA",
  "Tu ficha en el directorio de Sitio Listo",
];

// Plantillas de salud: mismo contenido, distinto estilo.
export const plantillas = [
  { id: "sereno", name: "Sereno", note: "Blanco y verde agua", bg: "#f3fbf9", surface: "#ffffff", ink: "#11212a", accent: "#0f9488", font: "var(--font-sans), system-ui, sans-serif" },
  { id: "calido", name: "Cálido", note: "Crema y terracota", bg: "#faf5ee", surface: "#fffdf9", ink: "#2b211b", accent: "#b65c3a", font: "Georgia, 'Times New Roman', serif" },
  { id: "clinico", name: "Clínico", note: "Blanco y azul", bg: "#f5f8fc", surface: "#ffffff", ink: "#0f1b2d", accent: "#2457c5", font: "var(--font-sans), system-ui, sans-serif" },
] as const;

// Publicidad de servicios de salud (Ley General de Salud y su reglamento de publicidad): no prometer
// curación ni resultados, no decir que es el mejor o el único, no usar "milagroso" ni "100 %".
// Se revisa mientras escriben; las negaciones ("no prometo resultados") se permiten.
export const frasesProhibidas: { re: RegExp; why: string }[] = [
  { re: /\bcur(a|ar|o|amos|aci[oó]n)\b/i, why: "No se puede prometer curación." },
  { re: /garantiz/i, why: "No se pueden garantizar resultados." },
  { re: /100\s?%/, why: "Evita porcentajes de éxito." },
  { re: /\bmilagr/i, why: "\"Milagroso\" no está permitido." },
  { re: /\b(el|la) mejor\b|\bn[uú]mero uno\b|\bel [uú]nico\b|\bla [uú]nica\b/i, why: "No se puede decir que eres el mejor o el único." },
  { re: /\ben \d+ (sesiones|d[ií]as|semanas)\b/i, why: "No prometas resultados en un plazo." },
  { re: /resultados? (inmediatos?|asegurados?|definitivos?)/i, why: "No prometas resultados." },
  { re: /sin (efectos secundarios|riesgos?|dolor)\b/i, why: "No afirmes que no hay riesgos." },
];

export const revisarTexto = (t: string) =>
  frasesProhibidas.filter(({ re }) => {
    const m = t.match(re);
    if (!m || m.index === undefined) return false;
    const antes = t.slice(Math.max(0, m.index - 25), m.index);
    return !/\b(no|ni|nadie|sin)\b[^.]*$/i.test(antes);
  });
