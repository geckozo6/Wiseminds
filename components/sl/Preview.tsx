import { fx } from "@/lib/fotografos";
import { sector, type Datos, type Sector } from "@/lib/sitiolisto";

const fichaLocacion = { id: "ficha", bg: "#0c0a09", surface: "#16130f", ink: "#f4ede3", accent: "#e9a35a", font: "var(--font-sans), system-ui, sans-serif" };

const mxn = (v?: string) => (v && Number(v) ? `$${Number(v).toLocaleString("es-MX")} MXN` : "");

// Vista previa del sitio del cliente con sus datos y la plantilla elegida.
export default function Preview({ id, d }: { id: Sector["id"]; d: Datos }) {
  const s = sector(id);
  // Las locaciones no eligen plantilla: usan la ficha estándar de la comunidad.
  const p = s.plantillas.find((x) => x.id === d.plantilla) ?? s.plantillas[0] ?? fichaLocacion;
  const style = { "--p-bg": p.bg, "--p-surface": p.surface, "--p-ink": p.ink, "--p-accent": p.accent, "--p-font": p.font } as React.CSSProperties;
  const nombre = d.nombre || (id === "fotografos" ? "Tu estudio" : id === "legal" ? "Tu despacho" : "Tu nombre");

  return (
    <div className={`pv pv-${id} pv-${p.id}`} style={style} aria-label="Vista previa de tu página">
      <div className="pv-bar"><span /><span /><span /><em>{id === "locaciones" ? `${fx.domain}/locaciones` : d.dominio || "tunombre.com"}</em></div>
      {id === "fotografos" ? <Foto d={d} nombre={nombre} /> : id === "locaciones" ? <Locacion d={d} /> : <Profesional id={id} d={d} nombre={nombre} />}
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

const muestra = (f: string) => `/img/fotografos/${f}.webp`;

function Foto({ d, nombre }: { d: Datos; nombre: string }) {
  return (
    <div className="pv-page">
      <div className="pv-nav"><strong>{nombre}</strong><span className="pv-links">Portafolio · Paquetes · Reservar</span></div>
      <div className="pv-shot pv-shot-hero" style={{ backgroundImage: `linear-gradient(180deg, transparent 35%, rgba(0,0,0,.75)), url(${muestra("hero-bernal")})` }}>
        <div>
          <p className="pv-kicker">{d.especialidad || "Tu especialidad"} · {d.ciudad || "Tu ciudad"}</p>
          <h3>{d.frase || "Una frase que defina tu estilo."}</h3>
        </div>
      </div>
      <div className="pv-gallery">
        {["iglesia", "playa", "mural-2", "cdmx-noche", "loc-loft"].map((f) => <img key={f} className="pv-shot" src={muestra(f)} alt="" loading="lazy" />)}
      </div>
      <div className="pv-facts">
        <div><b>{mxn(d.precio) ? `Desde ${mxn(d.precio)}` : "Precio desde"}</b><span>por sesión</span></div>
        <div><b>{d.anticipo || "Anticipo"}</b><span>para apartar fecha</span></div>
        <div><b>{d.instagram || "@tuestudio"}</b><span>Instagram</span></div>
      </div>
      <div className="pv-about"><p className="pv-kicker">Sobre mí</p><p>{d.descripcion || "Aquí va tu estilo y cómo trabajas."}</p><p className="pv-small">Fotos de muestra: después subes las tuyas.</p></div>
    </div>
  );
}

const fotosLocacion: Record<string, string> = { Terraza: "loc-terraza", Concreto: "loc-loft", Azotea: "loc-skyline", Murales: "mural-1" };

function Locacion({ d }: { d: Datos }) {
  const reglas = (d.reglas ?? "").split("\n").map((r) => r.trim()).filter(Boolean);
  return (
    <div className="pv-page">
      <img className="pv-loc-img" src={muestra(fotosLocacion[d.foto] ?? "loc-terraza")} alt="" />
      <div className="pv-about">
        <p className="pv-kicker">{d.tipo || "Tipo de espacio"} · {d.zona || "Zona"}</p>
        <h3 className="pv-loc-h">{d.nombre || "Nombre de tu locación"}</h3>
        <p>{d.descripcion || "Describe tu espacio y cómo es su luz."}</p>
      </div>
      <div className="pv-facts">
        <div><b>{mxn(d.precioHora) || "Precio"}</b><span>por hora</span></div>
        <div><b>{d.minHoras ? `${d.minHoras} h` : "Mínimo"}</b><span>por reserva</span></div>
        <div><b>{d.capacidad || "Máximo"}</b><span>personas</span></div>
      </div>
      <div className="pv-about">
        <p className="pv-kicker">Horario</p>
        <p>{d.dias || "Días"} · {d.horas || "horario"}</p>
        <p className="pv-kicker">Reglas</p>
        <ul className="pv-reglas">{(reglas.length ? reglas : ["Tus reglas aparecen aquí, una por línea"]).map((r, i) => <li key={i}>{r}</li>)}</ul>
        <span className="pv-btn">Reservar</span>
      </div>
    </div>
  );
}
