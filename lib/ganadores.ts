// Ganadores de concursos de fotografía (datos en lib/ganadores.json, los actualiza el agente semanal).
// Nunca se borran ediciones: la más reciente de cada concurso va en la portada de Ganadores y las demás
// quedan como histórico, cada una con su página en /fotografos/ganadores/<id>/.
import datos from "./ganadores.json";

export type Ganador = { premio: string; nombre: string; pais: string; obra: string; nota?: string; liga?: string; mexicano?: boolean };
export type Edicion = { id: string; concurso: string; edicion: string; organiza: string; anunciado: string; agregado?: string; verificado?: string; liga: string; ganadores: Ganador[] };

export const revisado = datos.revisado;
export const ediciones = (datos.concursos as Edicion[]).slice().sort((a, b) => b.anunciado.localeCompare(a.anunciado));
// La más reciente de cada concurso.
export const vigentes = ediciones.filter((c, i) => ediciones.findIndex((x) => x.concurso === c.concurso) === i);
export const anteriores = ediciones.filter((c) => !vigentes.includes(c));
export const edicionPorId = (id: string) => ediciones.find((c) => c.id === id);
export const mexicanosDe = (lista: Edicion[]) => lista.flatMap((c) => c.ganadores.filter((g) => g.mexicano).map((g) => ({ ...g, c })));

export const mesAnio = (f: string) => new Date(f + "T12:00:00").toLocaleDateString("es-MX", { month: "long", year: "numeric" });
export const diaMes = (f: string) => new Date(f + "T12:00:00").toLocaleDateString("es-MX", { day: "numeric", month: "short" }).replace(".", "");
