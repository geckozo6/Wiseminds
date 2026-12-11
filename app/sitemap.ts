import type { MetadataRoute } from "next";
import { fx } from "@/lib/fotografos";
import { ciudades } from "@/lib/horaDorada";
import { ciudadesLugares, sesiones } from "@/lib/guias";
import { calendario, recursos } from "@/components/fx/PaginaGuia";
import { ediciones } from "@/lib/ganadores";

export const dynamic = "force-static";

// Sitemap de horadorada.mx. Vacío mientras fx.indexar sea false (todo hecho pero apagado para Google).
// Los spots, rutas y miembros van en /sitemap-spots.xml (lo arma PHP con lo publicado).
export default function sitemap(): MetadataRoute.Sitemap {
  const u = fx.url;
  if (!fx.indexar) return [];
  return [
    { url: `${u}/`, changeFrequency: "weekly" as const, priority: 0.9 },
    { url: `${u}/comunidad/`, changeFrequency: "weekly" as const, priority: 0.6 },
    { url: `${u}/empezar/`, changeFrequency: "monthly" as const, priority: 0.5 },
    { url: `${u}/hora-dorada/`, changeFrequency: "daily" as const, priority: 0.8 },
    ...ciudades.map((c) => ({ url: `${u}/hora-dorada/${c.slug}/`, changeFrequency: "daily" as const, priority: 0.6 })),
    { url: `${u}/guias/`, changeFrequency: "weekly" as const, priority: 0.7 },
    ...calendario.map((r) => ({ url: `${u}${r.href}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...ediciones.map((c) => ({ url: `${u}/ganadores/${c.id}/`, lastModified: c.verificado ?? c.anunciado, changeFrequency: "yearly" as const, priority: 0.5 })),
    ...recursos.filter((r) => r.href !== "/hora-dorada/").map((r) => ({ url: `${u}${r.href}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...ciudadesLugares.map((c) => ({ url: `${u}/lugares-para-fotos/${c.slug}/`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...sesiones.map((x) => ({ url: `${u}/lugares-para-sesion-de-fotos/${x.slug}/`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ];
}
