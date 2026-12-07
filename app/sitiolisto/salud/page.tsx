import type { Metadata } from "next";
import Cuestionario from "@/components/tsl/Cuestionario";

export const metadata: Metadata = { title: "Tu sitio para profesionales de la salud" };

export default function Salud() {
  return (
    <section className="sl-section sl-form-page">
      <div className="sl-wrap">
        <p className="sl-kicker">Salud</p>
        <h1 className="sl-h2">Configura tu sitio</h1>
        <p className="sl-lead sl-narrow">
          Responde con calma; puedes dejarlo y volver, se guarda en este navegador. A la derecha ves tu página con tus datos.
        </p>
        <Cuestionario />
      </div>
    </section>
  );
}
