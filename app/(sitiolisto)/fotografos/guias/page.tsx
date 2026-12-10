import CompartirPagina from "@/components/fx/CompartirPagina";
import type { Metadata } from "next";
import Link from "next/link";
import SugerirGuia from "@/components/fx/SugerirGuia";
import { Encabezado, Pie } from "@/components/fx/Marco";
import { fx } from "@/lib/fotografos";
import { ciudadesLugares, sesiones } from "@/lib/guias";

const description = "Guías para fotografiar México: lugares por ciudad y por tipo de sesión, hora dorada, luna y Vía Láctea, permisos, drones, rutas fotográficas, y pronto técnicas y maestros de la fotografía mexicana.";
export const metadata: Metadata = {
  title: { absolute: `Guías para fotografiar México | ${fx.name}` }, description,
  alternates: { canonical: "/fotografos/guias/" }, openGraph: { title: "Guías para fotografiar México", description, images: ["/img/guias/valparaiso-escalera.webp"] },
};

// Portada de Guías: las fotos mandan. Todas son de spots de la comunidad (Alberto Hernández).
const img = (f: string) => `/img/guias/${f}.webp`;
type Tarjeta = { href?: string; titulo: string; texto: string; foto: string; lugar: string; pronto?: boolean };

const rutas: Tarjeta[] = [
  { titulo: "Barragán y Goeritz", texto: "Las Torres de Satélite, Casa Gilardi, la Cuadra San Cristóbal y la Casa Estudio: qué se puede fotografiar en cada una, a qué hora y con qué permiso.", foto: "torres-satelite", lugar: "Torres de Satélite, Naucalpan", pronto: true },
  { titulo: "Arquitectura contemporánea en CDMX", texto: "Concreto, cristal y luz cenital: la Biblioteca Vasconcelos, el Anahuacalli, la Torre Insignia y más, en un día.", foto: "vasconcelos-2", lugar: "Biblioteca Vasconcelos, CDMX", pronto: true },
  { href: "/fotografos/rutas/centro-historico-cdmx/", titulo: "Palacios del Centro Histórico", texto: "Escaleras, patios y bóvedas del MUNAL, Bellas Artes y los palacios virreinales, con la ruta a pie y los horarios.", foto: "munal-escalera", lugar: "Museo Nacional de Arte, CDMX" },
];
const luz: Tarjeta[] = [
  { href: "/fotografos/hora-dorada/", titulo: "Hora dorada hoy", texto: "A qué hora es la hora dorada y la hora azul en tu ciudad, hoy y los próximos días.", foto: "carcamo-dolores", lugar: "Cárcamo de Dolores, CDMX" },
  { href: "/fotografos/fase-lunar/", titulo: "Fase lunar", texto: "Cómo está la luna, a qué hora sale y las próximas llenas y nuevas.", foto: "reloj-floral-zacatlan", lugar: "Reloj floral, Zacatlán" },
  { href: "/fotografos/via-lactea/", titulo: "Vía Láctea", texto: "Qué noches del mes se ve el núcleo sin luna, y a qué hora.", foto: "laguna-chignahuapan", lugar: "Laguna de Chignahuapan, Puebla" },
];
// Foto por ciudad (solo las que tienen una nuestra; las demás van como enlace).
const fotoCiudad: Record<string, [string, string]> = {
  "ciudad-de-mexico": ["bellas-artes-1", "Palacio de Bellas Artes"],
  "puerto-vallarta": ["muelle-los-muertos", "Muelle de Playa Los Muertos"],
  guanajuato: ["basilica-guanajuato", "Basílica de Guanajuato"],
  zacatlan: ["reloj-floral-zacatlan", "Reloj floral"],
  toluca: ["kiosco-toluca", "Plaza González Arratia"],
  guadalajara: ["puente-matute-remus", "Puente Matute Remus"],
  oaxaca: ["teatro-macedonio", "Teatro Macedonio Alcalá"],
};
const fotoSesion: Record<string, [string, string]> = {
  "xv-anos": ["castillo-chapultepec", "Castillo de Chapultepec"],
  preboda: ["santa-maria-regla", "Ex Hacienda de Santa María Regla"],
  boda: ["ex-convento-churubusco", "Ex Convento de Churubusco"],
  familia: ["anahuacalli-1", "Museo Anahuacalli"],
  retrato: ["casa-wabi-1", "Casa Wabi, Oaxaca"],
};
const antes: Tarjeta[] = [
  { href: "/fotografos/guias/permisos-para-fotografiar/", titulo: "Permisos para fotografiar", texto: "INAH, museos, parques y calles: cuándo se pide permiso, a quién y cuánto cuesta.", foto: "munal-patio", lugar: "Patio del MUNAL, CDMX" },
  { href: "/fotografos/guias/drones-en-mexico/", titulo: "Volar dron en México", texto: "La NOM-107, dónde sí y dónde no, y cómo transportarlo.", foto: "tuliman-2", lugar: "Cascadas de Tulimán, Puebla" },
  { href: "/fotografos/calendario-fotografico/", titulo: "Qué fotografiar cada mes", texto: "Fiestas, temporadas y cielo, mes por mes. Está en Escena.", foto: "calvario-metepec", lugar: "El Calvario de Metepec" },
];
const pronto: Tarjeta[] = [
  { titulo: "Técnicas", texto: "Líneas verticales en arquitectura, larga exposición, composición, retrato con luz natural: explicadas con fotos hechas en México.", foto: "vasconcelos-3", lugar: "Biblioteca Vasconcelos, CDMX", pronto: true },
  { titulo: "Maestros de la fotografía mexicana", texto: "Manuel y Lola Álvarez Bravo, Graciela Iturbide, Héctor García, Metinides: su estilo, qué aprender y dónde ver su obra.", foto: "edificio-esmeralda", lugar: "Museo del Estanquillo, CDMX", pronto: true },
];

function Foto({ t }: { t: Tarjeta }) {
  const cuerpo = (
    <>
      <img src={img(t.foto)} alt={t.lugar} loading="lazy" />
      <div className="fx-gl-capa">
        {t.pronto && <span className="fx-gl-pronto">En preparación</span>}
        <strong>{t.titulo}</strong>
        <span>{t.texto}</span>
      </div>
      <small className="fx-gl-lugar">{t.lugar}</small>
    </>
  );
  return t.href && !t.pronto ? <Link href={t.href} className="fx-gl-foto">{cuerpo}</Link> : <div className="fx-gl-foto" aria-disabled>{cuerpo}</div>;
}

export default function Page() {
  const conFoto = ciudadesLugares.filter((c) => fotoCiudad[c.slug]);
  const sinFoto = ciudadesLugares.filter((c) => !fotoCiudad[c.slug]);
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-gl">
        <section className="fx-gl-hero">
          <figure className="fx-gl-h1"><img src={img("valparaiso-escalera")} alt="Escalera del Palacio de los Condes de San Mateo de Valparaíso, CDMX" /></figure>
          <figure className="fx-gl-h2"><img src={img("cdmx-reforma")} alt="Atardecer sobre Polanco y Chapultepec, CDMX" loading="lazy" /></figure>
          <figure className="fx-gl-h3"><img src={img("munal-boveda")} alt="Bóveda del Museo Nacional de Arte, CDMX" loading="lazy" /></figure>
          <div className="fx-gl-titulo">
            <p className="fx-eyebrow">Guías · Hora Dorada</p>
            <h1 className="fx-display">Fotografiar México, <em>bien planeado.</em></h1>
            <p className="fx-lead">Dónde ir, a qué hora pega la luz, qué permiso se pide y cómo se hace la foto. Todo probado en lugares reales por fotógrafos de la comunidad.</p>
            <nav className="fx-gl-indice" aria-label="Secciones">
              <a href="#rutas">Rutas</a><a href="#lugares">Lugares</a><a href="#luz">Luz y cielo</a><a href="#antes">Antes de salir</a><a href="#pronto">Técnicas y maestros</a>
            </nav>
            <CompartirPagina frase="Guías" sub="Dónde ir, a qué hora y con qué permiso" />
          </div>
        </section>

        <div className="fx-wrap">
          <section id="rutas" className="fx-gl-sec">
            <header><p className="fx-eyebrow">Rutas</p><h2 className="fx-h2">Un día, <em>una idea</em>, varios spots</h2><p className="fx-muted">Recorridos por arquitecto, época o estilo, con cada parada en el mapa y la mejor hora para cada una.</p></header>
            <div className="fx-gl-rutas">{rutas.map((t) => <Foto key={t.titulo} t={t} />)}</div>
            <p className="fx-gl-masrutas"><Link href="/fotografos/rutas/" className="fx-gl-todas">Ver todas las rutas: CDMX, Guanajuato, Morelia, Puebla y Hidalgo →</Link></p>
          </section>

          <section id="lugares" className="fx-gl-sec">
            <header><p className="fx-eyebrow">Lugares</p><h2 className="fx-h2">Dónde tomar fotos <em>en cada ciudad</em></h2><p className="fx-muted">Los spots que comparte la comunidad, ciudad por ciudad, con fotos reales, luz, acceso y cómo llegar.</p></header>
            <div className="fx-gl-ciudades">
              {conFoto.map((c) => <Foto key={c.slug} t={{ href: `/fotografos/lugares-para-fotos/${c.slug}/`, titulo: c.nombre, texto: "Ver los spots", foto: fotoCiudad[c.slug][0], lugar: fotoCiudad[c.slug][1] }} />)}
              <div className="fx-gl-otras">
                <strong>Y más ciudades</strong>
                <p>{sinFoto.map((c, i) => <span key={c.slug}>{i > 0 && " · "}<Link href={`/fotografos/lugares-para-fotos/${c.slug}/`}>{c.nombre}</Link></span>)}</p>
                <Link href="/fotografos/lugares-para-fotos/" className="fx-gl-todas">Ver todas las ciudades →</Link>
              </div>
            </div>
            <h3 className="fx-h3 fx-gl-sub">Por tipo de sesión</h3>
            <div className="fx-gl-sesiones">
              {sesiones.map((x) => fotoSesion[x.slug] && <Foto key={x.slug} t={{ href: `/fotografos/lugares-para-sesion-de-fotos/${x.slug}/`, titulo: x.nombre, texto: "Lugares para la sesión", foto: fotoSesion[x.slug][0], lugar: fotoSesion[x.slug][1] }} />)}
            </div>
          </section>

          <section id="luz" className="fx-gl-sec">
            <header><p className="fx-eyebrow">Luz y cielo</p><h2 className="fx-h2">Llega <em>cuando pega la luz</em></h2><p className="fx-muted">Herramientas con los datos de tu ciudad, calculados al momento.</p></header>
            <div className="fx-gl-tres">{luz.map((t) => <Foto key={t.titulo} t={t} />)}</div>
          </section>

          <section id="antes" className="fx-gl-sec">
            <header><p className="fx-eyebrow">Antes de salir</p><h2 className="fx-h2">Que nadie <em>te pare la sesión</em></h2></header>
            <div className="fx-gl-tres">{antes.map((t) => <Foto key={t.titulo} t={t} />)}</div>
          </section>

          <section id="pronto" className="fx-gl-sec">
            <header><p className="fx-eyebrow">En preparación</p><h2 className="fx-h2">Técnicas <em>y maestros</em></h2><p className="fx-muted">Lo siguiente que vamos a publicar. Si quieres que empecemos por algo, dinos abajo.</p></header>
            <div className="fx-gl-dos">{pronto.map((t) => <Foto key={t.titulo} t={t} />)}</div>
          </section>

          <section className="fx-gl-sec" id="sugerir">
            <h2 className="fx-h3">¿Qué guía te falta?</h2>
            <p className="fx-muted">Sugiere un tema. Si sabes del tema, también puedes armar el borrador: lo revisamos, lo verificamos y sale con tu crédito.</p>
            <SugerirGuia />
          </section>
          <p className="fx-fuentes">Fotos: Alberto Hernández, de los <Link href="/fotografos/spots/">spots de la comunidad</Link>.</p>
        </div>
      </main>
      <Pie />
    </div>
  );
}
