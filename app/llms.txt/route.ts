import { servicios, site } from "@/lib/site";
import { answerMd, faqGroups, faqs } from "@/lib/faqs";

// /llms.txt: resumen para agentes de IA (llmstxt.org), con los mismos datos que las páginas.
// Sitio Listo (/consultorio/, /legal/, /fotografos/) está en validación y no se incluye.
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
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
