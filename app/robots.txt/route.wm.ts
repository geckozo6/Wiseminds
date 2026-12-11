import { site } from "@/lib/site";

// robots.txt de wiseminds.mx. Va como ruta (no robots.ts) porque Next sólo reconoce los archivos de metadatos con
// extensión normal, y los de Wiseminds llevan .wm (ver next.config.ts).
export const dynamic = "force-static";

// Rastreadores de IA y buscadores con nombre propio: se listan para dejar claro que pueden leer el sitio.
const aiBots = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended"];

export function GET() {
  const text = `User-Agent: *\nAllow: /\n\n${aiBots.map((b) => `User-Agent: ${b}`).join("\n")}\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
