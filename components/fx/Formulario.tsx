import Link from "next/link";
import Cuestionario from "@/components/sl/Cuestionario";
import { Encabezado, Pie } from "./Marco";
import { money } from "@/lib/site";
import { sector } from "@/lib/sitiolisto";
import Migas from "./Migas";
import AvisoMiembro from "./AvisoMiembro";

// Página dedicada a un solo formulario, para que no se confunda el de fotógrafos con el de dueños de locaciones.
// Cada uno tiene su color: fotógrafos en ámbar sobre oscuro; dueños en verde sobre crema.
export default function Formulario({ tipo }: { tipo: "fotografos" | "locaciones" }) {
  const s = sector(tipo);
  const foto = tipo === "fotografos";
  const pasos = s.pasos.length + (s.plantillas.length ? 1 : 0) + 1;
  const datos = foto
    ? [
        ["Es para", "Fotógrafos y estudios que quieren su sitio"],
        ["Obtienes", "Tu portafolio con dominio propio, panel y reservas"],
        ["Costo", `${money(s.monthly!)} al mes + ${money(s.setup!)} de alta con dominio`],
        ["Tiempo", `${pasos} pasos, unos 5 minutos`],
      ]
    : [
        ["Es para", "Quien tiene un depa, casa, estudio, azotea, jardín o local fotogénico"],
        ["Obtienes", "Tu espacio en el mapa de spots, rentado por hora"],
        ["Condiciones", "Te las enviamos al revisar tu espacio"],
        ["Tiempo", `${pasos} pasos, unos 4 minutos`],
      ];
  return (
    <div className={`sl sl-fotografos fx ${foto ? "fx-para-foto" : "fx-para-dueno"}`}>
      <Encabezado />
      <main id="contenido" className="fx-form-pagina">
        <div className="fx-wrap">
          <Migas ruta={[{ href: foto ? "/fotografos/#para-fotografos" : "/fotografos/#renta-tu-espacio", nombre: foto ? "Para fotógrafos" : "Renta tu espacio" }, { nombre: "Solicitud" }]} />
          <header className="fx-form-cabeza">
            <span className="fx-sello">{foto ? "Formulario para fotógrafos" : "Formulario para rentar tu espacio"}</span>
            <h1 className="fx-h1">{foto ? <>Arma tu sitio <em>de fotógrafo</em></> : <>Renta tu <em>espacio</em></>}</h1>
            <p className="fx-lead fx-lead-dark">
              {foto
                ? "Contesta las preguntas y a la derecha ves cómo queda tu página. Al enviar, te contactamos para el pago y la publicación."
                : "Cuéntanos de tu espacio, sus horarios y sus reglas. Lo revisamos antes de publicarlo y te contactamos con las condiciones."}
            </p>
            <dl className="fx-form-datos">
              {datos.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
            <p className="fx-otro">
              {foto ? "¿Tienes un espacio para rentar y no eres fotógrafo?" : "¿Eres fotógrafo y quieres tu propio sitio?"}{" "}
              <Link href={foto ? "/fotografos/publicar-locacion/" : "/fotografos/empezar/"}>{foto ? "Ve al formulario para rentar tu espacio →" : "Ve al formulario de fotógrafos →"}</Link>
              <br />¿Ya te registraste? No llenes esto otra vez: <Link href="/fotografos/cuenta/">entra a tu panel →</Link>
            </p>
          </header>
          <AvisoMiembro />
          <p className="fx-muted fx-small">Lo que escribes se guarda en este navegador hasta que lo envías.</p>
          <Cuestionario id={tipo} />
        </div>
      </main>
      <Pie />
    </div>
  );
}
