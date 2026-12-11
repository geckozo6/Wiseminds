// Spots: lugares para fotografiar que comparte la comunidad (y los espacios en renta, que salen en el mismo mapa).
export type Spot = {
  id: number; slug: string; nombre: string; estado: string; lat: number | null; lng: number | null;
  ciudad: string; entidad: string; categoria: string; luz: string; acceso: string; costo: string; descripcion: string;
  mini?: string; fotos?: number | SpotFoto[]; autor?: Autor; motivo?: string; borrarPedido?: boolean | string | null; borrarMotivo?: string; anonimo?: boolean; destacado?: boolean; reportes?: number; pinAprox?: boolean;
  fui?: number; quiero?: number; vistas?: number; creado?: string; encuadre?: string | null;
};
export type Semana = { id: number; criterio: string; texto: string };
export type Red = { id: number; url: string; etiqueta: string; tipo: string };
export type Autor = { nombre: string; url: string; red?: Red | null };
export type SpotFoto = { id: number; url: string; mini: string; encuadre?: string | null; ancho: number; alto: number; estado: string; autor: Autor; principal?: boolean };
export type Liga = Red & { red: string; verificada: boolean; codigo?: string; revisar?: boolean; clics?: number };
export const tiposLiga: Record<string, string> = { instagram: "Instagram", web: "Sitio web", tiktok: "TikTok", behance: "Behance", facebook: "Facebook", youtube: "YouTube" };

// Cuenta la visita que le mandamos a un fotógrafo (sin frenar el clic).
export const contarSalida = (id: number) => { try { navigator.sendBeacon("/api/salida.php", new URLSearchParams({ l: String(id) })); } catch { /* nada */ } };

export const entidades = ["Aguascalientes", "Baja California", "Baja California Sur", "Campeche", "Chiapas", "Chihuahua", "Ciudad de México", "Coahuila", "Colima", "Durango", "Estado de México", "Guanajuato", "Guerrero", "Hidalgo", "Jalisco", "Michoacán", "Morelos", "Nayarit", "Nuevo León", "Oaxaca", "Puebla", "Querétaro", "Quintana Roo", "San Luis Potosí", "Sinaloa", "Sonora", "Tabasco", "Tamaulipas", "Tlaxcala", "Veracruz", "Yucatán", "Zacatecas"];
export const categorias: Record<string, string> = { urbano: "Urbano", naturaleza: "Naturaleza", arte: "Murales y arte", arquitectura: "Arquitectura", playa: "Playa y agua", mirador: "Mirador", pueblo: "Pueblo", otro: "Otro" };
export const luces: Record<string, string> = { amanecer: "Amanecer", manana: "Mañana", tarde: "Tarde", atardecer: "Atardecer", noche: "Noche", todo: "Cualquier hora" };
export const accesos: Record<string, string> = { libre: "Acceso libre", entrada: "Cobran entrada", permiso: "Hay que pedir permiso" };

export const errSpot: Record<string, string> = {
  nombre: "Ponle un nombre al spot.", ubicacion: "Marca el spot en el mapa (dentro de México).", faltan: "Elige estado, tipo de lugar y acceso.",
  descripcion: "Cuéntanos un poco más (mínimo 40 caracteres): qué se fotografía, cómo llegar, tips.", fotos: "Sube al menos una foto tuya del lugar.",
  derechos: "Confirma que las fotos son tuyas.", duplicado: "Ya hay un spot casi en el mismo punto.", tipo: "Solo fotos JPG, PNG o WebP.",
  limite: "Demasiados intentos seguidos. Espera unos minutos.", liga: "No pudimos leer esa liga. Marca el punto en el mapa.", fuera: "Esa liga apunta fuera de México.",
  maximo: "Ya subiste el máximo de 6 fotos a este spot.", repetida: "Esa foto ya está en este spot (publicada o esperando revisión). No hace falta subirla otra vez.", sesion: "Tu sesión se cerró. Vuelve a entrar.",
};

export const comoLlegar = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

// Datos prácticos que aporta la comunidad (mismo catálogo que DATOS_SPOT en el servidor).
export const datosSpot: { campo: string; titulo: string; opciones?: Record<string, string>; ayuda?: string }[] = [
  { campo: "sigue", titulo: "¿Sigue abierto?", opciones: { abierto: "Sigue abierto", restringido: "Con restricciones", cerrado: "Ya cerró / no se puede" } },
  { campo: "acceso", titulo: "Acceso", opciones: accesos },
  { campo: "dron", titulo: "Dron", opciones: { si: "Se puede volar", permiso: "Solo con permiso", no: "No se permite" } },
  { campo: "mejor_hora", titulo: "Mejor hora", opciones: luces },
  { campo: "horario", titulo: "Horario", ayuda: "Ej. Mar a dom, 9:00 a 18:00" },
];
export type DatoComunidad = { valor: string; votos: number; total: number; fecha: string };
export type ComunidadSpot = {
  sesion: boolean; marcas: { quiero: number; fui: number }; mias: string[];
  datos: Record<string, DatoComunidad>; misDatos: Record<string, string>; soyPrimero?: boolean;
};
export type Insignia = { id: string; nombre: string; detalle: string };
export type Contribuidor = { id: number; nombre: string; url: string; spots: number; fotos: number; datos: number; puntos: number; insignias: Insignia[] };

// Igual que slug_de() en el servidor: «Ciudad de México» -> «ciudad-de-mexico».
export const slugDe = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Texto de cada tipo de spot para su página (/fotografos/spots/tipo/<tipo>/).
export const textoTipo: Record<string, { titulo: string; intro: string }> = {
  urbano: { titulo: "Spots urbanos para fotografiar", intro: "Calles, callejones, puentes y rincones de ciudad con buena luz y fondos con carácter. Ideales para retrato, moda y sesiones casuales." },
  naturaleza: { titulo: "Spots de naturaleza para fotografiar", intro: "Bosques, cascadas, cañones y paisajes abiertos. Lugares para sesiones al aire libre, paisaje y fotografía de viaje." },
  arte: { titulo: "Murales y arte urbano para fotografiar", intro: "Muros pintados, arte urbano y fachadas de color que funcionan como fondo para retrato, moda y contenido para redes." },
  arquitectura: { titulo: "Arquitectura para fotografiar", intro: "Edificios, iglesias, haciendas y espacios con líneas y texturas que vale la pena encuadrar." },
  playa: { titulo: "Playas, cenotes y agua para fotografiar", intro: "Playas, lagunas, cenotes y ríos. Spots para sesiones con agua, atardeceres y fotografía de viaje." },
  mirador: { titulo: "Miradores para fotografiar", intro: "Puntos altos con vista abierta: los mejores para amaneceres, atardeceres y paisaje." },
  pueblo: { titulo: "Pueblos para fotografiar", intro: "Pueblos con calles empedradas, fachadas de color y vida local. Buenos para retrato, boda y fotografía documental." },
};

// Punto de interés de una foto según su encuadre («x,y,z»), para mostrarla grande con object-fit: cover.
export function enfoque(e?: string | null): { objectPosition: string } | undefined {
  const [x, y] = (e ?? "").split(",").map(Number);
  return e && Number.isFinite(x) && Number.isFinite(y) ? { objectPosition: `${Math.round(x * 100)}% ${Math.round(y * 100)}%` } : undefined;
}

// Tipos de sesión que alguien de la comunidad ofrece (las mismas claves que TIPOS_SESION en el servidor).
export const tiposSesion: Record<string, string> = {
  sociales: "Sociales (bodas, XV, bautizos)", retrato: "Retrato", familia: "Familia", pareja: "Pareja y preboda", maternidad: "Maternidad y bebés",
  eventos: "Eventos", corporativo: "Corporativo", publicidad: "Publicidad", producto: "Producto", moda: "Moda", inmobiliaria: "Inmobiliaria y arquitectura", gastronomia: "Gastronomía",
};
