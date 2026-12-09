// Hora dorada y hora azul: posición del sol calculada en el navegador (fórmulas de SunCalc / NOAA, sin servicios externos).
// Hora dorada: sol entre -4° y 6° sobre el horizonte. Hora azul: entre -6° y -4°.

const rad = Math.PI / 180;
const DIA = 86400000;
const J1970 = 2440588;
const J2000 = 2451545;
const e = rad * 23.4397; // oblicuidad de la Tierra
const J0 = 0.0009;

const aJuliano = (d: Date) => d.valueOf() / DIA - 0.5 + J1970;
const deJuliano = (j: number) => new Date((j + 0.5 - J1970) * DIA);
const anomalia = (d: number) => rad * (357.5291 + 0.98560028 * d);
const longitudEcliptica = (M: number) => M + rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + rad * 102.9372 + Math.PI;
const declinacion = (l: number) => Math.asin(Math.sin(e) * Math.sin(l));
const transitoAprox = (Ht: number, lw: number, n: number) => J0 + (Ht + lw) / (2 * Math.PI) + n;
const transitoSolar = (ds: number, M: number, L: number) => J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);

export type Tramo = { inicio: Date; fin: Date };
export type DiaSol = {
  amanecer: Date; atardecer: Date; mediodia: Date;
  azulManana: Tramo; doradaManana: Tramo; doradaTarde: Tramo; azulTarde: Tramo;
};

// Horas del sol del día que contiene a `fecha` (se toma su mediodía solar en ese lugar).
export function horasDelSol(fecha: Date, lat: number, lng: number): DiaSol | null {
  const lw = rad * -lng, phi = rad * lat;
  const d = aJuliano(fecha) - J2000;
  const n = Math.round(d - J0 - lw / (2 * Math.PI));
  const ds = transitoAprox(0, lw, n);
  const M = anomalia(ds);
  const L = longitudEcliptica(M);
  const dec = declinacion(L);
  const Jmedio = transitoSolar(ds, M, L);
  const par = (grados: number): Tramo | null => {
    const c = (Math.sin(grados * rad) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
    if (c < -1 || c > 1) return null; // en México no pasa, pero cerca de los polos sí
    const Jpuesta = transitoSolar(transitoAprox(Math.acos(c), lw, n), M, L);
    return { inicio: deJuliano(Jmedio - (Jpuesta - Jmedio)), fin: deJuliano(Jpuesta) };
  };
  const sol = par(-0.833), menos4 = par(-4), menos6 = par(-6), mas6 = par(6);
  if (!sol || !menos4 || !menos6 || !mas6) return null;
  return {
    amanecer: sol.inicio, atardecer: sol.fin, mediodia: deJuliano(Jmedio),
    azulManana: { inicio: menos6.inicio, fin: menos4.inicio },
    doradaManana: { inicio: menos4.inicio, fin: mas6.inicio },
    doradaTarde: { inicio: mas6.fin, fin: menos4.fin },
    azulTarde: { inicio: menos4.fin, fin: menos6.fin },
  };
}

// Mediodía aproximado (hora UTC) del día Y-M-D en esa longitud: así el cálculo cae en el día correcto del lugar.
export const mediodiaDe = (y: number, m: number, d: number, lng: number) => new Date(Date.UTC(y, m - 1, d, 12) - (lng / 15) * 3600000);

export const hora = (d: Date, tz: string) => new Intl.DateTimeFormat("es-MX", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
export const minutos = (t: Tramo) => Math.round((t.fin.valueOf() - t.inicio.valueOf()) / 60000);

// Fecha (Y-M-D) de hoy en esa zona horaria.
export function hoyEn(tz: string): [number, number, number] {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [y, m, d] = p.split("-").map(Number);
  return [y, m, d];
}

// Zona horaria por estado (México sin horario de verano salvo la franja fronteriza, que Intl ya resuelve).
export function zonaDe(entidad: string, lng?: number | null): string {
  switch (entidad) {
    case "Baja California": return "America/Tijuana";
    case "Baja California Sur": case "Sinaloa": return "America/Mazatlan";
    case "Nayarit": return lng != null && lng > -105.4 ? "America/Mexico_City" : "America/Mazatlan"; // Bahía de Banderas va con el centro
    case "Sonora": return "America/Hermosillo";
    case "Chihuahua": return "America/Chihuahua";
    case "Quintana Roo": return "America/Cancun";
    default: return "America/Mexico_City";
  }
}

export type Ciudad = { slug: string; nombre: string; entidad: string; lat: number; lng: number };
export const ciudades: Ciudad[] = [
  { slug: "ciudad-de-mexico", nombre: "Ciudad de México", entidad: "Ciudad de México", lat: 19.4326, lng: -99.1332 },
  { slug: "guadalajara", nombre: "Guadalajara", entidad: "Jalisco", lat: 20.6597, lng: -103.3496 },
  { slug: "monterrey", nombre: "Monterrey", entidad: "Nuevo León", lat: 25.6866, lng: -100.3161 },
  { slug: "puebla", nombre: "Puebla", entidad: "Puebla", lat: 19.0414, lng: -98.2063 },
  { slug: "queretaro", nombre: "Querétaro", entidad: "Querétaro", lat: 20.5888, lng: -100.3899 },
  { slug: "oaxaca", nombre: "Oaxaca", entidad: "Oaxaca", lat: 17.0732, lng: -96.7266 },
  { slug: "merida", nombre: "Mérida", entidad: "Yucatán", lat: 20.9674, lng: -89.5926 },
  { slug: "cancun", nombre: "Cancún", entidad: "Quintana Roo", lat: 21.1619, lng: -86.8515 },
  { slug: "playa-del-carmen", nombre: "Playa del Carmen", entidad: "Quintana Roo", lat: 20.6296, lng: -87.0739 },
  { slug: "tulum", nombre: "Tulum", entidad: "Quintana Roo", lat: 20.2114, lng: -87.4654 },
  { slug: "puerto-vallarta", nombre: "Puerto Vallarta", entidad: "Jalisco", lat: 20.6534, lng: -105.2253 },
  { slug: "san-miguel-de-allende", nombre: "San Miguel de Allende", entidad: "Guanajuato", lat: 20.9144, lng: -100.7452 },
  { slug: "guanajuato", nombre: "Guanajuato", entidad: "Guanajuato", lat: 21.019, lng: -101.2574 },
  { slug: "morelia", nombre: "Morelia", entidad: "Michoacán", lat: 19.706, lng: -101.195 },
  { slug: "toluca", nombre: "Toluca", entidad: "Estado de México", lat: 19.2826, lng: -99.6557 },
  { slug: "valle-de-bravo", nombre: "Valle de Bravo", entidad: "Estado de México", lat: 19.195, lng: -100.131 },
  { slug: "cuernavaca", nombre: "Cuernavaca", entidad: "Morelos", lat: 18.9242, lng: -99.2216 },
  { slug: "taxco", nombre: "Taxco", entidad: "Guerrero", lat: 18.556, lng: -99.605 },
  { slug: "acapulco", nombre: "Acapulco", entidad: "Guerrero", lat: 16.8531, lng: -99.8237 },
  { slug: "puerto-escondido", nombre: "Puerto Escondido", entidad: "Oaxaca", lat: 15.872, lng: -97.0767 },
  { slug: "san-cristobal-de-las-casas", nombre: "San Cristóbal de las Casas", entidad: "Chiapas", lat: 16.737, lng: -92.6376 },
  { slug: "tuxtla-gutierrez", nombre: "Tuxtla Gutiérrez", entidad: "Chiapas", lat: 16.7516, lng: -93.1029 },
  { slug: "pachuca", nombre: "Pachuca", entidad: "Hidalgo", lat: 20.1011, lng: -98.7591 },
  { slug: "zacatlan", nombre: "Zacatlán", entidad: "Puebla", lat: 19.9333, lng: -97.96 },
  { slug: "tlaxcala", nombre: "Tlaxcala", entidad: "Tlaxcala", lat: 19.3139, lng: -98.2404 },
  { slug: "veracruz", nombre: "Veracruz", entidad: "Veracruz", lat: 19.1738, lng: -96.1342 },
  { slug: "xalapa", nombre: "Xalapa", entidad: "Veracruz", lat: 19.5438, lng: -96.9102 },
  { slug: "campeche", nombre: "Campeche", entidad: "Campeche", lat: 19.8301, lng: -90.5349 },
  { slug: "villahermosa", nombre: "Villahermosa", entidad: "Tabasco", lat: 17.9892, lng: -92.9475 },
  { slug: "san-luis-potosi", nombre: "San Luis Potosí", entidad: "San Luis Potosí", lat: 22.1565, lng: -100.9855 },
  { slug: "aguascalientes", nombre: "Aguascalientes", entidad: "Aguascalientes", lat: 21.8853, lng: -102.2916 },
  { slug: "zacatecas", nombre: "Zacatecas", entidad: "Zacatecas", lat: 22.7709, lng: -102.5833 },
  { slug: "saltillo", nombre: "Saltillo", entidad: "Coahuila", lat: 25.4232, lng: -100.9963 },
  { slug: "durango", nombre: "Durango", entidad: "Durango", lat: 24.0277, lng: -104.6532 },
  { slug: "chihuahua", nombre: "Chihuahua", entidad: "Chihuahua", lat: 28.6353, lng: -106.0889 },
  { slug: "hermosillo", nombre: "Hermosillo", entidad: "Sonora", lat: 29.0729, lng: -110.9559 },
  { slug: "culiacan", nombre: "Culiacán", entidad: "Sinaloa", lat: 24.8091, lng: -107.394 },
  { slug: "mazatlan", nombre: "Mazatlán", entidad: "Sinaloa", lat: 23.2494, lng: -106.4111 },
  { slug: "la-paz", nombre: "La Paz", entidad: "Baja California Sur", lat: 24.1426, lng: -110.3128 },
  { slug: "los-cabos", nombre: "Los Cabos", entidad: "Baja California Sur", lat: 22.8905, lng: -109.9167 },
  { slug: "tijuana", nombre: "Tijuana", entidad: "Baja California", lat: 32.5149, lng: -117.0382 },
  { slug: "ensenada", nombre: "Ensenada", entidad: "Baja California", lat: 31.8667, lng: -116.5964 },
];
export const ciudadPorSlug = (s: string) => ciudades.find((c) => c.slug === s);

// Distancia en km (para los spots cercanos).
export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
