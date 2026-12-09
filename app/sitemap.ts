import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { fx } from "@/lib/fotografos";
import { ciudades } from "@/lib/horaDorada";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${site.url}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${site.url}/preguntas-frecuentes/`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${site.url}/aviso-de-privacidad/`, priority: 0.2 },
    // Calculadora de hora dorada (solo cuando Hora Dorada se abre a Google).
    ...(fx.indexar ? [
      { url: `${site.url}/fotografos/hora-dorada/`, changeFrequency: "daily" as const, priority: 0.8 },
      ...ciudades.map((c) => ({ url: `${site.url}/fotografos/hora-dorada/${c.slug}/`, changeFrequency: "daily" as const, priority: 0.6 })),
    ] : []),
  ];
}
