"use client";

import { useEffect, useState } from "react";
import MisSpots from "./MisSpots";
import RegistroComunidad from "./RegistroComunidad";

// /fotografos/spots/agregar/: con sesión abre el formulario; sin sesión, el registro gratuito.
export default function AgregarPagina() {
  const [sesion, setSesion] = useState<boolean | null>(null);
  useEffect(() => { fetch("/api/yo.php", { credentials: "same-origin" }).then((r) => setSesion(r.ok)).catch(() => setSesion(false)); }, []);
  if (sesion === null) return <p className="fx-muted">Cargando…</p>;
  if (sesion) return <MisSpots abrirForm />;
  return (
    <div className="fx-acceso">
      <RegistroComunidad titulo="Crea tu cuenta para compartir spots" />
      <aside className="fx-acceso-info">
        <h2>Cómo funciona</h2>
        <ol className="fx-pasos-spot">
          <li><b>Te registras</b> con tu nombre y correo (o, si ya tienes cuenta, solo tu correo); te llega un enlace para entrar.</li>
          <li><b>Marcas el spot</b> en el mapa (o pegas la liga de Google Maps), con tips y tus fotos.</li>
          <li><b>Lo revisamos</b> y sale en el mapa con tu nombre. Te avisamos por correo.</li>
          <li><b>Después lo administras</b>: agregas más fotos, cambias su orden o las borras, cuando quieras.</li>
        </ol>
      </aside>
    </div>
  );
}
