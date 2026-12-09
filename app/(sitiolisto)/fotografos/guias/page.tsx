import type { Metadata } from "next";
import Link from "next/link";
import PaginaGuia, { recursos } from "@/components/fx/PaginaGuia";
import SugerirGuia from "@/components/fx/SugerirGuia";
import { fx } from "@/lib/fotografos";

const description = "Guías y herramientas para salir a fotografiar en México: hora dorada, fase lunar, Vía Láctea, calendario de temporadas, lugares, permisos y drones.";
export const metadata: Metadata = {
  title: { absolute: `Guías para fotógrafos en México | ${fx.name}` }, description,
  alternates: { canonical: "/fotografos/guias/" }, openGraph: { title: "Guías para fotógrafos en México", description },
};

export default function Page() {
  return (
    <PaginaGuia actual="/fotografos/guias/" ruta={[{ nombre: "Guías" }]} eyebrow="Guías · Antes de salir"
      titulo={<>Todo lo que revisas <em>antes de salir</em> a fotografiar</>}
      lead="Herramientas y guías para planear una salida o una sesión en México: la luz, el cielo, la temporada, el lugar y los permisos.">
      <ul className="fx-guias-grid">
        {recursos.map((r) => <li key={r.href}><Link href={r.href}><em>{r.tipo}</em><strong>{r.nombre}</strong><span>{r.desc}</span></Link></li>)}
      </ul>
      <section className="fx-seccion" id="sugerir">
        <h2 className="fx-h3">¿Qué guía te falta?</h2>
        <p className="fx-muted">Sugiere un tema. Si sabes del tema, también puedes armar el borrador: lo revisamos, lo verificamos y sale con tu crédito.</p>
        <SugerirGuia />
      </section>
    </PaginaGuia>
  );
}
