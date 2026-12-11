// Rutas automáticas: spots que se pueden hacer «de un jalón». Se arman en el navegador con los spots publicados.
import { km } from "@/lib/horaDorada";

export type SpotRuta = { slug: string; nombre: string; lat: number | null; lng: number | null; luz: string; mini?: string; ciudad: string; entidad: string; categoria: string; acceso?: string };
export type Parada = SpotRuta & { lat: number; lng: number; tramo: number };
export type Ruta = { paradas: Parada[]; km: number; modo: "a pie" | "en coche"; horas: number; porLuz: boolean };

// Solo la luz extrema manda: lo de amanecer va primero y lo de atardecer o noche al final. Lo demás, por cercanía.
const MOMENTO: Record<string, number> = { amanecer: 0, atardecer: 2, noche: 2 };
const momento = (luz: string) => MOMENTO[luz] ?? 1;
const CALLE = 1.3; // la distancia real por calles es ~30% más que en línea recta
const A_PIE = 5; // km por calle hasta los que se camina
const MAX = 6;

const mismoNombre = (a: string, b: string) => { const n = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); return n(a) === n(b); };
const conCoords = (s: SpotRuta[]) => s.filter((x): x is SpotRuta & { lat: number; lng: number } => x.lat != null && x.lng != null);

// Arma la ruta alrededor de un spot ancla con los más cercanos dentro del radio (primero los que tienen foto).
export function rutaDesde(ancla: { lat: number; lng: number }, spots: SpotRuta[], radio: number): Ruta | null {
  const cerca = conCoords(spots)
    .map((s) => ({ ...s, d: km(ancla, s) }))
    .filter((s) => s.d <= radio)
    .sort((a, b) => a.d - b.d)
    .slice(0, 14)
    .sort((a, b) => Number(!!b.mini) - Number(!!a.mini) || a.d - b.d)
    // Si hay dos casi en el mismo punto (el mismo lugar subido dos veces), cuenta solo uno.
    // Ni dos con el mismo nombre (el mismo lugar con el pin en otro lado): se queda el primero.
    .filter((s, i, arr) => !arr.slice(0, i).some((o) => km(o, s) < 0.08 || mismoNombre(o.nombre, s.nombre)))
    .slice(0, MAX);
  if (cerca.length < 3) return null;
  // Por momento del día y, dentro de cada momento, siempre al más cercano del anterior. Se arranca en un extremo
  // (el más lejano del centro del grupo) para no ir y venir.
  const centro = { lat: cerca.reduce((t, s) => t + s.lat, 0) / cerca.length, lng: cerca.reduce((t, s) => t + s.lng, 0) / cerca.length };
  const grupos = [...new Set(cerca.map((s) => momento(s.luz)))].sort((a, b) => a - b);
  const orden: (SpotRuta & { lat: number; lng: number })[] = [];
  let pos: { lat: number; lng: number } | null = null;
  for (const g of grupos) {
    const resto = cerca.filter((s) => momento(s.luz) === g);
    if (!pos) pos = [...resto].sort((a, b) => km(centro, b) - km(centro, a))[0];
    while (resto.length) {
      const desde: { lat: number; lng: number } = pos;
      resto.sort((a, b) => km(desde, a) - km(desde, b));
      const s = resto.shift()!;
      orden.push(s);
      pos = s;
    }
  }
  const paradas = orden.map((s, i) => ({ ...s, tramo: i ? km(orden[i - 1], s) * CALLE : 0 }));
  const total = paradas.reduce((t, p) => t + p.tramo, 0);
  const modo = total <= A_PIE ? "a pie" : "en coche";
  // Traslados (4.5 km/h a pie, 25 km/h en ciudad en coche) más ~40 min por spot.
  const horas = total / (modo === "a pie" ? 4.5 : 25) + paradas.length * 0.66;
  return { paradas, km: total, modo, horas, porLuz: paradas.some((p) => p.luz in MOMENTO) };
}

// Para una ciudad: el spot con más vecinos a pie es el ancla; si no hay ruta a pie, se busca una en coche.
export function rutaDeCiudad(centro: { lat: number; lng: number }, spots: SpotRuta[], radioCiudad: number): Ruta | null {
  const zona = conCoords(spots).filter((s) => km(centro, s) <= radioCiudad);
  const vecinos = (s: { lat: number; lng: number }) => zona.filter((o) => km(s, o) <= 2).length;
  const ancla = [...zona].sort((a, b) => vecinos(b) - vecinos(a) || Number(!!b.mini) - Number(!!a.mini))[0];
  if (!ancla) return null;
  return rutaDesde(ancla, zona, 2) ?? rutaDesde(ancla, zona, 15);
}

// Liga para abrir el recorrido completo en Google Maps (hasta 9 paradas intermedias).
export function ligaMaps(r: Ruta) {
  const p = r.paradas.map((x) => `${x.lat},${x.lng}`);
  const q = new URLSearchParams({ api: "1", origin: p[0], destination: p[p.length - 1], travelmode: r.modo === "a pie" ? "walking" : "driving" });
  if (p.length > 2) q.set("waypoints", p.slice(1, -1).slice(0, 9).join("|"));
  return `https://www.google.com/maps/dir/?${q}`;
}

export const kmTexto = (k: number) => (k < 1 ? `${Math.round(k * 1000 / 50) * 50} m` : `${k.toFixed(1)} km`);
export const horasTexto = (h: number) => { const m = Math.round(h * 2) / 2; return m <= 1 ? "1 hora" : `${String(m).replace(".5", "½")} horas`; };
