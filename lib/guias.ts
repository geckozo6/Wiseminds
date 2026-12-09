// Contenido de las páginas de lugares (por ciudad y por tipo de sesión) y del calendario fotográfico.
import { ciudadPorSlug, type Ciudad } from "./horaDorada";
import datosEventos from "./eventos.json";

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

// Calendario fotográfico de México. Los eventos viven en lib/eventos.json (los revisa el agente semanal).
// El texto de cada evento no lleva año: lo que cambia cada año va en `anio` ({"2027": "…"}) y solo se muestra
// ese año; las fiestas que dependen de la Semana Santa o del calendario se calculan aquí (`calculo`).
export type TipoEvento = "fiesta" | "naturaleza" | "cielo";
export const tiposEvento: Record<TipoEvento | "otro", string> = { fiesta: "Fiestas y tradiciones", naturaleza: "Naturaleza", cielo: "Cielo", otro: "Otro" };
export type Evento = { id?: string; mes: number; hasta?: number; tipo: TipoEvento; nombre: string; detalle: string; donde?: string; liga?: string; anio?: Record<string, string>; calculo?: "carnaval" | "semana-santa" | "guelaguetza";
  /** Día exacto (y último día) dentro de `mes`, coordenadas del lugar para la hora dorada, y foto propia del lugar. */
  dia?: number; fin?: number; lugar?: number[]; foto?: string; pie?: string };
export const eventos = datosEventos.eventos as Evento[];
// Domingo de Pascua (algoritmo gregoriano anónimo). Mes 1-12.
function pascua(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(y, mes - 1, dia));
}
const masDias = (d: Date, n: number) => new Date(d.getTime() + n * 864e5);
const dm = (d: Date) => `${d.getUTCDate()} de ${meses[d.getUTCMonth()]}`;
// Primer lunes después del 16 de julio; si cae el 18 (aniversario luctuoso de Juárez) se recorre una semana.
function lunesGuelaguetza(y: number) {
  const d = new Date(Date.UTC(y, 6, 17));
  while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1);
  if (d.getUTCDate() === 18) d.setUTCDate(25);
  return d;
}
/** El evento tal como se ve en el año `y`: mes recalculado si se mueve y el texto de ese año al frente. */
export function eventoDelAnio(ev: Evento, y: number): Evento {
  let mes = ev.mes, pre = "";
  if (ev.calculo === "semana-santa") {
    const p = pascua(y), ramos = masDias(p, -7), viernes = masDias(p, -2);
    mes = ramos.getUTCMonth() + 1;
    const desde = ramos.getUTCMonth() === p.getUTCMonth() ? String(ramos.getUTCDate()) : dm(ramos);
    pre = `En ${y} es del ${desde} al ${dm(p)} (Viernes Santo: ${dm(viernes)}).`;
  } else if (ev.calculo === "carnaval") {
    const martes = masDias(pascua(y), -47);
    mes = martes.getUTCMonth() + 1;
    pre = `En ${y} el martes de Carnaval es el ${dm(martes)}; la fecha cambia cada año con la Semana Santa.`;
  } else if (ev.calculo === "guelaguetza") {
    const l1 = lunesGuelaguetza(y), l2 = masDias(l1, 7);
    mes = l1.getUTCMonth() + 1;
    pre = `Los Lunes del Cerro de ${y}: ${l1.getUTCMonth() === l2.getUTCMonth() ? l1.getUTCDate() : dm(l1)} y ${dm(l2)}.`;
  }
  const extra = ev.anio?.[String(y)];
  return { ...ev, mes, hasta: ev.calculo ? undefined : ev.hasta, detalle: [pre, ev.detalle, extra].filter(Boolean).join(" ") };
}
export const meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
// ¿El evento ocurre en el mes m (1-12)? Las temporadas pueden cruzar de año (nov → mar).
export const enMes = (ev: Evento, m: number) => {
  const h = ev.hasta ?? ev.mes;
  return ev.mes <= h ? m >= ev.mes && m <= h : m >= ev.mes || m <= h;
};

// ── Cuándo pasa: fechas exactas del evento en un año, y la próxima vez a partir de hoy ──
export type Fechas = { ini: Date; fin: Date };
export function fechasEvento(ev: Evento, y: number): Fechas | null {
  if (ev.calculo === "semana-santa") { const p = pascua(y); return { ini: masDias(p, -7), fin: p }; }
  if (ev.calculo === "carnaval") { const m = masDias(pascua(y), -47); return { ini: masDias(m, -4), fin: m }; } // sábado a martes
  if (ev.calculo === "guelaguetza") { const l = lunesGuelaguetza(y); return { ini: l, fin: masDias(l, 7) }; }
  if (!ev.dia) return null;
  const ini = new Date(Date.UTC(y, ev.mes - 1, ev.dia));
  return { ini, fin: ev.fin ? new Date(Date.UTC(y, ev.mes - 1, ev.fin)) : ini };
}
export type Proxima = Fechas & { dias: number; pasando: boolean; despues: Fechas };
/** La próxima vez (o la que está pasando) desde `hoy` (AAAA-MM-DD) y la del año siguiente. */
export function proximaVez(ev: Evento, hoy: string): Proxima | null {
  const h = Date.parse(hoy), y = Number(hoy.slice(0, 4));
  for (const a of [y, y + 1]) {
    const f = fechasEvento(ev, a);
    if (!f) return null;
    if (f.fin.getTime() >= h) return { ...f, dias: Math.round((f.ini.getTime() - h) / 864e5), pasando: f.ini.getTime() <= h, despues: fechasEvento(ev, a + 1)! };
  }
  return null;
}
export const fechaLarga = (d: Date) => `${d.getUTCDate()} de ${meses[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
export const fechaDia = (d: Date) => `${d.getUTCDate()} de ${meses[d.getUTCMonth()]}`;
