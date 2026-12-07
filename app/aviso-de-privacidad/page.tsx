import type { Metadata } from "next";
import { PENDIENTE } from "@/lib/site";

export const metadata: Metadata = { title: "Aviso de privacidad", alternates: { canonical: "/aviso-de-privacidad/" } };

export default function Aviso() {
  return (
    <section className="section page">
      <div className="wrap narrow">
        <h1 className="h2">Aviso de privacidad</h1>
        <p>{PENDIENTE("texto del aviso de privacidad (incluye medición con mapas de calor y grabación de sesiones)")}</p>
      </div>
    </section>
  );
}
