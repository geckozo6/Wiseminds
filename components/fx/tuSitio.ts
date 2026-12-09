// Arma «su sitio» con lo que la persona ya compartió en la comunidad: sus fotos (agrupadas por spot), su nombre,
// ciudad y bio. Sirve para la vista previa del panel y para verlo en grande en /fotografos/ejemplo/?mio=1.
import type { Datos } from "./PerfilPublico";
import { tiposSesion } from "@/lib/spots";

type FotoMia = { id: number; spotId: number; url: string; mini: string; ancho: number; alto: number; estado: string; spot: string; slug: string };
type SpotMio = { id: number; slug: string; nombre: string; estado: string };
export type Mio = { datos: Datos; fotos: number; spots: number; vistas: number; quieren: number; fueron: number };

const json = (u: string) => fetch(u, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

export async function cargarMio(): Promise<Mio | null> {
  const [mis, perfil, todos] = await Promise.all([json("/api/mis-spots.php"), json("/api/mi-perfil.php"), json("/api/spots.php")]);
  if (!mis || !perfil) return null;
  const fotos: FotoMia[] = (mis.fotos ?? []).filter((f: FotoMia) => f.estado !== "rechazada" && f.ancho > 0);
  // Un álbum por spot, en el orden en que aparecen sus fotos.
  const albumes = [...new Map(fotos.map((f) => [f.spotId, { id: f.spotId, nombre: f.spot }])).values()];
  // Lo que ha pasado con sus spots publicados en los últimos 30 días.
  const mios = new Set((mis.spots ?? []).filter((s: SpotMio) => s.estado === "publicado").map((s: SpotMio) => s.slug));
  const pub = ((todos?.spots ?? []) as { slug: string; vistas?: number; quiero?: number; fui?: number }[]).filter((s) => mios.has(s.slug));
  const suma = (k: "vistas" | "quiero" | "fui") => pub.reduce((t, s) => t + (s[k] ?? 0), 0);
  const sesiones = (perfil.sesiones ?? []).map((k: string) => tiposSesion[k]).filter(Boolean).slice(0, 2).join(" y ");
  return {
    fotos: fotos.length, spots: mios.size, vistas: suma("vistas"), quieren: suma("quiero"), fueron: suma("fui"),
    datos: {
      vistaPrevia: false,
      perfil: {
        nombre: perfil.nombre || "Tu nombre", slug: perfil.slug || "tu-nombre", especialidad: sesiones || "Fotografía", ciudad: perfil.ciudad || "",
        frase: perfil.bio || "", descripcion: "", precio: "", anticipo: "", instagram: "", whatsapp: "", venta: "no", plantilla: "noche",
      },
      albumes: albumes.length > 1 ? albumes : [],
      fotos: fotos.map((f, i) => ({ id: f.id, album: f.spotId, url: f.url, mini: f.mini, portada: i === 0, ancho: f.ancho, alto: f.alto })),
    },
  };
}
