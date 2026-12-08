"use client";

import { useEffect, useState } from "react";

// Prueba social del cierre con cifras reales: spots y estados siempre; personas solo cuando ya son
// suficientes para sumar (un «3 fotógrafos» resta más de lo que suma).
export default function Cifras() {
  const [c, setC] = useState<{ spots: number; estados: number; personas: number } | null>(null);
  useEffect(() => {
    Promise.all([
      fetch("/api/spots.php").then((r) => r.json()).catch(() => null),
      fetch("/api/directorio.php").then((r) => r.json()).catch(() => null),
    ]).then(([s, d]) => {
      const spots: { entidad?: string }[] = s?.spots ?? [];
      setC({ spots: spots.length, estados: new Set(spots.map((x) => x.entidad).filter(Boolean)).size, personas: d?.personas?.length ?? 0 });
    });
  }, []);
  if (!c || !c.spots) return <p className="fx-cifras-cierre">&nbsp;</p>;
  const partes = [`${c.spots} spots`, c.estados >= 5 ? `${c.estados} estados` : "", c.personas >= 10 ? `${c.personas} fotógrafos` : ""].filter(Boolean);
  return <p className="fx-cifras-cierre">{partes.join(" · ")}<span>, y contando.</span></p>;
}
