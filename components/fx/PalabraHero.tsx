"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { gancho, GANCHO_INICIAL } from "@/lib/ganchos";

// Lo que cambia en el texto del hero con cada foto. HeroFotos avisa con un evento; en el HTML llega «el lugar».
function useGancho() {
  const [k, setK] = useState(GANCHO_INICIAL);
  useEffect(() => {
    const oir = (e: Event) => setK((e as CustomEvent<string | undefined>).detail || GANCHO_INICIAL);
    addEventListener("fx-hero-gancho", oir);
    return () => removeEventListener("fx-hero-gancho", oir);
  }, []);
  return k;
}

// «Falta ___.» del título.
export default function PalabraHero() {
  const k = useGancho();
  return <em className="fx-hero-palabra" key={k}>Falta {gancho(k).palabra}.</em>;
}

// La liga a lo que el sitio resuelve para esa palabra, justo bajo el título.
export function LigaHero() {
  const k = useGancho();
  const g = gancho(k);
  return <Link href={g.href} className="fx-hero-gancho" key={k}><span>{g.liga}</span> <b aria-hidden="true">→</b></Link>;
}
