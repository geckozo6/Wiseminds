"use client";

import { useEffect, useState } from "react";

// En los formularios de complementos: si ya es miembro, que use el mismo correo para que todo quede en su cuenta.
export default function AvisoMiembro() {
  const [correo, setCorreo] = useState("");
  useEffect(() => {
    fetch("/api/yo.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.correo && setCorreo(j.correo)).catch(() => {});
  }, []);
  if (!correo) return null;
  return <p className="fx-nota-panel">Ya eres miembro con <b>{correo}</b>. Usa ese mismo correo en el formulario y esto se suma a tu cuenta: misma entrada, tu perfil y tus spots se quedan contigo.</p>;
}
