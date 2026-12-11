// Hora Dorada (horadorada.mx): comunidad de fotógrafos y renta de locaciones por hora.
// Nombre provisional del proyecto (se cambia aquí). Todo lo que está abajo es contenido de EJEMPLO:
// en la página se marca con data-ejemplo para que la verificación no lo tome como precio oficial.

export const fx = {
  name: "Hora Dorada",
  domain: "horadorada.mx",
  url: "https://horadorada.mx",
  correo: "hola@horadorada.mx", // Buzón público de Hora Dorada (se crea en cPanel).
  anticipo: 50, // % que se paga al reservar una locación (propuesta).
  // Interruptor único de Google y agentes de IA para todo Hora Dorada. Con false todo está hecho pero apagado:
  // noindex en cada página (las fichas PHP de spots, miembros y estados lo heredan de su plantilla), fuera del
  // sitemap, sin sitemap-spots en robots.txt y fuera de /llms.txt. Con true se enciende todo junto.
  indexar: false,
  descripcion: "Comunidad de fotógrafos en México: mapa de spots para fotografiar, páginas con reservas y espacios en renta por hora.",
};

export type Perfil = { slug: string; name: string; specialty: string; city: string; img: string; alt: string; desde: number };
export type Locacion = {
  slug: string;
  name: string;
  zona: string;
  lat: number; // Aproximada (zona), para el mapa de spots.
  lng: number;
  img: string;
  alt: string;
  precioHora: number;
  minHoras: number;
  maxHoras: number;
  capacidad: number;
  horarios: { dias: string; horas: string }[];
  inicio: string[]; // Horas de inicio disponibles para reservar
  etiquetas: string[];
  reglas: string[];
  incluye: string[];
  descripcion: string;
};

const img = (f: string) => `/img/fotografos/${f}.webp`;

export const perfiles: Perfil[] = [
  { slug: "mariana-soto", name: "Mariana Soto", specialty: "Paisaje y viaje", city: "Querétaro", img: img("iglesia"), alt: "Iglesia negra en un campo nevado", desde: 2800 },
  { slug: "diego-arce", name: "Diego Arce", specialty: "Calle y murales", city: "Ciudad de México", img: img("mural-2"), alt: "Mural de colores con un rostro y un sol", desde: 1900 },
  { slug: "lucia-ibarra", name: "Lucía Ibarra", specialty: "Dron y arquitectura", city: "Ciudad de México", img: img("cdmx-noche"), alt: "Vista aérea nocturna de un parque iluminado", desde: 3500 },
  { slug: "tomas-rivera", name: "Tomás Rivera", specialty: "Naturaleza", city: "Guadalajara", img: img("playa"), alt: "Acantilado y mar en una playa de arena negra", desde: 2400 },
];

export const locaciones: Locacion[] = [
  {
    slug: "terraza-pena-de-bernal",
    name: "Terraza con vista a la Peña",
    zona: "Bernal, Querétaro",
    lat: 20.7403, lng: -99.9416,
    img: img("loc-terraza"),
    alt: "Terraza con mesas y sombrillas sobre los techos de un pueblo",
    precioHora: 900,
    minHoras: 2,
    maxHoras: 4,
    capacidad: 8,
    horarios: [
      { dias: "Lunes a viernes", horas: "7:00 a 10:00 y 17:00 a 20:00" },
      { dias: "Sábado y domingo", horas: "7:00 a 9:00" },
    ],
    inicio: ["7:00", "8:00", "17:00", "18:00"],
    etiquetas: ["Hora dorada", "Vista panorámica", "Exterior"],
    reglas: [
      "Máximo 8 personas, contando al equipo",
      "Sin confeti, humo ni pirotecnia",
      "Dron solo con aviso al reservar",
      "Se deja el mobiliario como se encontró",
    ],
    incluye: ["Acceso por escalera interior", "Baño", "Contacto eléctrico", "Mesas y sombrillas"],
    descripcion: "Azotea frente a la parroquia, con la Peña de Bernal al fondo. La mejor luz es al amanecer y en la última hora de la tarde.",
  },
  {
    slug: "escalera-de-concreto",
    name: "Escalera de concreto y ladrillo",
    zona: "Coyoacán, Ciudad de México",
    lat: 19.3500, lng: -99.1620,
    img: img("loc-loft"),
    alt: "Escalera de concreto aparente junto a un muro de ladrillo",
    precioHora: 600,
    minHoras: 1,
    maxHoras: 6,
    capacidad: 6,
    horarios: [{ dias: "Martes a domingo", horas: "9:00 a 18:00" }],
    inicio: ["9:00", "11:00", "13:00", "15:00"],
    etiquetas: ["Arquitectura", "Luz suave", "Interior"],
    reglas: ["Máximo 6 personas", "Sin tripié sobre el ladrillo antiguo", "Música a volumen bajo"],
    incluye: ["Acceso con estacionamiento", "Baño", "Contacto eléctrico"],
    descripcion: "Patio de concreto aparente con escalera escultórica y muro de ladrillo. Luz cenital pareja casi todo el día.",
  },
  {
    slug: "azotea-chapultepec",
    name: "Azotea con vista a Chapultepec",
    zona: "Polanco, Ciudad de México",
    lat: 19.4330, lng: -99.1960,
    img: img("loc-skyline"),
    alt: "Vista al atardecer del bosque, la rueda de la fortuna y los edificios de la ciudad",
    precioHora: 1200,
    minHoras: 2,
    maxHoras: 3,
    capacidad: 10,
    horarios: [{ dias: "Todos los días", horas: "17:00 a 21:00" }],
    inicio: ["17:00", "18:00"],
    etiquetas: ["Skyline", "Atardecer", "Exterior"],
    reglas: ["Máximo 10 personas", "Reserva con al menos 48 horas", "Sin dron (zona restringida)"],
    incluye: ["Elevador", "Baño", "Área para cambio de ropa"],
    descripcion: "Azotea de edificio con vista al bosque y al skyline. Ideal para retrato al atardecer y tomas nocturnas.",
  },
  {
    slug: "patio-de-murales",
    name: "Patio de murales",
    zona: "Centro, Ciudad de México",
    lat: 19.4326, lng: -99.1332,
    img: img("mural-1"),
    alt: "Mural en rojo, amarillo y verde con bocinas pintadas",
    precioHora: 450,
    minHoras: 1,
    maxHoras: 4,
    capacidad: 12,
    horarios: [{ dias: "Lunes a sábado", horas: "10:00 a 19:00" }],
    inicio: ["10:00", "12:00", "14:00", "16:00"],
    etiquetas: ["Color", "Urbano", "Exterior"],
    reglas: ["Máximo 12 personas", "Se da crédito a los muralistas al publicar", "Sin pintar ni pegar sobre los muros"],
    incluye: ["Acceso a nivel de calle", "Baño"],
    descripcion: "Patio interior con murales de gran formato. Colores intensos y sombra natural a mediodía.",
  },
];

export const locacion = (slug: string) => locaciones.find((l) => l.slug === slug);

// ---------- Página del fotógrafo ----------

// Diseños que el fotógrafo elige en su panel. El id se guarda en su perfil (campo "plantilla").
export type PlantillaId = "noche" | "galeria" | "editorial" | "mosaico" | "pelicula";
export const plantillas: { id: PlantillaId; nombre: string; para: string; fondo: string; tinta: string; acento: string }[] = [
  { id: "noche", nombre: "Noche", para: "Portada a sangre y galería en columnas. Para paisaje y viaje.", fondo: "#0c0a09", tinta: "#f4ede3", acento: "#e9a35a" },
  { id: "galeria", nombre: "Galería", para: "Blanco, sobrio y en cuadrícula pareja. Que hablen las fotos.", fondo: "#ffffff", tinta: "#111111", acento: "#111111" },
  { id: "editorial", nombre: "Editorial", para: "Papel crema y serifa, fotos grandes una tras otra. Para bodas y retrato.", fondo: "#f3eee5", tinta: "#2a2420", acento: "#9a5b34" },
  { id: "mosaico", nombre: "Mosaico", para: "Negro de borde a borde, filas sin espacios. Para calle y moda.", fondo: "#000000", tinta: "#ffffff", acento: "#ff5a36" },
  { id: "pelicula", nombre: "Película", para: "Tira horizontal como negativo de 35 mm. Para series y documental.", fondo: "#16140f", tinta: "#e8e2d0", acento: "#d4b25c" },
];
export const plantilla = (id?: string) => plantillas.find((p) => p.id === id) ?? plantillas[0];

// Impresiones (MAQUETA): costo base de la imprenta por formato. Precios de EJEMPLO, aún sin imprenta elegida.
// El fotógrafo le suma su margen; el precio al público = costo base × (1 + margen).
export const impresiones: { id: string; formato: string; medida: string; base: number }[] = [
  { id: "foto-20x30", formato: "Papel fotográfico mate", medida: "20 × 30 cm", base: 180 },
  { id: "foto-30x45", formato: "Papel fotográfico mate", medida: "30 × 45 cm", base: 320 },
  { id: "fineart-40x60", formato: "Papel fine art algodón", medida: "40 × 60 cm", base: 690 },
  { id: "marco-30x45", formato: "Enmarcada, marco negro con paspartú", medida: "30 × 45 cm", base: 950 },
  { id: "canvas-60x90", formato: "Canvas en bastidor", medida: "60 × 90 cm", base: 1450 },
];
export const margenes = [20, 30, 50, 80, 100];
export const precioPublico = (base: number, margen: number) => Math.round((base * (1 + margen / 100)) / 10) * 10;

// Imagen para la vista previa de links (WhatsApp, Facebook…) cuando la página no tiene una propia.
export const OG_FX = "/img/fotografos/og-hora-dorada.jpg";
