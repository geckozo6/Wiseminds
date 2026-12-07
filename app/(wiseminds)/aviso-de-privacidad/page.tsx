import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Aviso de privacidad",
  description: "Cómo Wiseminds y Sitio Listo usan y protegen los datos personales que nos compartes.",
  alternates: { canonical: "/aviso-de-privacidad/" },
};

// Borrador. Falta completar la razón social y el domicilio del responsable (lib/site.ts → legalName).
const actualizado = "7 de diciembre de 2026";

export default function Aviso() {
  const responsable = site.legalName ? `${site.legalName} (${site.name})` : site.name;
  return (
    <section className="section page">
      <div className="wrap narrow prose">
        <h1 className="h2">Aviso de privacidad</h1>
        <p className="muted small">Última actualización: {actualizado}</p>

        <h2 className="h3">Quién es responsable de tus datos</h2>
        <p>
          {responsable}, que opera este sitio y el servicio Sitio Listo, es responsable del uso y protección de tus datos
          personales. Para cualquier asunto sobre tus datos escríbenos a <a href={`mailto:${site.email}`}>{site.email}</a>.
        </p>

        <h2 className="h3">Qué datos recabamos</h2>
        <ul>
          <li>Datos de contacto: nombre, correo y número de WhatsApp.</li>
          <li>Datos de tu negocio o práctica: nombre comercial, profesión o especialidad, cédula profesional, ciudad, dirección del lugar donde atiendes, precios y la descripción de tus servicios.</li>
          <li>Datos de navegación: páginas visitadas, clics y desplazamiento dentro del sitio, tipo de dispositivo y ubicación aproximada.</li>
        </ul>
        <p>No te pedimos datos personales sensibles ni datos de tus pacientes o clientes.</p>

        <h2 className="h3">Para qué los usamos</h2>
        <p>Finalidades necesarias:</p>
        <ul>
          <li>Responder tus mensajes y preparar una propuesta.</li>
          <li>Crear y configurar tu página web, tu agenda y tu ficha de Google Business cuando contratas Sitio Listo.</li>
          <li>Cobrar y facturar los servicios contratados.</li>
        </ul>
        <p>Finalidades adicionales, a las que puedes negarte sin que afecte el servicio:</p>
        <ul>
          <li>Enviarte información sobre nuevos servicios.</li>
          <li>Medir cómo se usa el sitio para mejorarlo, con herramientas como Google Analytics o Microsoft Clarity, que pueden registrar clics, mapas de calor y grabaciones anónimas de la sesión. Los campos de los formularios se ocultan en esas grabaciones.</li>
        </ul>
        <p>Para negarte a las finalidades adicionales, escríbenos a {site.email}.</p>

        <h2 className="h3">Con quién los compartimos</h2>
        <p>
          No vendemos tus datos. Solo los compartimos con los proveedores que necesitamos para dar el servicio (alojamiento
          del sitio, recepción de formularios, agenda, cobro y medición), que los tratan por cuenta nuestra, y con las
          autoridades cuando la ley lo exige.
        </p>

        <h2 className="h3">Tus derechos</h2>
        <p>
          Puedes pedir acceder a tus datos, corregirlos, cancelarlos u oponerte a su uso, así como retirar tu consentimiento,
          escribiendo a {site.email} con tu nombre, el dato o la petición, y un medio para responderte. Te respondemos en un
          plazo máximo de 20 días hábiles.
        </p>

        <h2 className="h3">Cookies</h2>
        <p>
          El sitio puede usar cookies y tecnologías similares para medir visitas. Puedes desactivarlas en la configuración de
          tu navegador; el sitio seguirá funcionando.
        </p>

        <h2 className="h3">Cambios a este aviso</h2>
        <p>Cualquier cambio se publica en esta misma página, con su fecha de actualización.</p>
      </div>
    </section>
  );
}
