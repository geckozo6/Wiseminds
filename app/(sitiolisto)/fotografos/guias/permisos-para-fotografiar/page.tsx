import type { Metadata } from "next";
import Link from "next/link";
import PaginaGuia from "@/components/fx/PaginaGuia";
import { fx } from "@/lib/fotografos";

const description = "Cuándo necesitas permiso para tomar fotos en México: zonas arqueológicas y museos del INAH, sesiones con fines comerciales, la calle en CDMX, propiedad privada y personas.";
export const metadata: Metadata = {
  title: { absolute: `Permisos para tomar fotos en México: INAH, museos y la calle | ${fx.name}` }, description,
  alternates: { canonical: "/fotografos/guias/permisos-para-fotografiar/" }, openGraph: { title: "Permisos para tomar fotos en México", description },
};

export default function Page() {
  return (
    <PaginaGuia fotos={["/img/guias/munal-patio.webp", "/img/guias/anahuacalli-1.webp", "/img/guias/bellas-artes-1.webp"]} actual="/fotografos/guias/permisos-para-fotografiar/" ruta={[{ href: "/fotografos/guias/", nombre: "Guías" }, { nombre: "Permisos para fotografiar" }]}
      eyebrow="Guía · Permisos" titulo={<>¿Necesito permiso <em>para tomar fotos?</em></>}
      lead="Lo general en México: para uso personal casi nunca; para una sesión pagada, publicidad o una producción, casi siempre. Aquí va caso por caso, con la fuente oficial.">
      <article className="fx-guia">
        <p className="fx-aviso">Actualizado en diciembre de 2026. Esto es una guía general, no asesoría legal. Las reglas cambian y cada lugar puede tener las suyas: confirma con el lugar antes de tu sesión.</p>

        <h2>Resumen</h2>
        <table>
          <thead><tr><th>Caso</th><th>¿Permiso?</th></tr></thead>
          <tbody>
            <tr><td>Fotos personales con celular o cámara no profesional en zonas arqueológicas y museos del INAH</td><td>No. Respeta las reglas de cada sitio.</td></tr>
            <tr><td>Fotos o video con fines comerciales en zonas y museos del INAH (sesión pagada, publicidad, contenido para una marca)</td><td>Sí: autorización previa del INAH y pago de derechos.</td></tr>
            <tr><td>Fotos con fines educativos, académicos o de difusión cultural</td><td>En la reforma aprobada por Diputados en diciembre de 2026, no (falta el Senado).</td></tr>
            <tr><td>Producción en calles y plazas de la Ciudad de México con equipo, cables o vehículos</td><td>Sí: aviso de filmación ante la Comisión de Filmaciones (CFILMA).</td></tr>
            <tr><td>Haciendas, plazas comerciales, iglesias y otros lugares privados</td><td>Sí: del dueño o administrador.</td></tr>
            <tr><td>Usar la foto de una persona reconocible en publicidad</td><td>Sí: su consentimiento por escrito.</td></tr>
          </tbody>
        </table>

        <h2>Zonas arqueológicas y museos del INAH</h2>
        <p>El INAH aclaró en 2024 que en sus zonas arqueológicas, museos y monumentos <strong>no está prohibido entrar con celular, tableta o cámara no profesional ni tomar fotos para uso personal</strong>, siempre que respetes las reglas de cada sitio.</p>
        <p>Lo que se cobra es la toma con <strong>fines comerciales</strong>. Para videograbación comercial con celular o cámara no profesional, el INAH fijó una cuota de <span data-externo>$60 MXN</span>, adicional a los derechos que marca la Ley Federal de Derechos. Para producciones o sesiones profesionales hay un trámite aparte: la <em>Solicitud para la autorización de toma fotográfica, filmación y/o videograbación</em> (formato INAH-01-001), que se pide con anticipación.</p>
        <h3>En la práctica</h3>
        <ul>
          <li>Tripié, iluminación, vestuario de sesión o dron suelen tomarse como uso profesional. Muchos sitios no te dejan pasar con ese equipo sin permiso.</li>
          <li>Una sesión de XV años, boda o preboda que cobras es uso comercial, aunque la tomes con celular.</li>
          <li>Pregunta en la taquilla o en el centro INAH del estado: cada zona tiene sus horarios y restricciones.</li>
        </ul>

        <h2>La reforma a la Ley de Monumentos (diciembre de 2026)</h2>
        <p>La iniciativa original pedía permiso del INAH o del INBAL para tomar y difundir fotos de monumentos y zonas arqueológicas incluso con fines académicos o culturales. Tras las críticas, la Cámara de Diputados la <strong>aprobó con otra redacción</strong>: los contenidos educativos, académicos y de difusión cultural no necesitan permiso, y la autorización y el pago de derechos quedan <strong>solo para fines comerciales o de lucro</strong>. Todavía falta que la revise el Senado. Actualizaremos esta guía cuando se publique.</p>

        <h2>La calle en la Ciudad de México</h2>
        <p>Para producciones audiovisuales en la vía pública y en bienes de uso común, la Ciudad de México pide un <strong>aviso de filmación</strong> ante la Comisión de Filmaciones (CFILMA). Se tramita en línea, pide una póliza de seguro de responsabilidad civil vigente, el aviso no se paga y dura 24 horas. Cubre cosas como estacionar los vehículos de la producción, cargar y descargar equipo e instalar luces, grúas o cables sin bloquear el tráfico.</p>
        <p>Una sesión de fotos chica, sin equipo instalado ni vehículos de producción, normalmente no tramita aviso. Si vas a ocupar la banqueta, montar luces o trabajar con un equipo grande, consulta a CFILMA antes. Otros estados y municipios tienen sus propias reglas.</p>

        <h2>Lugares privados e iglesias</h2>
        <p>Haciendas, hoteles, restaurantes, plazas comerciales, panteones privados e iglesias deciden quién toma fotos ahí y si cobran por sesión. Pide permiso antes, de preferencia por escrito, y pregunta si hay horarios o zonas que no se pueden usar. En las fichas de los <Link href="/fotografos/spots/">spots</Link>, la comunidad marca si el lugar cobra entrada o pide permiso.</p>

        <h2>Personas en tus fotos</h2>
        <p>La Ley Federal del Derecho de Autor (artículo 87) dice que el retrato de una persona solo puede usarse o publicarse con su consentimiento expreso. Si alguien sale reconocible en una foto que vas a usar en publicidad o vender, pídele que firme una autorización. En fiestas, panteones y comunidades, pregunta antes de fotografiar a la gente.</p>

        <h2>Si vas a volar dron</h2>
        <p>Los drones tienen su propia norma, además de los permisos del lugar. Lee la <Link href="/fotografos/guias/drones-en-mexico/">guía para volar dron en México</Link>.</p>

        <h2>Fuentes</h2>
        <ul className="fx-fuentes">
          <li><a href="https://www.inah.gob.mx/boletines/falso-que-el-inah-prohiba-el-uso-de-dispositivos-moviles-en-zonas-arqueologicas-y-museos" target="_blank" rel="noopener">INAH, boletín 345 (17 de junio de 2024)</a></li>
          <li><a href="https://www.gobiernodigital.inah.gob.mx/Transparencia/Archivos/1570561580.PDF" target="_blank" rel="noopener">INAH, trámite INAH-01-001 de autorización de toma fotográfica y filmación</a></li>
          <li><a href="https://www.canaldelcongreso.gob.mx/noticias/10388" target="_blank" rel="noopener">Canal del Congreso, aprobación de la reforma a la Ley de Monumentos</a> y <a href="https://www.sopitas.com/noticias/reforma-ley-de-monumentos-como-quedo-permiso-para-tomar-fotos/" target="_blank" rel="noopener">resumen de Sopitas (4 de diciembre de 2026)</a></li>
          <li><a href="https://www.cdmx.gob.mx/public/InformacionTramite.xhtml?idTramite=2151" target="_blank" rel="noopener">Gobierno de la Ciudad de México, aviso de filmación (CFILMA)</a></li>
        </ul>
        <p className="fx-muted">¿Sabes de reglas de otro estado o de un lugar en particular? <Link href="/fotografos/guias/#sugerir">Cuéntanos</Link>.</p>
      </article>
    </PaginaGuia>
  );
}
