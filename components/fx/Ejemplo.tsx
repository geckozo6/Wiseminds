"use client";
// Sitio de ejemplo. Con ?mio=1 y sesión abierta, lo arma con las fotos y datos de la persona (lo que ya compartió).
import { useEffect, useState } from "react";
import PerfilPublico, { type Datos } from "./PerfilPublico";
import { cargarMio } from "./tuSitio";

export default function Ejemplo({ demo }: { demo: Datos }) {
  const [mio, setMio] = useState<Datos | null | undefined>(null);
  useEffect(() => {
    if (new URLSearchParams(location.search).get("mio") !== "1") return;
    setMio(undefined);
    cargarMio().then((m) => setMio(m && m.fotos > 0 ? m.datos : null));
  }, []);
  if (mio === undefined) return <p className="fx-wrap fx-muted fx-pad">Armando tu sitio…</p>;
  return mio ? <PerfilPublico key="mio" demo={mio} mio /> : <PerfilPublico key="demo" demo={demo} />;
}
