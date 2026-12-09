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
export type TipoEvento = "fiesta" | "naturaleza" | "cielo";
export const tiposEvento: Record<TipoEvento | "otro", string> = { fiesta: "Fiestas y tradiciones", naturaleza: "Naturaleza", cielo: "Cielo", otro: "Otro" };
export type Evento = { mes: number; hasta?: number; tipo: TipoEvento; nombre: string; detalle: string; donde?: string; liga?: string };
// Fechas de 2027 donde se mueven (carnaval, Semana Santa, Guelaguetza); el resto se repite cada año más o menos igual.
export const eventos: Evento[] = [
  // Enero
  { mes: 1, tipo: "fiesta", nombre: "Fiesta Grande de Enero: parachicos", detalle: "Del 8 al 23 de enero, más o menos. Los parachicos con máscara de madera y montera recorren el pueblo bailando; es Patrimonio Inmaterial de la UNESCO.", donde: "Chiapa de Corzo, Chiapas" },
  { mes: 1, hasta: 3, tipo: "naturaleza", nombre: "Ballena gris", detalle: "Las ballenas grises llegan a parir a las lagunas de Baja California Sur de enero a marzo (a veces hasta abril). En las lagunas se acercan a las lanchas.", donde: "Laguna Ojo de Liebre, San Ignacio y Bahía Magdalena, BCS" },
  { mes: 1, tipo: "cielo", nombre: "Lluvia de estrellas Cuadrántidas", detalle: "Pico la noche del 3 al 4 de enero. Pico corto: unas horas.", donde: "Cielo oscuro, lejos de la ciudad", liga: "/fotografos/via-lactea/" },
  // Febrero
  { mes: 2, tipo: "fiesta", nombre: "Candelaria en Tlacotalpan", detalle: "Alrededor del 2 de febrero: procesión de la Virgen por el río Papaloapan, jaraneros y las casas de colores del pueblo.", donde: "Tlacotalpan, Veracruz" },
  { mes: 2, tipo: "fiesta", nombre: "Carnaval", detalle: "En 2027 termina el martes 9 de febrero (la fecha cambia cada año con la Semana Santa). Desfiles en Veracruz y Mazatlán, huehues en Tlaxcala y las batallas con trajes y fusiles de Huejotzingo.", donde: "Veracruz, Mazatlán, Tlaxcala, Huejotzingo" },
  { mes: 2, hasta: 4, tipo: "naturaleza", nombre: "Jacarandas", detalle: "Las jacarandas suelen florear entre febrero y abril. El pico cambia cada año con el clima.", donde: "Ciudad de México y otras ciudades del centro" },
  { mes: 2, hasta: 10, tipo: "cielo", nombre: "Temporada de Vía Láctea", detalle: "El núcleo de la Vía Láctea se ve de febrero a octubre: al principio en la madrugada, en verano desde que oscurece. Las mejores noches son cerca de luna nueva.", liga: "/fotografos/via-lactea/" },
  // Marzo
  { mes: 3, tipo: "cielo", nombre: "Equinoccio en Chichén Itzá y Dzibilchaltún", detalle: "Alrededor del 20 de marzo. En Chichén Itzá la luz de la tarde dibuja la serpiente en El Castillo; en Dzibilchaltún el sol sale por la puerta del Templo de las Siete Muñecas. Para equipo profesional (tripié, dron) hace falta permiso del INAH.", donde: "Yucatán" },
  { mes: 3, tipo: "fiesta", nombre: "Cumbre Tajín y voladores de Papantla", detalle: "Festival alrededor del equinoccio, junto a la zona arqueológica de El Tajín. Los voladores bailan todo el año, pero aquí se juntan muchos.", donde: "Papantla, Veracruz" },
  { mes: 3, tipo: "fiesta", nombre: "Semana Santa", detalle: "En 2027 es del 21 al 28 de marzo. La Pasión de Iztapalapa (viernes 26), los encruchados de Taxco en procesión nocturna y la quema de judas el sábado. En procesiones, sin flash y sin estorbar el paso.", donde: "Iztapalapa (CDMX), Taxco, San Luis Potosí y todo el país" },
  // Abril y mayo
  { mes: 4, tipo: "cielo", nombre: "Lluvia de estrellas Líridas", detalle: "Activa del 14 al 30 de abril, con pico alrededor del 22.", liga: "/fotografos/via-lactea/" },
  { mes: 4, hasta: 5, tipo: "fiesta", nombre: "Feria de San Marcos", detalle: "De mediados de abril a mediados de mayo: juegos mecánicos de noche, palenque, toros y el jardín de San Marcos lleno.", donde: "Aguascalientes" },
  { mes: 5, tipo: "cielo", nombre: "Lluvia de estrellas Eta Acuáridas", detalle: "Pico la noche del 5 al 6 de mayo. Se ve mejor antes del amanecer.", liga: "/fotografos/via-lactea/" },
  { mes: 5, hasta: 9, tipo: "naturaleza", nombre: "Tiburón ballena", detalle: "La temporada oficial va del 15 de mayo al 17 de septiembre; el pico suele ser julio y agosto. Solo con operadores autorizados, sin flash y sin tocarlos.", donde: "Holbox e Isla Mujeres, Quintana Roo" },
  // Junio a agosto
  { mes: 6, hasta: 8, tipo: "naturaleza", nombre: "Luciérnagas", detalle: "Temporada de luciérnagas de principios de junio a mediados de agosto. Cada santuario anuncia sus fechas y casi todos piden reservar. No se permite flash ni linterna.", donde: "Nanacamilpa, Tlaxcala" },
  { mes: 6, hasta: 9, tipo: "naturaleza", nombre: "Tormentas eléctricas y cielos de lluvias", detalle: "En temporada de lluvias las tormentas de la tarde dan rayos, arcoíris y atardeceres dramáticos en el centro del país. Fotografía los rayos de lejos y bajo techo.", donde: "Centro de México" },
  { mes: 7, tipo: "fiesta", nombre: "Guelaguetza", detalle: "Los dos lunes después del 16 de julio: en 2027, 19 y 26 de julio. Además del auditorio, los convites por las calles del centro son lo más fotografiable (y no piden boleto).", donde: "Oaxaca de Juárez" },
  { mes: 7, tipo: "cielo", nombre: "Lluvia de estrellas Delta Acuáridas del Sur", detalle: "Pico la noche del 30 al 31 de julio.", liga: "/fotografos/via-lactea/" },
  { mes: 7, hasta: 9, tipo: "naturaleza", nombre: "Cascadas de la Sierra Tarahumara", detalle: "Con las lluvias, Basaseachi y Cusárare llevan su mayor caudal. Ojo: en la Huasteca Potosina pasa lo contrario, el agua turquesa se ve mejor en temporada seca (marzo a mayo).", donde: "Chihuahua" },
  { mes: 7, hasta: 12, tipo: "naturaleza", nombre: "Tortugas marinas", detalle: "En el Pacífico, más o menos de julio a diciembre hay anidación y liberación de crías en campamentos tortugueros. Sin flash: las desorienta.", donde: "Costas de Oaxaca, Guerrero, Michoacán y Jalisco" },
  { mes: 8, tipo: "cielo", nombre: "Lluvia de estrellas Perseidas", detalle: "Pico la noche del 12 al 13 de agosto. En 2027 la luna estará iluminada más o menos al 80%: busca horas después de que se meta.", liga: "/fotografos/fase-lunar/" },
  { mes: 8, tipo: "fiesta", nombre: "La noche que nadie duerme", detalle: "Noche del 14 al 15 de agosto: kilómetros de tapetes de aserrín y flores en las calles, que la procesión pisa de madrugada. Fotografíalos antes de que pase.", donde: "Huamantla, Tlaxcala" },
  // Septiembre
  { mes: 9, tipo: "fiesta", nombre: "Fiestas patrias", detalle: "El Grito la noche del 15 de septiembre (Zócalo de la CDMX y cada plaza del país, con fuegos artificiales) y el desfile militar del 16.", donde: "Todo el país" },
  { mes: 9, tipo: "fiesta", nombre: "Alborada de San Miguel", detalle: "La madrugada del sábado cercano al 29 de septiembre, fuegos artificiales frente a la Parroquia durante horas.", donde: "San Miguel de Allende, Guanajuato" },
  { mes: 9, tipo: "cielo", nombre: "Equinoccio de otoño", detalle: "Alrededor del 22 de septiembre se repiten los efectos de luz de Chichén Itzá y Dzibilchaltún, con menos gente que en marzo (y más riesgo de nubes).", donde: "Yucatán" },
  // Octubre
  { mes: 10, tipo: "fiesta", nombre: "Festival Internacional Cervantino", detalle: "Casi todo octubre: teatro de calle, callejoneadas y la ciudad llena de noche.", donde: "Guanajuato" },
  { mes: 10, tipo: "fiesta", nombre: "Desfile de alebrijes monumentales", detalle: "Un sábado de octubre, del Zócalo a Reforma; después los alebrijes se quedan expuestos varios días en Reforma.", donde: "Ciudad de México" },
  { mes: 10, tipo: "fiesta", nombre: "Gran Desfile de Día de Muertos", detalle: "En 2026 fue el sábado 31 de octubre por Reforma. Calaveras gigantes, catrinas y carros alegóricos. Llega temprano para agarrar lugar en la valla.", donde: "Ciudad de México" },
  { mes: 10, tipo: "fiesta", nombre: "Mega procesión de catrinas", detalle: "A finales de octubre, cientos de personas caracterizadas de catrina caminan del Ángel al Zócalo. Buen momento para retratos (pide permiso).", donde: "Ciudad de México" },
  { mes: 10, tipo: "fiesta", nombre: "Hanal Pixán y Paseo de las Ánimas", detalle: "A finales de octubre, procesión nocturna con caras pintadas del Cementerio General al barrio de San Juan, entre altares.", donde: "Mérida, Yucatán" },
  { mes: 10, tipo: "naturaleza", nombre: "Flor de cempasúchil", detalle: "Los campos de cempasúchil se cosechan en octubre, antes de Día de Muertos. Ve a principios o mediados de mes.", donde: "Puebla, Ciudad de México, Morelos y más" },
  { mes: 10, tipo: "cielo", nombre: "Lluvia de estrellas Oriónidas", detalle: "Activa del 2 de octubre al 7 de noviembre, con pico alrededor del 21 de octubre.", liga: "/fotografos/via-lactea/" },
  // Noviembre
  { mes: 11, tipo: "fiesta", nombre: "Día de Muertos", detalle: "1 y 2 de noviembre: ofrendas, panteones iluminados con velas y comparsas. En panteones y comunidades, pide permiso antes de fotografiar a las personas.", donde: "Pátzcuaro y Janitzio, Mixquic (CDMX), Oaxaca y todo el país" },
  { mes: 11, tipo: "fiesta", nombre: "Festival Internacional del Globo", detalle: "A mediados de noviembre (en 2026, del 13 al 16): cientos de globos despegan al amanecer y de noche hacen la «noche mágica» con los globos encendidos en tierra.", donde: "León, Guanajuato" },
  { mes: 11, hasta: 3, tipo: "naturaleza", nombre: "Mariposa monarca", detalle: "Los santuarios abren de mediados de noviembre a marzo; en enero y febrero hay más mariposas, y con sol se ven volando. Cada temporada se anuncian las fechas.", donde: "El Rosario y Sierra Chincua (Michoacán), Piedra Herrada (Edomex)" },
  { mes: 11, hasta: 3, tipo: "naturaleza", nombre: "Flamencos", detalle: "En Celestún la mayor concentración de flamencos rosas es de noviembre a marzo (en Ría Lagartos anidan en primavera). Las lanchas no deben acercarse demasiado: usa teleobjetivo.", donde: "Celestún y Ría Lagartos, Yucatán" },
  { mes: 11, tipo: "cielo", nombre: "Lluvia de estrellas Leónidas", detalle: "Pico la noche del 16 al 17 de noviembre.", liga: "/fotografos/via-lactea/" },
  // Diciembre
  { mes: 12, tipo: "fiesta", nombre: "Virgen de Guadalupe", detalle: "11 y 12 de diciembre: millones de peregrinos llegan a la Basílica, muchos a pie o en bici desde días antes; las mañanitas son a medianoche.", donde: "Basílica de Guadalupe, Ciudad de México" },
  { mes: 12, tipo: "fiesta", nombre: "Noche de Rábanos", detalle: "23 de diciembre: figuras talladas en rábano en el zócalo. Hay mucha fila; ve temprano.", donde: "Oaxaca de Juárez" },
  { mes: 12, hasta: 3, tipo: "naturaleza", nombre: "Ballena jorobada", detalle: "Temporada de avistamiento en el Pacífico mexicano, más o menos de diciembre a marzo.", donde: "Bahía de Banderas y Baja California Sur" },
  { mes: 12, hasta: 2, tipo: "naturaleza", nombre: "Nieve en los volcanes", detalle: "Con los frentes fríos puede nevar en el Nevado de Toluca, el Iztaccíhuatl y el Pico de Orizaba. Revisa si el parque está abierto: lo cierran con nevadas fuertes.", donde: "Estado de México, Puebla y Veracruz" },
  { mes: 12, tipo: "cielo", nombre: "Lluvia de estrellas Gemínidas", detalle: "Pico la noche del 13 al 14 de diciembre. Suele ser la más intensa del año.", liga: "/fotografos/via-lactea/" },
];
export const meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
// ¿El evento ocurre en el mes m (1-12)? Las temporadas pueden cruzar de año (nov → mar).
export const enMes = (ev: Evento, m: number) => {
  const h = ev.hasta ?? ev.mes;
  return ev.mes <= h ? m >= ev.mes && m <= h : m >= ev.mes || m <= h;
};
