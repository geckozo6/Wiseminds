import { servicios, site } from "@/lib/site";
import { answerMd, faqGroups, faqs } from "@/lib/faqs";
import { fx } from "@/lib/fotografos";

// /llms.txt: resumen para agentes de IA (llmstxt.org), con los mismos datos que las páginas.
// Sitio Listo (/consultorio/, /legal/) está en validación y no se incluye. Hora Dorada (horadorada.mx) se menciona sola
// cuando se prende fx.indexar en lib/fotografos.ts (el mismo interruptor que Google y el sitemap).
export const dynamic = "force-static";

export function GET() {
  const text = `# ${site.name}

> ${site.description}

## Servicios

${servicios.map((s) => `- ${s.name}: ${s.summary}`).join("\n")}

## Contacto

- Correo: ${site.email}
${site.phone ? `- Teléfono: ${site.phone}\n` : ""}${site.profiles.map((p) => `- ${p.name}: ${p.url}`).join("\n")}

## Preguntas frecuentes

${faqGroups
  .map((g) => `### ${g}\n\n${faqs.filter((f) => f.group === g).map((f) => `**${f.q}**\n\n${answerMd(f.a)}`).join("\n\n")}`)
  .join("\n\n")}

## Páginas

- [Inicio](${site.url}/)
- [Preguntas frecuentes](${site.url}/preguntas-frecuentes/)
- [Aviso de privacidad](${site.url}/aviso-de-privacidad/)
${fx.indexar ? `\n## ${fx.name}\n\n- [${fx.name}: comunidad de fotógrafos en México](${fx.url}/)\n` : ""}`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

