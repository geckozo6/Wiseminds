// Sitio Listo: páginas web por suscripción para profesionales. En validación dentro de wiseminds.mx
// (/consultorio/, /legal/, /fotografos/), sin índice en Google. Cada sector es solo configuración:
// textos, preguntas del cuestionario, plantillas y reglas de publicidad.

export const sl = {
  name: "Sitio Listo",
  domain: "sitiolisto.mx", // Aún no comprado.
  // Adónde se envían las respuestas: script PHP en el mismo hosting (public/api/solicitud.php).
  // Vacío = prototipo: solo se guardan en el navegador.
  formEndpoint: "/api/solicitud.php",
  contactEmail: "contacto@wiseminds.mx",
};

export type Datos = Record<string, string>;
export type Campo = {
  k: string;
  label: string;
  type?: "text" | "email" | "tel" | "number" | "select" | "textarea";
  options?: string[];
  placeholder?: string;
  help?: string;
  optional?: boolean;
  check?: (v: string) => boolean;
  checkMsg?: string;
  showIf?: (d: Datos) => boolean;
  revisar?: boolean; // Se revisa contra las frases no permitidas del sector.
};
export type Plantilla = { id: string; name: string; note: string; bg: string; surface: string; ink: string; accent: string; font: string };
export type Regla = { re: RegExp; why: string };

export type Sector = {
  id: "consultorio" | "legal" | "fotografos" | "locaciones";
  label: string; // Nombre corto del sector
  kicker: string;
  title: string; // H1 (lo que busca la gente)
  lead: string;
  who: string;
  incluye: string[];
  setup: number | null;
  monthly: number | null;
  pasos: { title: string; campos: Campo[] }[];
  plantillas: Plantilla[];
  reglas: Regla[];
  aviso?: string; // Nota legal visible en el cuestionario
  siguiente?: { quien: string; que: string }[]; // "Lo que sigue" al final del cuestionario
};

const sans = "var(--font-sans), system-ui, sans-serif";
const serif = "Georgia, 'Times New Roman', serif";

const correo: Campo = { k: "correo", label: "Correo", type: "email", check: (v) => /^\S+@\S+\.\S+$/.test(v), checkMsg: "correo válido" };
const whatsapp: Campo = { k: "whatsapp", label: "WhatsApp", type: "tel", placeholder: "10 dígitos", check: (v) => v.replace(/\D/g, "").length >= 10, checkMsg: "WhatsApp a 10 dígitos" };
const ciudad: Campo = { k: "ciudad", label: "Ciudad" };
const modalidad: Campo = { k: "modalidad", label: "¿Cómo atiendes?", type: "select", options: ["En línea", "Presencial", "En línea y presencial"] };
const direccion: Campo = { k: "direccion", label: "Dirección", showIf: (d) => !!d.modalidad && d.modalidad !== "En línea" };
const cobro: Campo = { k: "cobro", label: "¿Cómo quieres cobrar?", type: "select", options: ["PayPal", "Stripe", "Mercado Pago", "Aún no sé"], help: "La cuenta de cobro va a tu nombre; cada plataforma cobra su comisión." };
const cedula: Campo = { k: "cedula", label: "Cédula profesional", type: "text", placeholder: "7 u 8 dígitos", check: (v) => /^\d{7,8}$/.test(v), checkMsg: "cédula de 7 u 8 dígitos" };
export const dominioCampo: Campo = { k: "dominio", label: "¿Ya tienes dominio?", optional: true, placeholder: "Ej. tunombre.com", help: "Si no tienes, te proponemos opciones." };

// Promesas que no se publican en ningún sector (las negaciones, como "no prometo resultados", sí se permiten).
const promesas: Regla[] = [
  { re: /garantiz/i, why: "No se pueden garantizar resultados." },
  { re: /100\s?%/, why: "Evita porcentajes de éxito." },
  { re: /\b(el|la) mejor\b|\bn[uú]mero uno\b|\bel [uú]nico\b|\bla [uú]nica\b/i, why: "No digas que eres el mejor o el único." },
];

export const sectores: Sector[] = [
  {
    id: "consultorio",
    label: "Salud",
    kicker: "Para profesionales de la salud",
    title: "Tu consultorio en línea, listo para recibir pacientes",
    lead: "Página web con agenda, cobro al reservar y tu ficha en Google Business. Llenas un cuestionario y nosotros la configuramos.",
    who: "Psicólogos, nutriólogos, fisioterapeutas y dentistas",
    incluye: [
      "Tu página web con tu propio dominio",
      "Agenda en línea para que tus pacientes reserven",
      "Cobro de tus sesiones al agendar",
      "Alta y configuración de tu ficha en Google Business",
      "Preguntas frecuentes listas para Google y asistentes de IA",
      "Tu ficha en el directorio de Sitio Listo",
    ],
    setup: 2500,
    monthly: 650,
    aviso: "La ley pide que la publicidad de servicios de salud muestre tu cédula profesional y no prometa curación ni resultados.",
    pasos: [
      {
        title: "Tu práctica",
        campos: [
          { k: "especialidad", label: "Especialidad", type: "select", options: ["Psicología", "Nutrición", "Fisioterapia", "Odontología", "Otra"] },
          { k: "otra", label: "¿Cuál?", showIf: (d) => d.especialidad === "Otra" },
          { k: "nombre", label: "Nombre como quieres aparecer", placeholder: "Ej. Psic. Ana López" },
          { ...cedula, help: "Aparecerá en tu página, como lo pide la ley." },
          { k: "formacion", label: "Formación", optional: true, placeholder: "Ej. Lic. en Psicología, UNAM" },
        ],
      },
      { title: "Contacto", campos: [correo, whatsapp, ciudad, modalidad, { ...direccion, label: "Dirección del consultorio" }] },
      {
        title: "Honorarios",
        campos: [
          { k: "precio", label: "Precio por sesión (MXN)", type: "number" },
          { k: "duracion", label: "Duración de la sesión", type: "select", options: ["30 minutos", "45 minutos", "50 minutos", "60 minutos", "90 minutos"] },
          cobro,
        ],
      },
      {
        title: "Tu descripción",
        campos: [
          { k: "frase", label: "Frase principal", placeholder: "Ej. Un espacio para hablar de lo que te preocupa", revisar: true },
          { k: "descripcion", label: "A quién atiendes y cómo trabajas", type: "textarea", check: (v) => v.length >= 80, checkMsg: "descripción de al menos 80 caracteres", revisar: true, help: "Describe tu forma de trabajar; no prometas resultados." },
        ],
      },
    ],
    plantillas: [
      { id: "sereno", name: "Sereno", note: "Blanco y verde agua", bg: "#f3fbf9", surface: "#ffffff", ink: "#11212a", accent: "#0f9488", font: sans },
      { id: "calido", name: "Cálido", note: "Crema y terracota", bg: "#faf5ee", surface: "#fffdf9", ink: "#2b211b", accent: "#b65c3a", font: serif },
      { id: "clinico", name: "Clínico", note: "Blanco y azul", bg: "#f5f8fc", surface: "#ffffff", ink: "#0f1b2d", accent: "#2457c5", font: sans },
    ],
    reglas: [
      { re: /\bcur(a|ar|o|amos|aci[oó]n)\b/i, why: "No se puede prometer curación." },
      { re: /\bmilagr/i, why: "\"Milagroso\" no está permitido." },
      { re: /\ben \d+ (sesiones|d[ií]as|semanas)\b/i, why: "No prometas resultados en un plazo." },
      { re: /resultados? (inmediatos?|asegurados?|definitivos?)/i, why: "No prometas resultados." },
      { re: /sin (efectos secundarios|riesgos?|dolor)\b/i, why: "No afirmes que no hay riesgos." },
      ...promesas,
    ],
  },
  {
    id: "legal",
    label: "Legal y contable",
    kicker: "Para abogados, contadores y asesores fiscales",
    title: "Tu despacho en línea, con consultas agendadas y pagadas",
    lead: "Página web profesional con tus áreas de práctica, agenda de consultas con pago anticipado y tu ficha en Google Business.",
    who: "Abogados, contadores y asesores fiscales",
    incluye: [
      "Página web de tu despacho con tu propio dominio",
      "Tus áreas de práctica explicadas en lenguaje claro",
      "Agenda de consultas iniciales con pago anticipado",
      "Alta y configuración de tu ficha en Google Business",
      "Preguntas frecuentes listas para Google y asistentes de IA",
    ],
    // Propuesta inicial (por ajustar): ticket más alto que salud por más contenido (áreas de práctica).
    setup: 3500,
    monthly: 850,
    aviso: "Tu página mostrará tu cédula profesional. No se publica ninguna promesa sobre el resultado de un asunto.",
    pasos: [
      {
        title: "Tu despacho",
        campos: [
          { k: "profesion", label: "Profesión", type: "select", options: ["Abogado", "Contador", "Asesor fiscal", "Otra"] },
          { k: "nombre", label: "Nombre o despacho", placeholder: "Ej. López & Asociados" },
          { ...cedula, help: "Da confianza y permite verificarte en el Registro Nacional de Profesionistas." },
          { k: "areas", label: "Áreas de práctica", type: "textarea", placeholder: "Ej. Familiar, laboral, sucesiones", help: "Separadas por coma." },
        ],
      },
      { title: "Contacto", campos: [correo, whatsapp, ciudad, modalidad, { ...direccion, label: "Dirección del despacho" }] },
      {
        title: "Consulta inicial",
        campos: [
          { k: "precio", label: "Precio de la consulta inicial (MXN)", type: "number" },
          { k: "duracion", label: "Duración", type: "select", options: ["30 minutos", "45 minutos", "60 minutos"] },
          cobro,
        ],
      },
      {
        title: "Tu descripción",
        campos: [
          { k: "frase", label: "Frase principal", placeholder: "Ej. Asesoría clara para decisiones importantes", revisar: true },
          { k: "descripcion", label: "A quién atiendes y cómo trabajas", type: "textarea", check: (v) => v.length >= 80, checkMsg: "descripción de al menos 80 caracteres", revisar: true },
        ],
      },
    ],
    plantillas: [
      { id: "sobrio", name: "Sobrio", note: "Azul marino y dorado", bg: "#f6f5f1", surface: "#ffffff", ink: "#152033", accent: "#1f3358", font: serif },
      { id: "clasico", name: "Clásico", note: "Marfil y vino", bg: "#f8f4ec", surface: "#fffdf8", ink: "#2a1a1d", accent: "#7a1f2b", font: serif },
      { id: "moderno", name: "Moderno", note: "Blanco y gris pizarra", bg: "#f4f6f8", surface: "#ffffff", ink: "#16202b", accent: "#3b4f66", font: sans },
    ],
    reglas: [
      { re: /\bgan(amos|ar[aá]s|o) (tu|su|el) (caso|juicio|asunto)/i, why: "No prometas ganar un asunto." },
      { re: /\b(sin falta|seguro que ganas|caso ganado)\b/i, why: "No prometas el resultado." },
      ...promesas,
    ],
  },
  {
    id: "fotografos",
    label: "Fotógrafos",
    kicker: "Para fotógrafos y estudios",
    title: "Tu portafolio en línea, con solicitudes de sesión que confirmas tú",
    lead: "Portafolio que luce tu trabajo, paquetes claros, reservas con anticipo y, si tienes estudio o locación, también su renta.",
    who: "Bodas, retrato, producto, eventos y estudios",
    incluye: [
      "Portafolio web con tu propio dominio",
      "Tus paquetes y precios desde, claros",
      "Solicitudes de sesión: confirmas y apartas con anticipo",
      "Tu perfil en la comunidad, donde te encuentran clientes",
      "Mapa de spots de la comunidad y espacios en renta para tus sesiones",
      "Alta y configuración de tu ficha en Google Business",
    ],
    // Propuesta inicial (por ajustar): portafolio con más imágenes y módulo opcional de renta de locación.
    // Alta con dominio: primer año del dominio, SSL y publicación.
    setup: 1500,
    monthly: 750,
    pasos: [
      {
        title: "Tu trabajo",
        campos: [
          { k: "especialidad", label: "Especialidad", type: "select", options: ["Paisaje y viaje", "Retrato", "Bodas", "Calle", "Dron", "Producto", "Moda", "Otra"] },
          { k: "nombre", label: "Nombre o estudio", placeholder: "Ej. Luz Norte Estudio" },
          { k: "instagram", label: "Instagram", optional: true, placeholder: "@tuestudio" },
        ],
      },
      { title: "Contacto", campos: [correo, whatsapp, ciudad] },
      {
        title: "Paquetes",
        campos: [
          { k: "precio", label: "Precio desde (MXN)", type: "number" },
          { k: "anticipo", label: "Anticipo para apartar", type: "select", options: ["30 %", "50 %", "100 %"] },
          cobro,
        ],
      },
      {
        title: "Tu descripción",
        campos: [
          { k: "frase", label: "Frase principal", placeholder: "Ej. Fotografía que cuenta tu historia", revisar: true },
          { k: "descripcion", label: "Tu estilo y cómo trabajas", type: "textarea", check: (v) => v.length >= 80, checkMsg: "descripción de al menos 80 caracteres", revisar: true },
        ],
      },
    ],
    plantillas: [
      // Mismos 5 diseños que el fotógrafo puede cambiar después en su panel (lib/fotografos.ts → plantillas).
      { id: "noche", name: "Noche", note: "Oscuro, portada a sangre", bg: "#0c0a09", surface: "#16130f", ink: "#f4ede3", accent: "#e9a35a", font: serif },
      { id: "galeria", name: "Galería", note: "Blanco, cuadrícula pareja", bg: "#ffffff", surface: "#f4f4f4", ink: "#111111", accent: "#111111", font: sans },
      { id: "editorial", name: "Editorial", note: "Crema y serifa", bg: "#f3eee5", surface: "#fbf8f2", ink: "#2a2420", accent: "#9a5b34", font: serif },
      { id: "mosaico", name: "Mosaico", note: "Negro, sin espacios", bg: "#000000", surface: "#111111", ink: "#ffffff", accent: "#ff5a36", font: sans },
      { id: "pelicula", name: "Película", note: "Tira de 35 mm", bg: "#16140f", surface: "#211e17", ink: "#e8e2d0", accent: "#d4b25c", font: sans },
    ],
    reglas: promesas,
    siguiente: [
      { quien: "Nosotros", que: "te escribimos para confirmar el plan y el pago." },
      { quien: "Tú", que: "entras a tu panel en wiseminds.mx/panel con este mismo correo: subes fotos, armas álbumes y eliges diseño." },
      { quien: "Juntos", que: "cuando le des «Mi página está lista», la revisamos y la publicamos." },
    ],
  },
  {
    id: "locaciones",
    label: "Locaciones",
    kicker: "Renta tu espacio",
    title: "Renta tu espacio a fotógrafos, por hora",
    lead: "Publicas tu espacio con tus reglas, horarios y precio. Los fotógrafos te mandan su solicitud; tú confirmas y se aparta con anticipo.",
    who: "Quien tiene un depa, casa, estudio, azotea, jardín o local fotogénico",
    incluye: [],
    setup: null,
    monthly: null,
    pasos: [
      {
        title: "Tu espacio",
        campos: [
          { k: "nombre", label: "Nombre del espacio", placeholder: "Ej. Terraza con vista a la Peña" },
          { k: "tipo", label: "Tipo", type: "select", options: ["Azotea o terraza", "Casa", "Estudio", "Patio o jardín", "Otro"] },
          { k: "zona", label: "Zona", placeholder: "Ej. Bernal, Querétaro", help: "La dirección exacta solo se comparte al confirmar la reserva." },
          { k: "foto", label: "Foto de portada", type: "select", options: ["Terraza", "Concreto", "Azotea", "Murales"], help: "En el prototipo eliges una de muestra; después subes tus fotos." },
        ],
      },
      {
        title: "Horarios y precio",
        campos: [
          { k: "dias", label: "Días disponibles", placeholder: "Ej. Lunes a viernes" },
          { k: "horas", label: "Horario", placeholder: "Ej. 7:00 a 10:00 y 17:00 a 20:00" },
          { k: "precioHora", label: "Precio por hora (MXN)", type: "number" },
          { k: "minHoras", label: "Mínimo de horas por reserva", type: "select", options: ["1", "2", "3", "4"] },
          { k: "capacidad", label: "Máximo de personas", type: "number" },
        ],
      },
      {
        title: "Reglas",
        campos: [
          { k: "reglas", label: "Reglas de tu espacio", type: "textarea", placeholder: "Una por línea. Ej. Sin confeti ni humo", check: (v) => v.trim().length >= 10, checkMsg: "al menos una regla" },
          { k: "descripcion", label: "Describe tu espacio y su luz", type: "textarea", check: (v) => v.length >= 60, checkMsg: "descripción de al menos 60 caracteres", revisar: true },
        ],
      },
      { title: "Contacto", campos: [{ k: "contacto", label: "Tu nombre" }, correo, whatsapp] },
    ],
    plantillas: [],
    reglas: promesas,
    siguiente: [
      { quien: "Nosotros", que: "revisamos tu espacio y te llamamos para validarlo." },
      { quien: "Tú", que: "nos mandas tus fotos y abres tu cuenta de cobro." },
      { quien: "Juntos", que: "publicamos tu espacio y lo abrimos a reservas." },
    ],
  },
];

export const sector = (id: Sector["id"]) => sectores.find((s) => s.id === id)!;

// Campos visibles y lo que falta por paso.
export const camposVisibles = (campos: Campo[], d: Datos) => campos.filter((c) => !c.showIf || c.showIf(d));
export const faltantes = (campos: Campo[], d: Datos) =>
  camposVisibles(campos, d)
    .filter((c) => !c.optional)
    .filter((c) => !(d[c.k] ?? "").trim() || (c.check && !c.check(d[c.k] ?? "")))
    .map((c) => (d[c.k] && c.checkMsg ? c.checkMsg : c.label.toLowerCase()));

export const revisarTexto = (reglas: Regla[], t: string) =>
  reglas.filter(({ re }) => {
    const m = t.match(re);
    if (!m || m.index === undefined) return false;
    const antes = t.slice(Math.max(0, m.index - 25), m.index);
    return !/\b(no|ni|nadie|sin)\b[^.]*$/i.test(antes);
  });

// Sitios hechos (solo clientes que aceptaron aparecer). Se muestran en el sector correspondiente.
export const directorio: { sector: Sector["id"]; name: string; specialty: string; city: string; url: string; maps?: string }[] = [
  {
    sector: "consultorio",
    name: "Valeria Campos",
    specialty: "Psicoterapia psicoanalítica para adultos",
    city: "Ciudad de México y en línea",
    url: "https://enterapiaconval.com",
    maps: "https://maps.app.goo.gl/gAJDKzDcn6e2vUmU7",
  },
];
