import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${site.url}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${site.url}/preguntas-frecuentes/`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${site.url}/directorio/`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${site.url}/aviso-de-privacidad/`, priority: 0.2 },
  ];
}
