import { fx } from "@/lib/fotografos";
import { recursos } from "@/components/fx/PaginaGuia";
import conv from "@/lib/convocatorias.json";
import gana from "@/lib/ganadores.json";

// /llms.txt de horadorada.mx: resumen para agentes de IA (llmstxt.org). Sólo con fx.indexar; si no, queda en blanco.
export const dynamic = "force-static";

export function GET() {
  const text = fx.indexar ? horaDorada().trimStart() : `# ${fx.name}\n`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

// Hora Dorada en texto plano: qué es, sus páginas y los datos que cambian cada semana (convocatorias y ganadores).
function horaDorada() {
  const u = fx.url;
  const abiertas = (conv.convocatorias as { nombre: string; organiza: string; cierre: string; alcance: string; liga: string }[])
    .filter((c) => c.cierre >= conv.revisado).sort((a, b) => a.cierre.localeCompare(b.cierre));
  const mx = gana.concursos.flatMap((c) => c.ganadores.filter((g) => (g as { mexicano?: boolean }).mexicano).map((g) => `- ${g.nombre}: ${g.premio}, ${c.concurso} ${c.edicion}`));
  return `
# ${fx.name}: comunidad de fotógrafos en México

> ${fx.descripcion}

- [Inicio de ${fx.name}](${u}/)
- [Mapa de spots para fotografiar](${u}/spots/): lugares de todo México compartidos por fotógrafos, con fotos reales, mejor luz, acceso y cómo llegar. Cada spot tiene su ficha en ${u}/spots/<nombre>/ y hay índice en ${u}/sitemap-spots.xml
- [Comunidad](${u}/comunidad/): fotógrafos que comparten spots y fotos.
- [Guías](${u}/guias/)
${recursos.map((r) => `- [${r.nombre}](${u}${r.href}): ${r.desc}`).join("\n")}

### Escena (se revisa cada lunes contra fuentes oficiales; última revisión ${conv.revisado})

- [Qué fotografiar en México cada mes](${u}/calendario-fotografico/): fiestas, temporadas de naturaleza y eventos del cielo, mes por mes.
- [Concursos y convocatorias abiertas](${u}/convocatorias/)
- [Ganadores de concursos de fotografía](${u}/ganadores/), con los mexicanos premiados primero.

Convocatorias abiertas:
${abiertas.map((c) => `- ${c.nombre} (${c.organiza}). Cierra el ${c.cierre}. ${c.alcance === "mexico" ? "México" : "Internacional"}. Bases: ${c.liga}`).join("\n")}

Mexicanos premiados recientemente:
${mx.join("\n")}
`;
}
