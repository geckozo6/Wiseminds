// Rutas fotográficas armadas a mano (las más conocidas), distintas de las automáticas por cercanía (lib/rutas.ts).
// Cada parada es un spot del mapa (spot = su slug) o un lugar que todavía no está en el mapa (sin spot).
// Las coordenadas van aquí para que la página se genere completa sin base de datos (Google la lee entera).
// Las fotos NO van aquí: el admin las sube desde la propia página de la ruta (api/rutas.php).
// La clave de cada parada (para su foto) es su spot o, si no tiene, el slug de su nombre: no cambiar a la ligera.

export type Momento = "amanecer" | "manana" | "tarde" | "atardecer" | "noche" | "todo";
export type ParadaCurada = { nombre: string; lat: number; lng: number; spot?: string; momento: Momento; nota: string };
export type RutaCurada = {
  slug: string; titulo: string; lugar: string; modo: "a pie" | "en coche"; resumen: string;
  cuando: string; ojo?: string; paradas: ParadaCurada[];
};

export const rutasCuradas: RutaCurada[] = [
  {
    slug: "centro-historico-cdmx",
    titulo: "Palacios del Centro Histórico",
    lugar: "Ciudad de México",
    modo: "a pie",
    resumen: "Del Zócalo a Bellas Artes por la calle de Madero: fachadas virreinales, un vitral Tiffany, escaleras de herrería y la ciudad desde el piso 44 al caer el sol.",
    cuando: "Entre semana por la mañana, para encontrar los interiores abiertos y menos gente; termina en el mirador a la hora dorada.",
    ojo: "Varios interiores son museos u oficinas con horario: revisa antes y pregunta si piden pago por cámara profesional.",
    paradas: [
      { nombre: "Catedral Metropolitana y Zócalo", lat: 19.4344, lng: -99.1332, momento: "manana", nota: "La fachada recibe la luz de la mañana. Temprano la plancha está casi vacía." },
      { nombre: "Gran Hotel Ciudad de México", spot: "gran-hotel-ciudad-de-mexico", lat: 19.4325, lng: -99.1343, momento: "manana", nota: "El vitral Tiffany del vestíbulo y los elevadores de herrería. Pide permiso en la entrada." },
      { nombre: "Palacio de los Condes de San Mateo de Valparaíso", spot: "palacio-de-los-condes-de-san-mateo-de-valparaiso", lat: 19.4315, lng: -99.1362, momento: "todo", nota: "Patio con arcos y la escalera de doble rampa; abre cuando hay exposición." },
      { nombre: "Edificio La Esmeralda", spot: "edificio-la-esmeralda-museo-del-estanquillo", lat: 19.4337, lng: -99.1363, momento: "manana", nota: "La esquina de Madero e Isabel la Católica, desde la banqueta de enfrente." },
      { nombre: "Museo Nacional de Arte (MUNAL)", spot: "museo-nacional-de-arte-munal", lat: 19.4363, lng: -99.1392, momento: "todo", nota: "La escalera imperial y la bóveda del salón de recepciones." },
      { nombre: "Palacio Postal", spot: "palacio-postal", lat: 19.4355, lng: -99.1404, momento: "manana", nota: "La escalera dorada vista desde abajo, en el centro del vestíbulo." },
      { nombre: "Palacio de Bellas Artes", spot: "palacio-de-bellas-artes", lat: 19.4353, lng: -99.1414, momento: "tarde", nota: "La cúpula desde la Alameda y, más tarde, el edificio ya iluminado." },
      { nombre: "Mirador de la Torre Latinoamericana", lat: 19.4339, lng: -99.1405, momento: "atardecer", nota: "Bellas Artes y la Alameda desde arriba con el sol bajo. Cobran entrada." },
    ],
  },
  {
    slug: "guanajuato-capital",
    titulo: "Callejones de Guanajuato",
    lugar: "Guanajuato, Guanajuato",
    modo: "a pie",
    resumen: "La Alhóndiga, la escalinata de la Universidad, el Callejón del Beso, el Teatro Juárez y, para cerrar, la ciudad entera desde el Pípila.",
    cuando: "Por la mañana en el centro, con calles más vacías; sube al Pípila antes del atardecer y quédate a la hora azul.",
    ojo: "Las calles son empinadas y angostas: lleva poco equipo. El funicular ahorra la subida al Pípila.",
    paradas: [
      { nombre: "Alhóndiga de Granaditas", spot: "museo-regional-de-guanajuato-alhondiga-de-granaditas", lat: 21.0183, lng: -101.258, momento: "manana", nota: "La fachada de piedra y la escalinata, con luz lateral de la mañana." },
      { nombre: "Escalinata de la Universidad de Guanajuato", spot: "universidad-de-guanajuato-facultad-de-arquitectura", lat: 21.0183, lng: -101.2574, momento: "manana", nota: "Desde la base, con lente angular, para que entren todos los escalones." },
      { nombre: "Callejón del Beso", spot: "cjon-del-beso", lat: 21.0164, lng: -101.2566, momento: "manana", nota: "Los balcones casi se tocan: llega temprano, antes de los grupos." },
      { nombre: "Basílica Colegiata", spot: "basilica-colegiata-de-nuestra-senora-de-guanajuato", lat: 21.0166, lng: -101.2539, momento: "tarde", nota: "La fachada amarilla contra el cielo, desde la Plaza de la Paz." },
      { nombre: "Teatro Juárez y Jardín Unión", spot: "teatro-juarez", lat: 21.0159, lng: -101.2533, momento: "tarde", nota: "Las columnas y los leones de la escalinata; el jardín, con su techo de laureles." },
      { nombre: "Monumento al Pípila", lat: 21.014, lng: -101.2526, momento: "atardecer", nota: "La vista clásica de la ciudad: quédate cuando se prenden las luces." },
    ],
  },
  {
    slug: "centro-de-morelia",
    titulo: "Cantera rosa de Morelia",
    lugar: "Morelia, Michoacán",
    modo: "a pie",
    resumen: "Patios, portales y la catedral de cantera rosa, del Jardín de las Rosas al acueducto, con el centro ya iluminado al final.",
    cuando: "Empieza por la tarde y termina de noche, cuando se ilumina la catedral.",
    paradas: [
      { nombre: "Jardín de las Rosas y Conservatorio", spot: "conservatorio-de-las-rosas", lat: 19.7051, lng: -101.1946, momento: "tarde", nota: "La fachada del conservatorio y la plaza, con luz suave de la tarde." },
      { nombre: "Centro Cultural Clavijero", spot: "centro-cultural-clavijero", lat: 19.7029, lng: -101.1949, momento: "tarde", nota: "El patio de arcos: busca la simetría desde el centro." },
      { nombre: "Museo Regional Michoacano", spot: "museo-regional-michoacano-dr-nicolas-leon-calderon", lat: 19.7019, lng: -101.195, momento: "tarde", nota: "Patio y escalera de cantera." },
      { nombre: "Catedral de Morelia", spot: "catedral-de-morelia", lat: 19.7024, lng: -101.1925, momento: "noche", nota: "Iluminada de noche, desde la Plaza de Armas." },
      { nombre: "Fuente de las Tarascas", spot: "fuente-las-tarascas", lat: 19.7025, lng: -101.1842, momento: "atardecer", nota: "La fuente con el inicio del acueducto detrás." },
      { nombre: "Callejón del Romance", spot: "el-callejon-del-romance", lat: 19.7041, lng: -101.1819, momento: "atardecer", nota: "Callejón angosto con buganvilias y faroles." },
      { nombre: "Acueducto", spot: "acueducto-de-morelia", lat: 19.6968, lng: -101.1687, momento: "noche", nota: "Los arcos iluminados a lo largo de la avenida." },
    ],
  },
  {
    slug: "puebla-y-cholula",
    titulo: "Puebla y Cholula",
    lugar: "Puebla",
    modo: "en coche",
    resumen: "Talavera, cúpulas y la capilla del Rosario en el centro de Puebla; al final, la iglesia de los Remedios sobre la pirámide de Cholula con el Popocatépetl detrás.",
    cuando: "Centro de Puebla por la mañana; Cholula al atardecer. En días despejados se ve el volcán.",
    paradas: [
      { nombre: "Catedral de Puebla", spot: "catedral-de-puebla", lat: 19.0424, lng: -98.1982, momento: "manana", nota: "Las torres desde el zócalo, con la luz de la mañana." },
      { nombre: "Capilla del Rosario (Santo Domingo)", lat: 19.0461, lng: -98.1975, momento: "todo", nota: "Interior dorado; sin flash y respetando los horarios de misa." },
      { nombre: "Barrio del Artista", spot: "barrio-del-artista", lat: 19.044, lng: -98.1923, momento: "tarde", nota: "Talleres de pintores y fachadas de colores." },
      { nombre: "Convento de San Gabriel Arcángel", spot: "convento-de-san-gabriel-arcangel", lat: 19.0622, lng: -98.3046, momento: "tarde", nota: "La capilla real con sus cúpulas, ya en San Pedro Cholula." },
      { nombre: "Iglesia de los Remedios, Cholula", lat: 19.0573, lng: -98.3019, momento: "atardecer", nota: "La iglesia sobre la pirámide con el Popocatépetl detrás: la foto clásica." },
    ],
  },
  {
    slug: "sierra-norte-de-puebla",
    titulo: "Zacatlán y Chignahuapan",
    lugar: "Sierra Norte de Puebla",
    modo: "en coche",
    resumen: "Cascadas entre la niebla, el reloj floral de Zacatlán, la basílica de Chignahuapan y la laguna al caer el sol.",
    cuando: "En temporada de lluvias las cascadas llevan más agua; en noviembre y diciembre, las esferas de Chignahuapan.",
    ojo: "La niebla es frecuente: lleva paño para el lente y algo para cubrir la cámara.",
    paradas: [
      { nombre: "Cascadas de Tulimán", spot: "cascadas-tuliman", lat: 19.8711, lng: -97.9781, momento: "manana", nota: "Exposición larga para el agua; trípode." },
      { nombre: "Reloj floral, Zacatlán", spot: "zocalo-de-zacatlan", lat: 19.9319, lng: -97.9603, momento: "tarde", nota: "El reloj de flores en el zócalo; de noche, con las luces del techo." },
      { nombre: "Basílica de la Inmaculada Concepción", spot: "basilica-de-la-inmaculada-concepcion", lat: 19.8407, lng: -98.0307, momento: "tarde", nota: "Interior y fachada, en el centro de Chignahuapan." },
      { nombre: "Laguna de Chignahuapan", spot: "laguna", lat: 19.7861, lng: -97.9921, momento: "atardecer", nota: "Reflejos en el agua con el sol bajo." },
    ],
  },
  {
    slug: "prismas-y-mineral-del-chico",
    titulo: "Prismas Basálticos y Mineral del Chico",
    lugar: "Hidalgo",
    modo: "en coche",
    resumen: "Columnas de basalto con cascadas, una hacienda minera, un pueblo de montaña y el atardecer desde un mirador entre peñas.",
    cuando: "Prismas temprano, antes de que se llene; termina en Mineral del Chico al atardecer.",
    paradas: [
      { nombre: "Prismas Basálticos", spot: "prismas-basalticos", lat: 20.233, lng: -98.5633, momento: "manana", nota: "Exposición larga para la caída de agua entre los prismas." },
      { nombre: "Ex Hacienda de Santa María Regla", spot: "ex-hacienda-de-santa-maria-regla", lat: 20.2314, lng: -98.5657, momento: "manana", nota: "Arcos de piedra y hornos de la hacienda minera." },
      { nombre: "Mineral del Chico", spot: "mineral-del-chico", lat: 20.2148, lng: -98.7311, momento: "tarde", nota: "Calles empedradas y la parroquia, con el bosque detrás." },
      { nombre: "Mirador Peña del Cuervo", spot: "mirador-pena-del-cuervo", lat: 20.1991, lng: -98.7139, momento: "atardecer", nota: "El valle desde arriba con el sol bajo." },
    ],
  },
];

export const clave = (p: ParadaCurada) => p.spot ?? p.nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const R = 6371;
const dist = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lng - a.lng) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
// Distancia recorrida aproximada (en línea recta × 1.3 por las calles) y tiempo: traslados + ~40 min por parada.
export function medir(r: RutaCurada) {
  const tramos = r.paradas.slice(1).map((p, i) => dist(r.paradas[i], p) * 1.3);
  const km = tramos.reduce((a, b) => a + b, 0);
  const horas = km / (r.modo === "a pie" ? 4 : 40) + r.paradas.length * (40 / 60);
  return { km, horas, tramos };
}
export const ligaMapsCurada = (r: RutaCurada) => {
  const p = r.paradas, f = (x: ParadaCurada) => `${x.lat},${x.lng}`;
  return `https://www.google.com/maps/dir/?api=1&origin=${f(p[0])}&destination=${f(p[p.length - 1])}&waypoints=${p.slice(1, -1).map(f).join("|")}&travelmode=${r.modo === "a pie" ? "walking" : "driving"}`;
};
