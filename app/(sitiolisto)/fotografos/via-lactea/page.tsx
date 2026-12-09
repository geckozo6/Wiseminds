import type { Metadata } from "next";
import PaginaGuia from "@/components/fx/PaginaGuia";
import { ViaLactea } from "@/components/fx/Cielo";
import { fx } from "@/lib/fotografos";
import { ciudades } from "@/lib/horaDorada";

const description = "Cuándo fotografiar la Vía Láctea en México: las noches del próximo mes con el núcleo visible y sin luna, con horario y altura, para tu ciudad.";
const preguntas = [
  ["¿Cuándo se ve la Vía Láctea en México?", "El núcleo (la parte más brillante) se ve de febrero a octubre. Al principio de la temporada sale en la madrugada; en verano ya está alto desde que oscurece. De noviembre a enero se oculta con el sol."],
  ["¿Qué necesito?", "Cielo oscuro (lejos de la ciudad), sin luna y sin nubes. Cámara en tripié, lente gran angular luminoso, exposiciones de 15 a 25 segundos e ISO alto. La tabla te dice las noches y horas sin luna."],
  ["¿Por qué importa la luna?", "Una luna de más de 30-40% ilumina el cielo y apaga las estrellas débiles. Las mejores noches son cerca de la luna nueva, o las horas antes de que salga la luna o después de que se meta."],
] as const;
export const metadata: Metadata = {
  title: { absolute: `Cuándo fotografiar la Vía Láctea en México | ${fx.name}` }, description,
  alternates: { canonical: "/fotografos/via-lactea/" }, openGraph: { title: "Cuándo fotografiar la Vía Láctea", description },
};

export default function Page() {
  return (
    <PaginaGuia actual="/fotografos/via-lactea/" ruta={[{ href: "/fotografos/guias/", nombre: "Guías" }, { nombre: "Vía Láctea" }]}
      eyebrow="Herramienta · Cielo" titulo={<>Cuándo fotografiar <em>la Vía Láctea</em></>}
      lead="Las noches de los próximos 30 días en que el núcleo de la Vía Láctea está arriba, sin luna y con el cielo oscuro, con el horario para tu ciudad.">
      <ViaLactea inicial={ciudades[0]} />
      <section className="fx-hd-info" aria-label="Preguntas frecuentes">
        {preguntas.map(([q, a]) => <div key={q}><h2>{q}</h2><p>{a}</p></div>)}
      </section>
    </PaginaGuia>
  );
}
