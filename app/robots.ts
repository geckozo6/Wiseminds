import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { fx } from "@/lib/fotografos";

export const dynamic = "force-static";

// Páginas técnicas que no deben aparecer en buscadores (por ahora ninguna).
const disallow: string[] = [];
// /sitiolisto/ está en validación: no se bloquea aquí para que Google vea su "noindex".

// Rastreadores de IA y buscadores con nombre propio. Se listan explícitamente para dejar claro que
// pueden leer el sitio; un bot con su propia regla ignora la general, por eso cada uno repite el disallow.
const aiBots = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: aiBots, allow: "/", disallow },
    ],
    // El sitemap de spots solo se anuncia cuando Hora Dorada se abre a Google (fx.indexar).
    sitemap: fx.indexar ? [`${site.url}/sitemap.xml`, `${site.url}/sitemap-spots.xml`] : `${site.url}/sitemap.xml`,
  };
}
