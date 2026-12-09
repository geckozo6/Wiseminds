"use client";
// Bajo un ganador: la convocatoria abierta del mismo concurso y cuánto le queda. Si no hay una abierta, no muestra nada.
import Link from "next/link";
import datos from "@/lib/convocatorias.json";
import { useHoy } from "./Revision";

export default function SiguienteConvocatoria({ concurso }: { concurso: string }) {
  const hoy = useHoy(datos.revisado);
  const c = datos.convocatorias
    .filter((x) => x.cierre >= hoy && x.nombre.toLowerCase().startsWith(concurso.toLowerCase()))
    .sort((a, b) => a.cierre.localeCompare(b.cierre))[0];
  if (!c) return null;
  const d = Math.round((Date.parse(c.cierre) - Date.parse(hoy)) / 864e5);
  return (
    <Link href="/fotografos/convocatorias/" className="fx-gana-sigue">
      <b>{d <= 0 ? "Hoy" : d === 1 ? "Mañana" : `${d} días`}</b>
      <span>{d <= 1 ? "cierra la edición que sigue. Esta vez puedes ser tú →" : `para que cierre la edición que sigue. Esta vez puedes ser tú →`}</span>
    </Link>
  );
}
