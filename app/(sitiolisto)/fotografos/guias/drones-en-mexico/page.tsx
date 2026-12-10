import type { Metadata } from "next";
import Link from "next/link";
import PaginaGuia from "@/components/fx/PaginaGuia";
import { fx } from "@/lib/fotografos";

const description = "Reglas para volar dron en México según la NOM-107-SCT3-2019: registro ante la AFAC, categorías por peso, altura y distancia máximas, dónde no se puede volar y cómo viajar con tu dron.";
export const metadata: Metadata = {
  title: { absolute: `Volar dron en México: reglas, registro y dónde sí se puede | ${fx.name}` }, description,
  alternates: { canonical: "/fotografos/guias/drones-en-mexico/" }, openGraph: { title: "Volar dron en México: lo que dice la norma", description },
};

export default function Page() {
  return (
    <PaginaGuia fotos={["/img/guias/torres-satelite.webp", "/img/guias/puente-matute-remus.webp", "/img/guias/laguna-chignahuapan.webp"]} actual="/fotografos/guias/drones-en-mexico/" ruta={[{ href: "/fotografos/guias/", nombre: "Guías" }, { nombre: "Volar dron en México" }]}
      eyebrow="Guía · Dron" titulo={<>Volar dron <em>en México</em></>}
      lead="Lo general de la norma mexicana para drones: qué categoría es el tuyo, cuándo hay que registrarlo, hasta dónde y a qué hora puedes volar, dónde no, y cómo viajar con él.">
      <article className="fx-guia">
        <p className="fx-aviso">Actualizado en diciembre de 2026. Resumen de la NOM-107-SCT3-2019, no asesoría legal. La autoridad es la Agencia Federal de Aviación Civil (AFAC). Antes de una operación comercial, lee la norma completa.</p>

        <h2>¿Qué categoría es tu dron?</h2>
        <p>La norma clasifica por <strong>peso máximo de despegue</strong> (el dron con batería y lo que cargue) y por <strong>uso</strong>: recreativo, privado no comercial o comercial. Una sesión que cobras es uso comercial.</p>
        <table>
          <thead><tr><th>Peso</th><th>Categoría</th><th>Registro ante la AFAC</th></tr></thead>
          <tbody>
            <tr><td>250 g o menos</td><td>Micro</td><td>No</td></tr>
            <tr><td>Más de 250 g y hasta 2 kg</td><td>Micro</td><td>Sí, folio de registro</td></tr>
            <tr><td>Más de 2 kg y hasta 25 kg</td><td>Pequeño</td><td>Sí, folio de registro</td></tr>
            <tr><td>Más de 25 kg</td><td>Grande</td><td>Sí, certificado de matrícula</td></tr>
          </tbody>
        </table>
        <p>La mayoría de los drones de fotografía (de 250 g a 1 kg) son <strong>micro</strong> y se tienen que registrar. Los de 249 g o menos no se registran y son los únicos que pueden volar sobre personas.</p>

        <h2>Cómo se registra</h2>
        <p>El folio de registro se pide a la AFAC por correo (<a data-externo href="mailto:rpas@afac.gob.mx">rpas@afac.gob.mx</a>) con el formulario del Apéndice K de la norma, tu identificación oficial y un comprobante de que el dron es tuyo (la factura, por ejemplo). La AFAC indica que responde en un plazo de 10 días hábiles. Lleva una copia del folio cuando vueles.</p>

        <h2>Reglas para todos los vuelos</h2>
        <ul>
          <li><strong>Solo de día</strong>: entre la salida y la puesta del sol. Volar de noche requiere una autorización especial de la AFAC, que no se da para uso recreativo. Ojo con la hora azul: después de que se pone el sol ya no se puede volar.</li>
          <li><strong>A la vista</strong>: tienes que ver el dron todo el tiempo, sin binoculares ni goggles.</li>
          <li><strong>Máximo 122 m de altura</strong> (400 ft) y <strong>457 m de distancia</strong> horizontal de ti (micro).</li>
          <li><strong>Lejos de aeropuertos y helipuertos</strong>: al menos 9.2 km de cualquier aeródromo y 900 m de cualquier helipuerto. Entre 9.2 y 18.5 km de los aeródromos que lista la norma, máximo 100 m de altura.</li>
          <li><strong>No sobre personas</strong> que no participen en el vuelo, y a 10 m de ellas como mínimo (micro). Los drones de 250 g o menos sí pueden volar sobre personas.</li>
          <li>No en áreas prohibidas, restringidas o peligrosas del espacio aéreo, ni en los corredores de helicópteros. Revisa los NOTAM antes de volar.</li>
          <li>No desde un vehículo en movimiento (salvo en el agua, si es indispensable), un dron a la vez, y cede el paso siempre a cualquier aeronave tripulada.</li>
          <li>No dejes caer objetos y no vueles si no es seguro: haz una revisión antes de despegar.</li>
        </ul>

        <h2>Si cobras por las fotos (uso comercial)</h2>
        <ul>
          <li>Además de lo anterior, necesitas un <strong>seguro de responsabilidad civil</strong> vigente por daños a terceros, y llevar copia del folio y de la póliza.</li>
          <li>Volar de noche, sobre personas, cerca de aeropuertos o en espacio aéreo controlado requiere una autorización especial de la AFAC.</li>
          <li>Si haces fotografía aérea con cámaras métricas o de percepción remota (fotogrametría, mapeo), también necesitas autorización del INEGI.</li>
          <li>Los drones de más de 2 kg en uso comercial tienen requisitos extra (revisa el numeral 6.2 de la norma).</li>
        </ul>

        <h2>Dónde no (aunque la norma lo permita)</h2>
        <p>La norma regula el espacio aéreo. Además, el dueño o la autoridad de cada lugar decide si se puede despegar y grabar ahí:</p>
        <ul>
          <li><strong>Zonas arqueológicas y museos del INAH</strong>: volar dron requiere permiso del INAH. Ver la <Link href="/fotografos/guias/permisos-para-fotografiar/">guía de permisos</Link>.</li>
          <li><strong>Áreas naturales protegidas</strong>: pregunta a la dirección del área (CONANP) antes de volar, sobre todo si es para una producción.</li>
          <li><strong>Eventos, conciertos, estadios y fiestas con mucha gente</strong>: casi siempre hay gente debajo, y la norma no lo permite.</li>
          <li><strong>Propiedad privada</strong>: haciendas, hoteles y salones deciden si se vuela ahí.</li>
        </ul>
        <p>En cada <Link href="/fotografos/spots/">spot</Link>, la comunidad marca si se puede volar dron, si hay que pedir permiso o si no se permite.</p>

        <h2>Viajar con tu dron</h2>
        <h3>En avión</h3>
        <ul>
          <li>Las <strong>baterías de repuesto van en el equipaje de mano</strong>, nunca en la maleta documentada, con las terminales protegidas (en su estuche o con cinta).</li>
          <li>Regla general que siguen las aerolíneas (IATA): baterías de hasta 100 Wh, sin problema; de 100 a 160 Wh, con aprobación de la aerolínea y máximo dos; de más de 160 Wh, no se pueden llevar. Los Wh vienen impresos en la batería.</li>
          <li>Lo más seguro es llevar el dron también en cabina, apagado. Cada aerolínea tiene sus reglas: confírmalas antes de volar.</li>
        </ul>
        <h3>Si vienes de otro país</h3>
        <p>La norma dice que no pueden operar en México drones con registro extranjero ni operadores extranjeros, salvo que exista un acuerdo bilateral entre la AFAC y la autoridad de su país. Si vienes de fuera, consulta con la AFAC antes de volar.</p>

        <h2>Fuentes</h2>
        <ul className="fx-fuentes">
          <li><a href="https://dof.gob.mx/normasOficiales/8006/sct11_C/sct11_C.html" target="_blank" rel="noopener">NOM-107-SCT3-2019, Diario Oficial de la Federación</a> (numerales 4.9.1, 4.10, 5.1, 5.2 y 8)</li>
          <li><a href="https://www.gob.mx/afac/acciones-y-programas/rpas-drones" target="_blank" rel="noopener">AFAC, RPAS (drones): registro</a></li>
        </ul>
        <p className="fx-muted">¿Algo que agregar o que cambió? <Link href="/fotografos/guias/#sugerir">Cuéntanos</Link>.</p>
      </article>
    </PaginaGuia>
  );
}
