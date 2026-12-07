// Datos oficiales del sitio. Todo el sitio (páginas, esquema, llms.txt) los toma de aquí.
// "[PENDIENTE…]" = dato que falta confirmar. scripts/verificar-datos.mjs bloquea la publicación
// mientras quede alguno visible.

export const PENDIENTE = (dato: string) => `[PENDIENTE: ${dato}]`;

export const site = {
  name: "Wiseminds",
  legalName: "", // Razón social. Vacío = no se muestra.
  domain: "wiseminds.mx",
  url: "https://wiseminds.mx",
  // Título de la portada en Google (máx. ~60 caracteres).
  title: "Monitoreo, automatización y agentes de IA | Wiseminds",
  // Descripción en Google (máx. ~155 caracteres).
  description:
    "Monitoreo de plataformas, automatización de procesos, agentes de IA, contenido con IA y medición de prospectos para empresas en México.",
  email: "contacto@wiseminds.mx",
  phone: "", // Con lada: "+52 55 …". Vacío = no se muestra (no usar números de prueba).
  whatsappNumber: "", // Solo dígitos con lada, p. ej. 5255… Vacío = no se muestra WhatsApp.
  whatsappMessage: "Hola, vengo de wiseminds.mx y me interesa una página web.",
  city: "Ciudad de México", // [CONFIRMAR] ciudad base / área de servicio
  country: "MX",
  // Perfiles externos (Google Business, Instagram, LinkedIn…). Van en el pie, en sameAs y en llms.txt.
  profiles: [] as { name: string; url: string }[],
  // Google Tag Manager. Vacío = sin medición. Clarity (mapas de calor) se configura dentro de GTM.
  gtmId: "",
};

// Servicios de Wiseminds. Conviven en un ciclo: medir → automatizar → atender → vigilar.
// Precio null = se cotiza según el alcance.
export const servicios = [
  {
    id: "monitoreo",
    name: "Monitoreo de plataformas",
    summary: "Vigilamos que tus sistemas y plataformas estén arriba y respondan bien, con alertas antes de que tus clientes lo noten.",
    etapa: "Vigilar",
  },
  {
    id: "automatizacion",
    name: "Automatización de procesos",
    summary: "Conectamos tus herramientas para que las tareas repetitivas (reportes, altas, seguimientos) pasen solas.",
    etapa: "Automatizar",
  },
  {
    id: "agentes",
    name: "Agentes de IA",
    summary: "Asistentes que responden, agendan y dan seguimiento por WhatsApp o en tu web, con tus reglas y tu información.",
    etapa: "Atender",
  },
  {
    id: "contenido-ia",
    name: "Contenido con IA para campañas",
    summary: "Imágenes, video y textos para tus campañas, producidos con IA y revisados por personas.",
    etapa: "Atraer",
  },
  {
    id: "medicion",
    name: "Medición y seguimiento de prospectos",
    summary: "Qué hacen las visitas en tu sitio (clics, mapas de calor, grabaciones) y de dónde viene cada prospecto.",
    etapa: "Medir",
  },
];

export const whatsappUrl = site.whatsappNumber
  ? `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(site.whatsappMessage)}`
  : "";

// Siempre con "MXN".
export const money = (n: number) =>
  `${new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n)} MXN`;
