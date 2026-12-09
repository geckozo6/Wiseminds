"use client";
// Línea del pie: cuándo es la hora dorada de hoy (o mañana) en la Ciudad de México. Calculado en el navegador.
import Link from "next/link";
import { useEffect, useState } from "react";
import { ciudades, hora, hoyEn, horasDelSol, mediodiaDe } from "@/lib/horaDorada";

export default function HoraDoradaHoy() {
  const [txt, setTxt] = useState<{ cuando: string; rango: string } | null>(null);
  useEffect(() => {
    const c = ciudades[0], tz = "America/Mexico_City", ahora = Date.now();
    const [y, m, d] = hoyEn(tz);
    for (let i = 0; i < 2; i++) {
      const s = horasDelSol(mediodiaDe(y, m, d + i, c.lng), c.lat, c.lng);
      if (!s) return;
      for (const [t, nombre] of [[s.doradaManana, "por la mañana"], [s.doradaTarde, "por la tarde"]] as const) {
        if (t.fin.valueOf() > ahora) {
          const ya = t.inicio.valueOf() <= ahora;
          setTxt({ cuando: ya ? "Ahora mismo es hora dorada" : `${i ? "Mañana" : "Hoy"} ${nombre}`, rango: `${hora(t.inicio, tz)} – ${hora(t.fin, tz)}` });
          return;
        }
      }
    }
  }, []);
  return (
    <Link href="/fotografos/hora-dorada/" className="fx-pie-hd">
      <span className="fx-pie-hd-et">Próxima hora dorada · Ciudad de México</span>
      <span className="fx-pie-hd-t">{txt ? <>{txt.cuando}, <em>{txt.rango}</em></> : <>Consulta la de <em>tu ciudad</em></>}</span>
      <span className="fx-pie-hd-cta">Ver la de tu ciudad →</span>
    </Link>
  );
}
