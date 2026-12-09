// Contenido de las páginas de lugares (por ciudad y por tipo de sesión) y del calendario fotográfico.
import { ciudadPorSlug, type Ciudad } from "./horaDorada";

// Ciudades con página «Lugares para tomar fotos en …». Solo las que hoy tienen al menos 6 spots a 40 km:
// una página casi vacía no ayuda a nadie (ni a Google). Agregar ciudades conforme crezca el mapa.
export const RADIO_CIUDAD = 40;
export const ciudadesLugares: Ciudad[] = [
  "ciudad-de-mexico", "morelia", "puerto-vallarta", "guanajuato", "tulum", "zacatlan", "toluca", "guadalajara", "oaxaca", "pachuca",
].map((s) => ciudadPorSlug(s)!).filter(Boolean);

export type Sesion = { slug: string; nombre: string; titulo: string; intro: string; categorias: string[]; consejos: [string, string][] };

// Qué tipo de spot suele funcionar para cada sesión. Es una guía por categoría, no una garantía: cada spot dice si hay que pedir permiso.
export const sesiones: Sesion[] = [
  {
    slug: "xv-anos", nombre: "XV años", titulo: "Lugares para sesión de fotos de XV años",
    intro: "Para XV años funcionan los lugares con escaleras, arcos, fachadas y espacio para lucir el vestido: centros históricos, haciendas, iglesias y pueblos con calles empedradas.",
    categorias: ["arquitectura", "pueblo", "urbano"],
    consejos: [
      ["Escaleras y arcos", "Una escalera amplia deja extender el vestido y da varios niveles para encuadrar. Los arcos enmarcan sin tener que buscar fondo."],
      ["Llega temprano", "Los centros históricos se llenan desde media mañana. A primera hora hay menos gente y la luz es más suave."],
      ["Pregunta por el permiso", "Iglesias, museos y haciendas casi siempre piden permiso o cobran por sesión. Revísalo en la ficha de cada spot y confirma antes."],
    ],
  },
  {
    slug: "preboda", nombre: "Preboda", titulo: "Lugares para sesión de fotos de preboda",
    intro: "Para preboda se buscan lugares abiertos, con luz de tarde y donde la pareja pueda caminar y moverse con calma: bosques, playas, miradores y pueblos.",
    categorias: ["naturaleza", "playa", "mirador", "pueblo"],
    consejos: [
      ["Hora dorada", "La última hora antes de que se ponga el sol es la más pedida para preboda. Revisa la hora exacta del lugar y llega 30 minutos antes."],
      ["Muévanse", "Caminar, abrazarse o platicar se ve más natural que posar quietos. Un lugar abierto da espacio para eso."],
      ["Ten un plan B", "En naturaleza y playa el clima manda. Ten a la mano un spot cubierto cerca por si llueve."],
    ],
  },
  {
    slug: "boda", nombre: "Boda", titulo: "Lugares para fotos de boda",
    intro: "Para fotos de boda (antes o después de la ceremonia) se buscan fondos con carácter cerca del evento: arquitectura, pueblos con encanto y playas.",
    categorias: ["arquitectura", "pueblo", "playa"],
    consejos: [
      ["Cerca del evento", "El tiempo para fotos en una boda es corto. Busca spots a menos de 15 minutos de la ceremonia o la recepción."],
      ["Recorre antes", "Visita el lugar a la misma hora que la boda para ver dónde cae el sol y dónde hay sombra."],
      ["Fotos de grupo", "Necesitas un lugar plano y amplio para la foto con toda la familia. Un atrio o una plaza funcionan bien."],
    ],
  },
  {
    slug: "familia", nombre: "Familia", titulo: "Lugares para sesión de fotos familiar",
    intro: "Para sesiones familiares funcionan los lugares seguros y cómodos para niños: parques, bosques, playas y plazas de pueblo, de preferencia con sombra.",
    categorias: ["naturaleza", "playa", "pueblo"],
    consejos: [
      ["Que jueguen", "Con niños, las mejores fotos salen cuando juegan. Elige un lugar donde puedan correr sin peligro."],
      ["Sombra y baño", "Una sesión con niños dura más de lo planeado. Ayuda que haya sombra, un baño y dónde comprar agua cerca."],
      ["Temprano o tarde", "A mediodía el sol es duro y los niños se cansan. Mejor a primera hora o en la tarde."],
    ],
  },
  {
    slug: "retrato", nombre: "Retrato y moda", titulo: "Lugares para sesión de retrato y moda",
    intro: "Para retrato y moda funcionan los fondos con textura, color o líneas fuertes: murales, calles, arquitectura moderna y colonial.",
    categorias: ["urbano", "arte", "arquitectura"],
    consejos: [
      ["Busca la sombra abierta", "Un portal, un pasillo o la sombra de un edificio dan luz pareja y suave en la cara, aunque sea mediodía."],
      ["Fondo antes que lugar", "Una pared de color o una textura pueden valer más que un monumento famoso, y casi nunca piden permiso."],
      ["Respeta a la gente", "En la calle, pide permiso si alguien sale reconocible en la foto, y no bloquees el paso."],
    ],
  },
];
export const sesionPorSlug = (s: string) => sesiones.find((x) => x.slug === s);

// Calendario fotográfico de México. Fechas de temporada aproximadas y lluvias de estrellas según el calendario IMO 2027.
export type Evento = { mes: number; hasta?: number; nombre: string; detalle: string; donde?: string; liga?: string };
export const eventos: Evento[] = [
  { mes: 1, nombre: "Lluvia de estrellas Cuadrántidas", detalle: "Pico la noche del 3 al 4 de enero. Pico corto: unas horas.", donde: "Cielo oscuro, lejos de la ciudad", liga: "/fotografos/via-lactea/" },
  { mes: 11, hasta: 3, nombre: "Mariposa monarca", detalle: "Los santuarios de Michoacán y Estado de México abren de mediados de noviembre a marzo. Cada temporada se anuncian las fechas.", donde: "Michoacán y Estado de México" },
  { mes: 12, hasta: 3, nombre: "Ballena jorobada", detalle: "Temporada de avistamiento en el Pacífico mexicano, más o menos de diciembre a marzo.", donde: "Bahía de Banderas y Baja California Sur" },
  { mes: 2, hasta: 4, nombre: "Jacarandas", detalle: "Las jacarandas suelen florear entre febrero y abril. El pico cambia cada año con el clima.", donde: "Ciudad de México y otras ciudades del centro" },
  { mes: 3, nombre: "Equinoccio en Chichén Itzá", detalle: "Alrededor del 20 de marzo, la luz de la tarde dibuja la serpiente en la escalinata de El Castillo. Hay mucha gente, y para entrar con equipo profesional (tripié, cámara de cine, dron) hace falta permiso del INAH.", donde: "Yucatán" },
  { mes: 4, nombre: "Lluvia de estrellas Líridas", detalle: "Activa del 14 al 30 de abril, con pico alrededor del 22.", liga: "/fotografos/via-lactea/" },
  { mes: 2, hasta: 10, nombre: "Temporada de Vía Láctea", detalle: "El núcleo de la Vía Láctea se ve de febrero a octubre: al principio en la madrugada, en verano desde que oscurece. Las mejores noches son cerca de luna nueva.", liga: "/fotografos/via-lactea/" },
  { mes: 5, nombre: "Lluvia de estrellas Eta Acuáridas", detalle: "Pico la noche del 5 al 6 de mayo. Se ve mejor antes del amanecer.", liga: "/fotografos/via-lactea/" },
  { mes: 6, hasta: 8, nombre: "Luciérnagas", detalle: "Temporada de luciérnagas de principios de junio a mediados de agosto. Cada santuario anuncia sus fechas y casi todos piden reservar. No se permite flash ni linterna.", donde: "Nanacamilpa, Tlaxcala" },
  { mes: 7, nombre: "Lluvia de estrellas Delta Acuáridas del Sur", detalle: "Pico la noche del 30 al 31 de julio.", liga: "/fotografos/via-lactea/" },
  { mes: 8, nombre: "Lluvia de estrellas Perseidas", detalle: "Pico la noche del 12 al 13 de agosto. En 2027 la luna estará iluminada más o menos al 80%: busca horas después de que se meta.", liga: "/fotografos/fase-lunar/" },
  { mes: 10, nombre: "Lluvia de estrellas Oriónidas", detalle: "Activa del 2 de octubre al 7 de noviembre, con pico alrededor del 21 de octubre.", liga: "/fotografos/via-lactea/" },
  { mes: 10, hasta: 11, nombre: "Flor de cempasúchil", detalle: "Los campos de cempasúchil se cosechan en octubre, antes de Día de Muertos. Ve a principios o mediados de mes.", donde: "Puebla, Ciudad de México, Morelos y más" },
  { mes: 11, nombre: "Día de Muertos", detalle: "1 y 2 de noviembre: ofrendas, panteones y desfiles. En panteones y comunidades, pide permiso antes de fotografiar a las personas.", donde: "Todo el país" },
  { mes: 11, nombre: "Lluvia de estrellas Leónidas", detalle: "Pico la noche del 16 al 17 de noviembre.", liga: "/fotografos/via-lactea/" },
  { mes: 12, nombre: "Lluvia de estrellas Gemínidas", detalle: "Pico la noche del 13 al 14 de diciembre. Suele ser la más intensa del año.", liga: "/fotografos/via-lactea/" },
];
export const meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
// ¿El evento ocurre en el mes m (1-12)? Las temporadas pueden cruzar de año (nov → mar).
export const enMes = (ev: Evento, m: number) => {
  const h = ev.hasta ?? ev.mes;
  return ev.mes <= h ? m >= ev.mes && m <= h : m >= ev.mes || m <= h;
};
