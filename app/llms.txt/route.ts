import { money, planSalud, servicios, site } from "@/lib/site";
import { answerMd, faqGroups, faqs } from "@/lib/faqs";
import { directorio } from "@/lib/directorio";

// /llms.txt: resumen para agentes de IA (llmstxt.org), con los mismos datos que las páginas.
export const dynamic = "force-static";

export function GET() {
  const text = `# ${site.name}

> ${site.description}

## Plan para profesionales de la salud

- Configuración inicial: ${money(planSalud.setup)}
- Suscripción: ${money(planSalud.monthly)} al mes
- Incluye:
${planSalud.includes.map((i) => `  - ${i}`).join("\n")}

## Otros servicios

${servicios.filter((s) => s.publicar).map((s) => `- ${s.name}: ${s.summary} (${s.price ? money(s.price) : "se cotiza"})`).join("\n")}

## Contacto

- Correo: ${site.email}
- Teléfono: ${site.phone}
${site.profiles.map((p) => `- ${p.name}: ${p.url}`).join("\n")}

## Directorio

${directorio.map((f) => `- ${f.name}, ${f.specialty} (${f.city}): ${f.url}`).join("\n")}

## Preguntas frecuentes

${faqGroups
  .map((g) => `### ${g}\n\n${faqs.filter((f) => f.group === g).map((f) => `**${f.q}**\n\n${answerMd(f.a)}`).join("\n\n")}`)
  .join("\n\n")}

## Páginas

- [Inicio](${site.url}/)
- [Preguntas frecuentes](${site.url}/preguntas-frecuentes/)
- [Directorio](${site.url}/directorio/)
- [Aviso de privacidad](${site.url}/aviso-de-privacidad/)
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
