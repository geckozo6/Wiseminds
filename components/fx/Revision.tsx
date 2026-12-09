"use client";
// Sello de frescura: cuándo se revisó por última vez. Se calcula en el navegador con la fecha de hoy,
// así que si el agente semanal deja de correr, el sello se pone ámbar y lo dice (no miente).
import { useEffect, useState } from "react";

const hoyMx = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" });
export const diasDesde = (f: string, hoy: string) => Math.max(0, Math.round((Date.parse(hoy) - Date.parse(f)) / 864e5));
export const fechaCorta = (f: string) => new Date(f + "T12:00:00").toLocaleDateString("es-MX", { day: "numeric", month: "short" }).replace(".", "");

export function useHoy(inicial: string) {
  const [hoy, setHoy] = useState(inicial);
  useEffect(() => setHoy(hoyMx()), []);
  return hoy;
}

export function haceDias(n: number) { return n === 0 ? "hoy" : n === 1 ? "ayer" : `hace ${n} días`; }

export default function Revision({ fecha }: { fecha: string }) {
  const hoy = useHoy(fecha);
  const n = diasDesde(fecha, hoy);
  return (
    <p className={`fx-revision${n > 8 ? " is-vieja" : ""}`}>
      <i aria-hidden="true" />
      <span>Revisado {haceDias(n)} <small>({fechaCorta(fecha)})</small></span>
      <span className="fx-muted">· Revisamos las fuentes oficiales cada lunes</span>
    </p>
  );
}
