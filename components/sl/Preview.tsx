import { sector, type Datos, type Sector } from "@/lib/sitiolisto";

const mxn = (v?: string) => (v && Number(v) ? `$${Number(v).toLocaleString("es-MX")} MXN` : "");

// Vista previa del sitio del cliente con sus datos y la plantilla elegida.
export default function Preview({ id, d }: { id: Sector["id"]; d: Datos }) {
  const s = sector(id);
  const p = s.plantillas.find((x) => x.id === d.plantilla) ?? s.plantillas[0];
  const style = { "--p-bg": p.bg, "--p-surface": p.surface, "--p-ink": p.ink, "--p-accent": p.accent, "--p-font": p.font } as React.CSSProperties;
  const nombre = d.nombre || (id === "fotografos" ? "Tu estudio" : id === "legal" ? "Tu despacho" : "Tu nombre");

  return (
    <div className={`pv pv-${id} pv-${p.id}`} style={style} aria-label="Vista previa de tu página">
      <div className="pv-bar"><span /><span /><span /><em>{d.dominio || "tunombre.com"}</em></div>
      {id === "fotografos" ? <Foto d={d} nombre={nombre} /> : <Profesional id={id} d={d} nombre={nombre} />}
    </div>
  );
}

function Profesional({ id, d, nombre }: { id: Sector["id"]; d: Datos; nombre: string }) {
  const legal = id === "legal";
  const oficio = legal ? d.profesion || "Tu profesión" : d.especialidad === "Otra" ? d.otra || "Tu especialidad" : d.especialidad || "Tu especialidad";
  const areas = (d.areas ?? "").split(",").map((a) => a.trim()).filter(Boolean);
  return (
    <div className="pv-page">
      <div className="pv-nav"><strong>{nombre}</strong><span className="pv-btn">{legal ? "Agendar consulta" : "Agendar"}</span></div>
      <div className="pv-hero">
        <p className="pv-kicker">{oficio} · {d.ciudad || "Tu ciudad"}</p>
        <h3>{d.frase || (legal ? "Una frase que diga cómo ayudas a tus clientes." : "Una frase que diga cómo acompañas a tus pacientes.")}</h3>
        <span className="pv-btn">{legal ? "Agendar consulta inicial" : "Agendar primera sesión"}</span>
      </div>
      <div className="pv-facts">
        <div><b>{d.duracion || "Duración"}</b><span>{legal ? "consulta inicial" : "por sesión"}</span></div>
        <div><b>{mxn(d.precio) || "Tus honorarios"}</b><span>{legal ? "consulta inicial" : "por sesión"}</span></div>
        <div><b>{d.modalidad || "Modalidad"}</b><span>{d.modalidad && d.modalidad !== "En línea" && d.ciudad ? d.ciudad : "modalidad"}</span></div>
      </div>
      {legal && (
        <div className="pv-areas">
          {(areas.length ? areas : ["Área de práctica", "Área de práctica", "Área de práctica"]).slice(0, 6).map((a, i) => <span key={i}>{a}</span>)}
        </div>
      )}
      <div className="pv-about">
        <p className="pv-kicker">{legal ? "El despacho" : "Sobre mí"}</p>
        <p>{d.descripcion || "Aquí va tu descripción: a quién atiendes y cómo trabajas."}</p>
        <p className="pv-small">{d.cedula ? `Cédula profesional ${d.cedula}` : "Cédula profesional"}{d.formacion ? ` · ${d.formacion}` : ""}</p>
      </div>
    </div>
  );
}

function Foto({ d, nombre }: { d: Datos; nombre: string }) {
  return (
    <div className="pv-page">
      <div className="pv-nav"><strong>{nombre}</strong><span className="pv-links">Portafolio · Paquetes{d.locacion === "Sí" ? " · Estudio" : ""}</span></div>
      <div className="pv-shot pv-shot-hero">
        <div>
          <p className="pv-kicker">{d.especialidad || "Tu especialidad"} · {d.ciudad || "Tu ciudad"}</p>
          <h3>{d.frase || "Una frase que defina tu estilo."}</h3>
        </div>
      </div>
      <div className="pv-gallery">{[1, 2, 3, 4, 5].map((i) => <div key={i} className={`pv-shot pv-shot-${i}`} />)}</div>
      <div className="pv-facts">
        <div><b>{mxn(d.precio) ? `Desde ${mxn(d.precio)}` : "Precio desde"}</b><span>por sesión</span></div>
        <div><b>{d.anticipo || "Anticipo"}</b><span>para apartar fecha</span></div>
        <div><b>{d.instagram || "@tuestudio"}</b><span>Instagram</span></div>
      </div>
      {d.locacion === "Sí" && (
        <div className="pv-about">
          <p className="pv-kicker">Renta del estudio</p>
          <p>{d.locacionDesc || "Describe tu estudio o locación."}</p>
          <p className="pv-small">{mxn(d.precioHora) ? `${mxn(d.precioHora)} por hora` : "Precio por hora"}</p>
        </div>
      )}
      <div className="pv-about"><p className="pv-kicker">Sobre mí</p><p>{d.descripcion || "Aquí va tu estilo y cómo trabajas."}</p></div>
    </div>
  );
}
