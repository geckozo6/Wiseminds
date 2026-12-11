import type { Metadata } from "next";
import Link from "next/link";
import { Encabezado, Pie } from "@/components/fx/Marco";
import { fx } from "@/lib/fotografos";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `Aviso de privacidad | ${fx.name}` },
  description: `Cómo ${fx.name} usa y protege tus datos y tus fotos, y cómo bajarlos o cerrar tu cuenta.`,
  alternates: { canonical: "/aviso-de-privacidad/" },
};

// Borrador. Falta la razón social y el domicilio del responsable (lib/site.ts → legalName).
const actualizado = "11 de diciembre de 2026";

export default function Aviso() {
  const responsable = site.legalName ? `${site.legalName} (${site.name})` : site.name;
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail">
        <div className="fx-wrap fx-cu-pagina fx-prosa">
          <h1 className="fx-h2">Aviso de privacidad</h1>
          <p className="fx-muted fx-small">Última actualización: {actualizado}</p>

          <h2 className="fx-h3">Quién es responsable de tus datos</h2>
          <p>
            {responsable}, que opera {fx.name} ({fx.domain}), es responsable del uso y protección de tus datos personales.
            Para cualquier asunto sobre tus datos escríbenos a <a href={`mailto:${fx.correo}`}>{fx.correo}</a>.
          </p>

          <h2 className="fx-h3">Qué datos recabamos</h2>
          <ul>
            <li>De tu cuenta: nombre, correo y, si los agregas, ciudad, presentación, foto de perfil y ligas a tus redes.</li>
            <li>Lo que compartes: fotos, spots con su ubicación, rutas, talleres y las correcciones que propones.</li>
            <li>Si reservas o te inscribes: nombre, correo, WhatsApp y los datos de la reserva.</li>
            <li>De navegación: páginas visitadas, de qué liga llegaste y tipo de dispositivo.</li>
          </ul>
          <p>A las fotos que subes les quitamos los datos de cámara y ubicación (EXIF) antes de publicarlas.</p>

          <h2 className="fx-h3">Para qué los usamos</h2>
          <ul>
            <li>Mostrar tus fotos, spots y rutas con tu crédito, y tu perfil en la comunidad.</li>
            <li>Avisarte por correo cuando revisamos lo que subiste o alguien elige tu foto.</li>
            <li>Gestionar reservas, inscripciones y cobros.</li>
            <li>Medir qué se visita para mejorar el sitio.</li>
          </ul>

          <h2 className="fx-h3">Con quién los compartimos</h2>
          <p>
            No vendemos tus datos. Sólo los compartimos con los proveedores que necesitamos para dar el servicio (alojamiento,
            correo y cobro), que los tratan por cuenta nuestra, y con las autoridades cuando la ley lo exige. Lo que publicas
            (fotos, spots, rutas, perfil) es visible para cualquiera.
          </p>

          <h2 className="fx-h3">Tus datos son tuyos</h2>
          <p>
            Desde <Link href="/cuenta/">tu panel</Link>, en «Mis datos», puedes bajar en un ZIP todas tus fotos y lo que has
            escrito, y cerrar tu cuenta eligiendo si tus fotos de spots se quedan sin tu nombre o se borran. Tienes 30 días para
            arrepentirte; después ya no se puede deshacer.
          </p>
          <p>
            También puedes pedir acceder a tus datos, corregirlos, cancelarlos u oponerte a su uso escribiendo a {fx.correo}.
            Te respondemos en un plazo máximo de 20 días hábiles.
          </p>

          <h2 className="fx-h3">Cookies</h2>
          <p>Usamos una cookie para mantener tu sesión abierta. Si la bloqueas, el sitio se puede ver pero no podrás entrar a tu cuenta.</p>

          <h2 className="fx-h3">Cambios a este aviso</h2>
          <p>Cualquier cambio se publica en esta misma página, con su fecha de actualización.</p>
        </div>
      </main>
      <Pie />
    </div>
  );
}
