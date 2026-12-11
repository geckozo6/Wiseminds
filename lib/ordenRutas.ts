// Cómo se ordenan las rutas (mismo criterio en el back y en el sitio). «manual» = el orden que se acomoda en el back.
export type CriterioRutas = "manual" | "vistas" | "compartidas" | "fotos" | "recientes";
export const CRITERIOS: Record<CriterioRutas, string> = {
  manual: "Manual (como las acomodes)", vistas: "Más vistas (30 días)", compartidas: "Más compartidas", fotos: "Más fotos", recientes: "Más recientes",
};
export type ConNumeros = { orden?: number | null; v30?: number; compartidas?: number; fotos?: number; actualizado?: string };

export function ordenarRutas<T extends ConNumeros>(xs: T[], c: CriterioRutas): T[] {
  const o = (x: T) => (x.orden ?? 99999);
  const n: Record<Exclude<CriterioRutas, "manual" | "recientes">, (x: T) => number> = {
    vistas: (x) => x.v30 ?? 0, compartidas: (x) => x.compartidas ?? 0, fotos: (x) => x.fotos ?? 0,
  };
  return [...xs].sort((a, b) =>
    c === "manual" ? o(a) - o(b)
    : c === "recientes" ? (b.actualizado ?? "").localeCompare(a.actualizado ?? "") || o(a) - o(b)
    : n[c](b) - n[c](a) || o(a) - o(b));
}
