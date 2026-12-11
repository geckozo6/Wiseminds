import type { Metadata } from "next";
import { type Datos } from "@/components/fx/PerfilPublico";
import Ejemplo from "@/components/fx/Ejemplo";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = {
  title: { absolute: `Sitio de ejemplo · ${fx.name}` },
  description: "Así se ve un sitio de fotógrafo hecho con Hora Dorada. Cambia entre los 5 diseños.",
};

// Fotógrafa ficticia con fotos de muestra (de Alberto Hernández, @albertohdezmx): sirve para que alguien vea el resultado antes de armar el suyo.
const f = (id: number, archivo: string, ancho: number, alto: number, album: number | null, portada = false) =>
  ({ id, album, url: `/img/fotografos/${archivo}`, mini: `/img/fotografos/${archivo}`, portada, ancho, alto });
const demo: Datos = {
  vistaPrevia: false,
  perfil: {
    nombre: "Mariana Ríos", slug: "ejemplo", especialidad: "Paisaje y retrato", ciudad: "Puerto Vallarta",
    frase: "Fotos de lugares que todavía no conoces y de la gente que los vuelve tuyos.",
    descripcion: "Fotógrafa de ejemplo. Así se vería tu presentación: quién eres, qué fotografías y cómo trabajas. Aquí van tus paquetes, tu forma de trabajar y lo que incluye cada sesión.",
    precio: "2800", anticipo: "30%", instagram: "", whatsapp: "", venta: "no", plantilla: "noche",
  },
  albumes: [{ id: 1, nombre: "Paisaje" }, { id: 2, nombre: "Ciudad" }],
  fotos: [
    f(1, "comunidad/muelle-los-muertos.webp", 1223, 1400, 1, true),
    f(2, "comunidad/laguna-chignahuapan.webp", 1050, 1400, 1),
    f(3, "comunidad/calixtlahuaca.webp", 1400, 1120, 1),
    f(4, "comunidad/tuliman-1.webp", 788, 1400, 1),
    f(5, "comunidad/santa-maria-regla.webp", 1050, 1400, 1),
    f(6, "comunidad/vallarta-cenital.webp", 869, 1400, 1),
    f(7, "comunidad/torres-satelite.webp", 1400, 1049, 2),
    f(8, "comunidad/castillo-chapultepec.webp", 1050, 1400, 2),
    f(9, "comunidad/cdmx-reforma.webp", 1400, 1120, 2),
    f(10, "comunidad/casa-brujas.webp", 1016, 1400, 2),
    f(11, "comunidad/santa-prisca-taxco.webp", 1021, 1400, 2),
    f(12, "comunidad/anahuacalli-1.webp", 1120, 1400, 2),
  ],
};

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <main id="contenido"><Ejemplo demo={demo} /></main>
    </div>
  );
}
