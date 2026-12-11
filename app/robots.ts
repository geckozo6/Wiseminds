import type { MetadataRoute } from "next";
import { fx } from "@/lib/fotografos";

export const dynamic = "force-static";

// Páginas técnicas que no deben aparecer en buscadores (por ahora ninguna).
const disallow: string[] = [];
// /admin/ no se bloquea: lleva noindex y así Google lo ve.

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
    // robots.txt de horadorada.mx. El sitemap de spots solo se anuncia cuando Hora Dorada se abre a Google (fx.indexar).
    sitemap: fx.indexar ? [`${fx.url}/sitemap.xml`, `${fx.url}/sitemap-spots.xml`] : `${fx.url}/sitemap.xml`,
  };
}
