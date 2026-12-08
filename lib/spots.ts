// Spots: lugares para fotografiar que comparte la comunidad (y los espacios en renta, que salen en el mismo mapa).
export type Spot = {
  id: number; slug: string; nombre: string; estado: string; lat: number | null; lng: number | null;
  ciudad: string; entidad: string; categoria: string; luz: string; acceso: string; costo: string; descripcion: string;
  mini?: string; fotos?: number | SpotFoto[]; autor?: { nombre: string; url: string }; motivo?: string; borrarPedido?: boolean | string | null; borrarMotivo?: string; anonimo?: boolean;
};
export type SpotFoto = { id: number; url: string; mini: string; ancho: number; alto: number; estado: string; autor: { nombre: string; url: string } };

export const entidades = ["Aguascalientes", "Baja California", "Baja California Sur", "Campeche", "Chiapas", "Chihuahua", "Ciudad de México", "Coahuila", "Colima", "Durango", "Estado de México", "Guanajuato", "Guerrero", "Hidalgo", "Jalisco", "Michoacán", "Morelos", "Nayarit", "Nuevo León", "Oaxaca", "Puebla", "Querétaro", "Quintana Roo", "San Luis Potosí", "Sinaloa", "Sonora", "Tabasco", "Tamaulipas", "Tlaxcala", "Veracruz", "Yucatán", "Zacatecas"];
export const categorias: Record<string, string> = { urbano: "Urbano", naturaleza: "Naturaleza", arte: "Murales y arte", arquitectura: "Arquitectura", playa: "Playa y agua", mirador: "Mirador", pueblo: "Pueblo", otro: "Otro" };
export const luces: Record<string, string> = { amanecer: "Amanecer", manana: "Mañana", tarde: "Tarde", atardecer: "Atardecer", noche: "Noche", todo: "Cualquier hora" };
export const accesos: Record<string, string> = { libre: "Acceso libre", entrada: "Cobran entrada", permiso: "Hay que pedir permiso" };

export const errSpot: Record<string, string> = {
  nombre: "Ponle un nombre al spot.", ubicacion: "Marca el spot en el mapa (dentro de México).", faltan: "Elige estado, tipo de lugar y acceso.",
  descripcion: "Cuéntanos un poco más (mínimo 40 caracteres): qué se fotografía, cómo llegar, tips.", fotos: "Sube al menos una foto tuya del lugar.",
  derechos: "Confirma que las fotos son tuyas.", duplicado: "Ya hay un spot casi en el mismo punto.", tipo: "Solo fotos JPG, PNG o WebP.",
  limite: "Demasiados intentos seguidos. Espera unos minutos.", liga: "No pudimos leer esa liga. Marca el punto en el mapa.", fuera: "Esa liga apunta fuera de México.",
  maximo: "Ya subiste el máximo de 6 fotos a este spot.", sesion: "Tu sesión se cerró. Vuelve a entrar.",
};

export const comoLlegar = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
