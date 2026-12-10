// Rutas fotográficas armadas a mano (las más conocidas), distintas de las automáticas por cercanía (lib/rutas.ts).
// Viven en la base (tabla rutas_curadas) y las edita el equipo desde el back. Este archivo trae los tipos, las cuentas
// (distancia, tiempo, liga a Maps) y la semilla: las 6 primeras rutas, para que el índice salga completo en el HTML
// aunque la API tarde (luego se reemplaza por lo que diga la base).
// Cada parada es un spot del mapa (spot = su slug) o un lugar que todavía no está en el mapa (sin spot).
// La clave de cada parada (para su foto) la fija la base al crearla y no cambia aunque se edite el nombre.
import semilla from "@/public/api/semilla/rutas-curadas.json";

export type Momento = "amanecer" | "manana" | "tarde" | "atardecer" | "noche" | "todo";
export type ParadaCurada = { nombre: string; lat: number; lng: number; spot?: string; momento: Momento; nota: string; clave?: string };
export type RutaCurada = {
  slug: string; titulo: string; lugar: string; modo: "a pie" | "en coche"; resumen: string;
  cuando: string; ojo?: string; paradas: ParadaCurada[]; estado?: "publicada" | "borrador" | "oculta";
};

export const rutasSemilla = semilla as RutaCurada[];

// Rutas publicadas desde la API (con su portada), o la semilla si falla.
export async function cargarRutasCuradas(): Promise<{ rutas: RutaCurada[]; portadas: Record<string, { url: string }> }> {
  try {
    const j = await fetch("/api/rutas.php", { credentials: "same-origin" }).then((r) => r.json());
    if (j?.ok && Array.isArray(j.rutas)) return { rutas: j.rutas, portadas: j.portadas ?? {} };
  } catch { /* sin red: se queda la semilla */ }
  return { rutas: rutasSemilla, portadas: {} };
}

export const clave = (p: ParadaCurada) => p.clave || p.spot || p.nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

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
