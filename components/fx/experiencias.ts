// Tipos y ayudas de las experiencias (talleres, salidas fotográficas, workshops, cursos en línea).
export type FechaExp = { fecha: string; hora: string; inscritos: number; quedan: number };
export type Experiencia = {
  codigo: string; tipo: string; tipoTexto: string; titulo: string; descripcion: string; incluye: string; nivel: string; nivelTexto: string;
  modalidad: "presencial" | "en_linea"; lugar: string; ciudad: string; entidad: string; spot: string; duracion: string; precio: number; cupo: number;
  foto: string; encuadre?: string | null; fechas: FechaExp[]; quien: { nombre: string; slug: string; avatar: string };
  estado?: string; motivo?: string; publicada?: boolean;
};
export const TIPOS_EXP: Record<string, string> = { salida: "Salida fotográfica", taller: "Taller presencial", workshop: "Workshop", curso: "Curso en línea", otro: "Experiencia" };
export const pesos = (n: number) => (n ? `$${n.toLocaleString("es-MX")} MXN` : "Precio a consultar");
export const diaCorto = (f: string) => new Date(`${f}T12:00:00`).toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" });
export const diaLargo = (f: string) => new Date(`${f}T12:00:00`).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const donde = (e: Pick<Experiencia, "modalidad" | "ciudad" | "entidad" | "lugar">) =>
  e.modalidad === "en_linea" ? "En línea" : [e.ciudad, e.entidad].filter(Boolean).join(", ") || e.lugar;
