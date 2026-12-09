import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { fx } from "@/lib/fotografos";
import { ciudades } from "@/lib/horaDorada";
import { ciudadesLugares, sesiones } from "@/lib/guias";
import { calendario, recursos } from "@/components/fx/PaginaGuia";
import { ediciones } from "@/lib/ganadores";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${site.url}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${site.url}/preguntas-frecuentes/`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${site.url}/aviso-de-privacidad/`, priority: 0.2 },
    // Guías y herramientas (solo cuando Hora Dorada se abre a Google).
    ...(fx.indexar ? [
      { url: `${site.url}/fotografos/`, changeFrequency: "weekly" as const, priority: 0.9 },
      { url: `${site.url}/fotografos/comunidad/`, changeFrequency: "weekly" as const, priority: 0.6 },
      { url: `${site.url}/fotografos/empezar/`, changeFrequency: "monthly" as const, priority: 0.5 },
      { url: `${site.url}/fotografos/hora-dorada/`, changeFrequency: "daily" as const, priority: 0.8 },
      ...ciudades.map((c) => ({ url: `${site.url}/fotografos/hora-dorada/${c.slug}/`, changeFrequency: "daily" as const, priority: 0.6 })),
      { url: `${site.url}/fotografos/guias/`, changeFrequency: "weekly" as const, priority: 0.7 },
      ...calendario.map((r) => ({ url: `${site.url}${r.href}`, changeFrequency: "weekly" as const, priority: 0.7 })),
      ...ediciones.map((c) => ({ url: `${site.url}/fotografos/ganadores/${c.id}/`, lastModified: c.verificado ?? c.anunciado, changeFrequency: "yearly" as const, priority: 0.5 })),
      ...recursos.filter((r) => r.href !== "/fotografos/hora-dorada/").map((r) => ({ url: `${site.url}${r.href}`, changeFrequency: "weekly" as const, priority: 0.7 })),
      ...ciudadesLugares.map((c) => ({ url: `${site.url}/fotografos/lugares-para-fotos/${c.slug}/`, changeFrequency: "weekly" as const, priority: 0.6 })),
      ...sesiones.map((x) => ({ url: `${site.url}/fotografos/lugares-para-sesion-de-fotos/${x.slug}/`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ] : []),
  ];
}
