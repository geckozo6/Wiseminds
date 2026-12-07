import { plantillas } from "@/lib/tsl";
import type { Datos } from "./Cuestionario";

// Vista previa de la página del profesional con sus datos y la plantilla elegida.
export default function Preview({ d }: { d: Datos }) {
  const p = plantillas.find((x) => x.id === d.plantilla) ?? plantillas[0];
  const style = { "--p-bg": p.bg, "--p-surface": p.surface, "--p-ink": p.ink, "--p-accent": p.accent, "--p-font": p.font } as React.CSSProperties;
  const nombre = d.nombre || "Tu nombre";
  const esp = d.especialidad === "Otra" ? d.otraEspecialidad || "Tu especialidad" : d.especialidad || "Tu especialidad";
  const precio = d.precio ? `$${Number(d.precio).toLocaleString("es-MX")} MXN` : "Tus honorarios";
  const modalidad = { linea: "En línea", presencial: "Presencial", ambas: "En línea y presencial" }[d.modalidad] ?? "Modalidad";

  return (
    <div className={`pv pv-${p.id}`} style={style} aria-label="Vista previa de tu página">
      <div className="pv-bar"><span /><span /><span /><em>{d.dominio || "tunombre.com"}</em></div>
      <div className="pv-page">
        <div className="pv-nav">
          <strong>{nombre}</strong>
          <span className="pv-btn">Agendar</span>
        </div>
        <div className="pv-hero">
          <p className="pv-kicker">{esp} · {d.ciudad || "Tu ciudad"}</p>
          <h3>{d.frase || "Una frase que diga cómo acompañas a tus pacientes."}</h3>
          <span className="pv-btn">Agendar primera sesión</span>
        </div>
        <div className="pv-facts">
          <div><b>{d.duracion ? `${d.duracion} min` : "Duración"}</b><span>por sesión</span></div>
          <div><b>{precio}</b><span>por sesión</span></div>
          <div><b>{modalidad}</b><span>{d.modalidad !== "linea" && d.ciudad ? d.ciudad : "modalidad"}</span></div>
        </div>
        <div className="pv-about">
          <p className="pv-kicker">Sobre mí</p>
          <p>{d.descripcion || "Aquí va tu descripción: a quién atiendes y cómo trabajas."}</p>
          <p className="pv-small">{d.cedula ? `Cédula profesional ${d.cedula}` : "Cédula profesional"}{d.formacion ? ` · ${d.formacion}` : ""}</p>
        </div>
      </div>
    </div>
  );
}
