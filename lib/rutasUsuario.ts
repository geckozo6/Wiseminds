// Rutas que arma la comunidad con spots del mapa (api/rutas-usuario.php). Se ven por link: /fotografos/rutas/u/<codigo>/.
import { km } from "@/lib/horaDorada";

export type ParadaU = { id: number; slug: string; nombre: string; estado: string; lat: number; lng: number; ciudad: string; entidad: string; luz: string; mini?: string; nota?: string };
export type Autor = { nombre: string; url: string };
export type RutaU = {
  codigo: string; titulo: string; descripcion: string; base: string; estado: "link" | "solicitada" | "oficial"; motivo: string;
  autor: Autor; mia: boolean; actualizado: string; paradas?: ParadaU[]; n?: number; vistas?: { total: number; d30: number }; enPerfil?: boolean;
};

export const MAX_PARADAS = 12;
const CALLE = 1.3;   // por calles se camina ~30% más que en línea recta
const A_PIE = 5;     // hasta 5 km de recorrido, a pie

// Distancias, modo y tiempo (traslados + ~40 min por parada), igual que las rutas armadas a mano.
export function medirParadas(p: { lat: number; lng: number }[]) {
  const tramos = p.slice(1).map((x, i) => km(p[i], x) * CALLE);
  const total = tramos.reduce((a, b) => a + b, 0);
  const modo: "a pie" | "en coche" = total <= A_PIE ? "a pie" : "en coche";
  const horas = total / (modo === "a pie" ? 4 : 40) + p.length * (40 / 60);
  return { km: total, horas, tramos, modo };
}

export function ligaMapsParadas(p: { lat: number; lng: number }[], modo: string) {
  const f = (x: { lat: number; lng: number }) => `${x.lat},${x.lng}`;
  const q = new URLSearchParams({ api: "1", origin: f(p[0]), destination: f(p[p.length - 1]), travelmode: modo === "a pie" ? "walking" : "driving" });
  if (p.length > 2) q.set("waypoints", p.slice(1, -1).slice(0, 9).map(f).join("|"));
  return `https://www.google.com/maps/dir/?${q}`;
}

// Dirección de una ruta de la comunidad (en local, sin las reglas del servidor, se usa la página con ?c=).
export const urlRutaU = (codigo: string) => `/fotografos/rutas/u/${codigo}/`;
export const estadosRuta: Record<string, string> = { link: "Visible por link", solicitada: "En revisión para ser oficial", oficial: "Oficial" };
