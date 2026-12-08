import type { Metadata } from "next";
import PerfilPublico, { type Datos } from "@/components/fx/PerfilPublico";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = {
  title: { absolute: `Sitio de ejemplo · ${fx.name}` },
  description: "Así se ve un sitio de fotógrafo hecho con Hora Dorada. Cambia entre los 5 diseños.",
};

// Fotógrafa ficticia con fotos de muestra del sitio: sirve para que alguien vea el resultado antes de armar el suyo.
const f = (id: number, archivo: string, ancho: number, alto: number, album: number | null, portada = false) =>
  ({ id, album, url: `/img/fotografos/${archivo}`, mini: `/img/fotografos/${archivo}`, portada, ancho, alto });
const demo: Datos = {
  vistaPrevia: false,
  perfil: {
    nombre: "Mariana Ríos", slug: "ejemplo", especialidad: "Paisaje y retrato", ciudad: "Querétaro",
    frase: "Fotos de lugares que todavía no conoces y de la gente que los vuelve tuyos.",
    descripcion: "Fotógrafa de ejemplo. Así se vería tu presentación: quién eres, qué fotografías y cómo trabajas. Aquí van tus paquetes, tu forma de trabajar y lo que incluye cada sesión.",
    precio: "2800", anticipo: "30%", instagram: "", whatsapp: "", venta: "no", plantilla: "noche",
  },
  albumes: [{ id: 1, nombre: "Paisaje" }, { id: 2, nombre: "Ciudad" }],
  fotos: [
    f(1, "hero-bernal.webp", 1920, 1080, 1, true),
    f(2, "playa.webp", 900, 1125, 1),
    f(3, "hero-calixtlahuaca.webp", 1500, 1200, 1),
    f(4, "iglesia.webp", 900, 1125, 2),
    f(5, "hero-reforma.webp", 1500, 1071, 2),
    f(6, "mural-1.webp", 592, 658, 2),
    f(7, "hero-reloj-floral.webp", 1500, 1200, 1),
    f(8, "cdmx-noche.webp", 592, 660, 2),
    f(9, "bernal-ig.webp", 592, 658, 1),
    f(10, "mural-2.webp", 592, 658, 2),
  ],
};

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <main id="contenido"><PerfilPublico demo={demo} /></main>
    </div>
  );
}
