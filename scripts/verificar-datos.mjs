// Verifica que los datos de los dos sitios sean consistentes antes de publicar. Corre después de `npm run build`
// (lee out-wm/ de wiseminds.mx y out-hd/ de horadorada.mx). Si algo no cuadra, sale con error y no se publica.
// Referencia: los datos estructurados (JSON-LD) de la portada, que salen de lib/site.ts.

import fs from "node:fs";
import path from "node:path";

const errores = [];
let SITIO = "", OUT = "";
const falla = (msg) => errores.push(`[${SITIO}] ${msg}`);
const leer = (rel) => fs.readFileSync(path.join(OUT, rel), "utf8");

function paginas(dir = OUT) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return paginas(p);
    return e.name === "index.html" ? [path.relative(OUT, p)] : [];
  });
}

const decode = (s) =>
  s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
const plano = (h) => decode(h.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const sinEspacios = (s) => s.replace(/\s+/g, "");
const deMarkdown = (s) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*/g, "");

function analizar(rel) {
  const raw = leer(rel);
  const ld = [...raw.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
    try { return JSON.parse(m[1])["@graph"]; } catch { falla(`${rel}: JSON-LD inválido`); return []; }
  });
  // Lo marcado con data-ejemplo (precios de muestra) o data-externo (datos de terceros citados, como una cuota del INAH o un correo de la AFAC)
  // no cuenta como dato oficial; las opciones de un <select> tampoco son texto.
  const texto = plano(raw.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<select[\s\S]*?<\/select>/g, " ").replace(/<(\w+)[^>]*\bdata-(?:ejemplo|externo)\b[^>]*>[\s\S]*?<\/\1>/g, " "));
  return { raw, ld, texto };
}

// --- Wiseminds (out-wm): referencia, precios, contacto y preguntas frecuentes ---
SITIO = "wiseminds.mx"; OUT = "out-wm";
// --- Referencia ---
const portada = analizar("index.html");
const org = portada.ld.find((n) => Array.isArray(n["@type"]) && n["@type"].includes("Organization"));
if (!org) { console.error("No se encontró Organization en la portada."); process.exit(1); }
// Precios oficiales: las ofertas con precio de los datos estructurados de cualquier página
// (Wiseminds se cotiza; Sitio Listo publica sus precios por sector).
const ofertas = (n) => [...(n.makesOffer ?? []), ...(n.offers ?? [])];
const precios = [...new Set(paginas().flatMap((rel) => analizar(rel).ld.flatMap(ofertas)).filter((o) => o.price).map((o) => Number(o.price)))];
const preciosPortada = ofertas(org).filter((o) => o.price).map((o) => Number(o.price));
const llms = leer("llms.txt");
const llmsTexto = deMarkdown(llms);
const fuentes = [...paginas().map((rel) => [rel, analizar(rel).texto]), ["llms.txt", llmsTexto]];

// 1. Precios y contacto oficiales visibles en la portada y en llms.txt.
for (const p of preciosPortada) {
  const visible = `$${p.toLocaleString("en-US")} MXN`;
  if (!portada.texto.includes(visible)) falla(`Portada: falta el precio "${visible}"`);
  if (!llms.includes(visible)) falla(`llms.txt: falta el precio "${visible}"`);
}
if (!org.email) falla("Falta el correo en lib/site.ts");
for (const [dato, valor] of Object.entries({ correo: org.email, teléfono: org.telephone })) {
  if (!valor) continue; // El teléfono es opcional mientras no haya uno real.
  if (!portada.texto.includes(valor)) falla(`Portada: falta ${dato} "${valor}"`);
  if (!llms.includes(valor)) falla(`llms.txt: falta ${dato} "${valor}"`);
}

// 2. Preguntas frecuentes: idénticas en su página, en el esquema, en la portada y en llms.txt.
const RUTA_FAQ = "preguntas-frecuentes/index.html";
const faqPagina = analizar(RUTA_FAQ);
const faqLd = faqPagina.ld.find((n) => n["@type"] === "FAQPage");
if (!faqLd) falla("/preguntas-frecuentes/: falta FAQPage");
const preguntas = (faqLd?.mainEntity ?? []).map((q) => ({ q: q.name, a: plano(q.acceptedAnswer.text) }));
for (const { q, a } of preguntas) {
  if (!faqPagina.texto.includes(q)) falla(`Pregunta no visible en su página: ${q}`);
  if (!faqPagina.texto.includes(a)) falla(`Respuesta distinta entre esquema y página: ${q}`);
  if (!llmsTexto.includes(q) || !sinEspacios(llmsTexto).includes(sinEspacios(a))) falla(`llms.txt no coincide en: ${q}`);
}
const enPortada = [...portada.raw.matchAll(/<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)].map((m) => ({ q: plano(m[1]), a: plano(m[2]) }));
for (const { q, a } of enPortada) {
  const ref = preguntas.find((p) => p.q === q);
  if (!ref) falla(`Pregunta de la portada que no está en /preguntas-frecuentes/: ${q}`);
  else if (ref.a !== a) falla(`Respuesta distinta en portada y página de preguntas: ${q}`);
}
if (!portada.raw.includes('href="/preguntas-frecuentes/"')) falla("Portada: falta el enlace a /preguntas-frecuentes/");
for (const rel of paginas()) {
  if (rel !== RUTA_FAQ && analizar(rel).ld.some((n) => n["@type"] === "FAQPage")) falla(`${rel}: tiene FAQPage (solo va en /preguntas-frecuentes/)`);
}

const fuentesWm = fuentes;
let total = fuentes.length;
revisarComun(fuentes, String(org.email), (org.telephone ?? ""), precios);

// --- Hora Dorada (out-hd): reglas comunes con su propio correo; sin precios oficiales propios (los de muestra van con data-ejemplo) ---
SITIO = "horadorada.mx"; OUT = "out-hd";
const correoHd = (fs.readFileSync("lib/fotografos.ts", "utf8").match(/correo:\s*"([^"]+)"/) ?? [])[1];
if (!correoHd) falla("Falta fx.correo en lib/fotografos.ts");
const preciosHd = [...new Set(paginas().flatMap((rel) => analizar(rel).ld.flatMap(ofertas)).filter((o) => o.price).map((o) => Number(o.price)))];
const fuentesHd = [...paginas().map((rel) => [rel, analizar(rel).texto]), ["llms.txt", deMarkdown(leer("llms.txt"))]];
total += fuentesHd.length;
revisarComun(fuentesHd, String(correoHd), "", [...precios, ...preciosHd]);

function revisarComun(fuentes, correoOk, telefono, precios) {
// 0. Datos pendientes: no se publica nada con "[PENDIENTE…]" o "[CONFIRMAR…]".
for (const [rel, texto] of fuentes) {
  for (const m of texto.matchAll(/\[(PENDIENTE|CONFIRMAR)[^\]]*\]/g)) falla(`${rel}: dato pendiente → ${m[0]}`);
}

// 3. Reglas en todas las páginas y llms.txt.
const telefonoOk = telefono.replace(/\D/g, "");
for (const [rel, texto] of fuentes) {
  // Precios siempre con MXN y solo los oficiales.
  for (const m of texto.matchAll(/\$\s?(\d[\d,]*)(?!\d)(\s?MXN)?/g)) {
    if (!m[2]) falla(`${rel}: precio sin "MXN" → "${m[0]}"`);
    else if (!precios.includes(Number(m[1].replace(/,/g, "")))) falla(`${rel}: precio que no es oficial → "${m[0]}"`);
  }
  // Solo el correo oficial.
  for (const m of texto.matchAll(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g)) {
    if (m[0].toLowerCase() !== correoOk.toLowerCase()) falla(`${rel}: correo que no es oficial → "${m[0]}"`);
  }
  // Solo el teléfono oficial.
  for (const m of texto.matchAll(/(?<![\w/])\+?\d[\d .-]{6,}\d(?![\w/])/g)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(m[0].trim())) continue; // Fecha (2027-01-05), no teléfono.
    const dig = m[0].replace(/\D/g, "");
    if (dig.length < 8 || dig.length > 13) continue;
    if (!telefonoOk || !(dig === telefonoOk || telefonoOk.endsWith(dig))) falla(`${rel}: teléfono que no es oficial → "${m[0].trim()}"`);
  }
  // Reglas del negocio: la suscripción siempre se presenta como mensual y nada "gratis".
  for (const m of texto.matchAll(/[^.]{0,40}(gratuit|gratis|sin costo)[^.]{0,30}/gi)) falla(`${rel}: menciona algo gratuito → "${m[0].trim()}"`);
}

// 4. Enlaces internos y sitemap.
// Las rutas curadas las sirve PHP desde la base (.htaccess → api/pagina-ruta-curada.php): valen las de la semilla.
const rutasPhp = new Set(JSON.parse(fs.readFileSync("public/api/semilla/rutas-curadas.json", "utf8")).map((r) => `/rutas/${r.slug}/`));
for (const rel of paginas()) {
  for (const m of leer(rel).matchAll(/<a[^>]+href="(\/[^"#?]*)/g)) {
    const ruta = decodeURI(m[1]);
    if (ruta.startsWith("//")) continue;
    if (rutasPhp.has(ruta)) continue;
    const destino = path.join(OUT, ruta);
    const existe = path.extname(ruta) ? fs.existsSync(destino) : fs.existsSync(path.join(destino, "index.html"));
    if (!existe) falla(`${rel}: enlace a una página que no existe → ${m[1]}`);
  }
}
const sitemap = leer("sitemap.xml");
for (const m of sitemap.matchAll(/<loc>https?:\/\/[^/]+\/(.*?)<\/loc>/g)) {
  if (!fs.existsSync(path.join(OUT, m[1], "index.html"))) falla(`sitemap.xml apunta a una página que no existe: /${m[1]}`);
}

}

// Subir fotos: todo componente que suba imágenes debe dejar arrastrar y soltar (ZonaArchivos u onDrop) y encuadrar
// (Encuadre / enfoque). Si una foto de verdad no necesita encuadre (p. ej. galería que se ve completa), el archivo lo dice
// con un comentario «sin-encuadre: motivo». Así nada nuevo se publica con solo un botón de «Subir foto».
// Pendientes conocidos (se van quitando de esta lista conforme se arreglan; no agregar nuevos):
const FOTOS_PENDIENTES = new Set(["components/admin/GuiasBo.tsx", "components/fx/GuiasEditable.tsx", "components/fx/PerfilPublico.tsx", "components/fx/Panel.tsx"]);
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const recorrer = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? recorrer(path.join(d, x.name)) : /\.tsx$/.test(x.name) ? [path.join(d, x.name)] : []));
for (const archivo of [...recorrer(path.join(RAIZ, "components")), ...recorrer(path.join(RAIZ, "app"))]) {
  const rel = path.relative(RAIZ, archivo), src = fs.readFileSync(archivo, "utf8");
  const sube = /accept="image\//.test(src);
  if (!sube || rel === "components/fx/ZonaArchivos.tsx" || FOTOS_PENDIENTES.has(rel)) continue;
  if (!/ZonaArchivos|onDrop/.test(src)) falla(`${rel}: sube fotos sin arrastrar y soltar (usa ZonaArchivos)`);
  if (!/Encuadre|enfoque|sin-encuadre:/.test(src)) falla(`${rel}: sube fotos sin encuadre (usa Encuadre, o explica con «sin-encuadre: motivo»)`);
}

// Estilo unificado (docs/PRINCIPIOS.md §3): los componentes usan colores por variable (--sl-*, --fx-*), no escritos a mano.
// Excepciones: archivos que dibujan en canvas/SVG/mapa, marcas de redes y el theme-color del layout.
const COLOR_PERMITIDO = new Set(["app/layout.tsx", "app/layout.wm.tsx", "components/admin/VistasBo.tsx", "components/admin/MaterialEstudio.tsx", "components/fx/Mapa.tsx",
  "components/fx/Encuadre.tsx", "components/fx/Camara.tsx", "components/fx/Logo.tsx", "components/fx/Cielo.tsx", "components/fx/Compartir.tsx",
  "components/fx/ImgEncuadre.tsx", "components/sl/Preview.tsx"]);
for (const archivo of [...recorrer(path.join(RAIZ, "components")), ...recorrer(path.join(RAIZ, "app"))]) {
  const rel = path.relative(RAIZ, archivo);
  if (COLOR_PERMITIDO.has(rel)) continue;
  const m = fs.readFileSync(archivo, "utf8").match(/["'`(\s:]#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\b/);
  if (m) falla(`${rel}: color escrito a mano (${m[0].trim()}); usa una variable de estilo (docs/PRINCIPIOS.md §3)`);
}
if (!fs.existsSync(path.join(RAIZ, "docs/PRINCIPIOS.md"))) falla("Falta docs/PRINCIPIOS.md: es la base de lo que se construye.");

if (errores.length) {
  console.error(`✗ ${errores.length} inconsistencia(s):\n- ${errores.join("\n- ")}`);
  if (process.env.GITHUB_ACTIONS) for (const e of errores) console.log(`::error title=Verificación de datos::${e}`);
  process.exit(1);
}
console.log(`✓ Datos consistentes en los dos sitios: ${preguntas.length} preguntas (${enPortada.length} en portada), ${total} fuentes revisadas.`);
