// Datos oficiales del sitio. Todo el sitio (páginas, esquema, llms.txt) los toma de aquí.
// "[PENDIENTE…]" = dato que falta confirmar. scripts/verificar-datos.mjs bloquea la publicación
// mientras quede alguno visible.

export const PENDIENTE = (dato: string) => `[PENDIENTE: ${dato}]`;

export const site = {
  name: "Wiseminds",
  legalName: PENDIENTE("razón social"),
  domain: "wiseminds.mx",
  url: "https://wiseminds.mx",
  // Título de la portada en Google (máx. ~60 caracteres).
  title: "Páginas web para profesionales de la salud | Wiseminds",
  // Descripción en Google (máx. ~155 caracteres).
  description:
    "Página web con agenda, cobro en línea y alta en Google Business para profesionales de la salud en México. Configuración inicial y suscripción mensual.",
  email: PENDIENTE("correo"),
  phone: PENDIENTE("teléfono"),
  whatsappNumber: "", // Solo dígitos con lada, p. ej. 5255… Vacío = no se muestra WhatsApp.
  whatsappMessage: "Hola, vengo de wiseminds.mx y me interesa una página web.",
  city: "Ciudad de México", // [CONFIRMAR] ciudad base / área de servicio
  country: "MX",
  // Perfiles externos (Google Business, Instagram, LinkedIn…). Van en el pie, en sameAs y en llms.txt.
  profiles: [] as { name: string; url: string }[],
  // Google Tag Manager. Vacío = sin medición. Clarity (mapas de calor) se configura dentro de GTM.
  gtmId: "",
};

// Plan para profesionales de la salud (precios dados por el negocio).
export const planSalud = {
  name: "Página web para profesionales de la salud",
  setup: 2500,
  monthly: 650,
  currency: "MXN",
  includes: [
    "Página web propia con tu dominio",
    "Agenda en línea para que tus pacientes reserven",
    "Cobro de sesiones en línea al agendar",
    "Alta y configuración de tu ficha en Google Business",
    "Preguntas frecuentes y datos listos para Google y asistentes de IA",
    "Ficha en el directorio de Wiseminds",
  ],
};

// Otras líneas de servicio. Precio null = se cotiza. Se publican solo las que tengan `publicar: true`.
export const servicios = [
  {
    id: "contenido-ia",
    name: "Contenido con IA para campañas",
    summary: "Imágenes, video y textos para tus campañas, producidos con IA y revisados por personas.",
    price: null as number | null,
    publicar: true,
  },
  {
    id: "tracking-leads",
    name: "Medición y seguimiento de prospectos",
    summary: "Qué hacen las visitas en tu sitio (clics, mapas de calor, grabaciones) y de dónde viene cada prospecto.",
    price: null as number | null,
    publicar: true,
  },
  {
    id: "monitoreo",
    name: "Monitoreo de plataformas",
    summary: PENDIENTE("definir con el partner qué se monitorea"),
    price: null as number | null,
    publicar: false,
  },
];

export const whatsappUrl = site.whatsappNumber
  ? `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(site.whatsappMessage)}`
  : "";

// Siempre con "MXN".
export const money = (n: number) =>
  `${new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n)} MXN`;
