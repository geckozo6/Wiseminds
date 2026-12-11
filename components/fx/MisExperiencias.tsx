"use client";
// Panel › Talleres: lo que el miembro organiza (salidas, talleres, workshops, cursos). Lo arma, le sube foto, lo manda a
// revisión y, ya publicado, ve sus inscritos por fecha y lo que lleva vendido (con la comisión explicada).
import Link from "next/link";
import { useEffect, useState } from "react";
import Compartir from "./Compartir";
import { reducir } from "./reducir";
import ZonaArchivos from "./ZonaArchivos";
import Encuadre from "./Encuadre";
import ImgEncuadre from "./ImgEncuadre";
import { diaCorto, pesos, type Experiencia } from "./experiencias";

type Inscrito = { fecha: string; hora: string; nombre: string; correo: string; whatsapp: string; lugares: number; total: number; neto: number; pago: string; estado: string; creado: string };
type Mia = Experiencia & { estado: string; motivo: string; actualizado: string; inscritos: Inscrito[]; vendido: number; neto: number; lugaresVendidos: number };
type Form = { codigo: string; tipo: string; titulo: string; descripcion: string; incluye: string; nivel: string; modalidad: string; lugar: string; ciudad: string; entidad: string; spot: string; duracion: string; precio: string; cupo: string; fechas: { f: string; h: string }[] };

const api = (init?: RequestInit) => fetch("/api/mis-experiencias.php", { credentials: "same-origin", ...init }).then((r) => r.json()).catch(() => null);
const post = (b: object) => api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
const ESTADOS: Record<string, [string, string]> = {
  borrador: ["Borrador", "Termínala y mándala a revisión."], revision: ["En revisión", "La revisamos en menos de un día hábil."],
  publicada: ["Publicada", "Ya se ve y la gente se puede inscribir."], rechazada: ["Necesita cambios", ""], pausada: ["Pausada", "No se ve ni recibe inscripciones."],
};
const FALTA: Record<string, string> = { foto: "una foto", descripcion: "una descripción de al menos 40 letras", fechas: "al menos una fecha", lugar: "el lugar (si es presencial)" };
const ERR: Record<string, string> = {
  titulo: "Ponle un título (mínimo 4 letras).", limite: "Ya creaste muchas hoy: intenta mañana.", chica: "La foto es chica: súbela de al menos 800 px.", tipo: "Usa JPG, PNG o WebP.",
  inscritos: "Tiene inscritos en fechas que vienen: no se puede borrar. Pausa la experiencia o escríbenos.", fecha_vendida: "No puedes quitar una fecha que ya tiene inscritos.",
  cupo_vendido: "El cupo no puede ser menor a los lugares que ya vendiste en una fecha.",
};
const VACIO: Form = { codigo: "", tipo: "salida", titulo: "", descripcion: "", incluye: "", nivel: "todos", modalidad: "presencial", lugar: "", ciudad: "", entidad: "", spot: "", duracion: "", precio: "", cupo: "10", fechas: [] };
const aForm = (e: Mia): Form => ({ codigo: e.codigo, tipo: e.tipo, titulo: e.titulo, descripcion: e.descripcion, incluye: e.incluye, nivel: e.nivel, modalidad: e.modalidad, lugar: e.lugar, ciudad: e.ciudad, entidad: e.entidad, spot: e.spot, duracion: e.duracion, precio: String(e.precio || ""), cupo: String(e.cupo), fechas: e.fechas.map((x) => ({ f: x.fecha, h: x.hora })) });

export default function MisExperiencias() {
  const [lista, setLista] = useState<Mia[] | null>(null);
  const [comision, setComision] = useState(15);
  const [tipos, setTipos] = useState<Record<string, string>>({});
  const [niveles, setNiveles] = useState<Record<string, string>>({});
  const [f, setF] = useState<Form | null>(null);
  const [abierta, setAbierta] = useState("");
  const [msg, setMsg] = useState("");
  const [nueva, setNueva] = useState<{ file: File; url: string } | null>(null);
  const [ajustar, setAjustar] = useState(false);
  const [nf, setNf] = useState({ f: "", h: "" });
  const tomar = (j: { ok?: boolean; experiencias?: Mia[]; comision?: number; tipos?: Record<string, string>; niveles?: Record<string, string>; error?: string; faltan?: string[] } | null, ok = "") => {
    if (!j?.ok) {
      setMsg(j?.error === "faltan" ? `Para mandarla falta: ${(j.faltan ?? []).map((x) => FALTA[x] ?? x).join(", ")}.` : ERR[j?.error ?? ""] ?? "No se pudo. Intenta de nuevo.");
      return false;
    }
    setLista(j.experiencias ?? []); if (j.comision !== undefined) setComision(j.comision);
    if (j.tipos) setTipos(j.tipos); if (j.niveles) setNiveles(j.niveles);
    setMsg(ok); return true;
  };
  useEffect(() => { api().then((j) => tomar(j)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (lista === null) return <p className="fx-muted">Cargando…</p>;

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((x) => (x ? { ...x, [k]: e.target.value } : x));
  const guardar = async (siguiente?: "enviar") => {
    if (!f) return null;
    const j = await post({ accion: "guardar", ...f, precio: Number(f.precio) || 0, cupo: Number(f.cupo) || 1 });
    if (!tomar(j, "Guardado ✓")) return null;
    const codigo: string = j.codigo;
    setF((x) => (x ? { ...x, codigo } : x));
    if (siguiente === "enviar" && tomar(await post({ accion: "enviar", codigo }), "Enviada a revisión ✓ Te avisamos por correo.")) setF(null);
    return codigo;
  };
  // Foto: se suelta o se elige, se encuadra (qué parte sale en la tarjeta 4:3) y hasta entonces se sube.
  const foto = async (a: File, encuadre: string | null) => {
    if (!f) return;
    setMsg("Subiendo foto…");
    const codigo = f.codigo || (await guardar());
    if (!codigo) return;
    const fd = new FormData(); fd.append("accion", "foto"); fd.append("codigo", codigo); fd.append("encuadre", encuadre ?? ""); fd.append("foto", await reducir(a, 2000).catch(() => a), "foto.jpg");
    tomar(await api({ method: "POST", body: fd }), "Foto lista ✓");
  };
  const listoEncuadre = async (encuadre: string | null) => {
    const n = nueva; setNueva(null); setAjustar(false);
    if (n) { await foto(n.file, encuadre); URL.revokeObjectURL(n.url); }
    else if (f?.codigo) tomar(await post({ accion: "encuadre", codigo: f.codigo, encuadre: encuadre ?? "" }), "Encuadre guardado ✓");
  };
  const accion = async (a: "enviar" | "pausar" | "borrar", e: Mia) => {
    if (a === "borrar" && !confirm(`¿Borrar «${e.titulo}»?`)) return;
    tomar(await post({ accion: a, codigo: e.codigo }), a === "enviar" ? "Enviada a revisión ✓" : a === "pausar" ? "Listo ✓" : "Borrada");
  };
  const enEdicion = f ? lista.find((x) => x.codigo === f.codigo) : undefined;
  const totalVendido = lista.reduce((s, e) => s + e.vendido, 0), totalNeto = lista.reduce((s, e) => s + e.neto, 0);

  if (f) return (
    <section className="fx-me">
      <button type="button" className="fx-link-sutil" onClick={() => { setF(null); setMsg(""); }}>← Mis talleres</button>
      <h2 className="fx-h3">{f.codigo ? "Editar" : "Nueva experiencia"}</h2>
      {enEdicion?.estado === "publicada" && <p className="fx-me-nota">Está publicada. Si cambias el texto, el lugar, el precio o la foto, vuelve a revisión unas horas. Fechas y cupo los cambias sin revisión.</p>}
      <div className="fx-me-form">
        <div className="fx-me-col">
          <label>¿Qué es?<select value={f.tipo} onChange={set("tipo")}>{Object.entries(tipos).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Título<input value={f.titulo} maxLength={120} onChange={set("titulo")} placeholder="Ej. Atardecer en el Cerro de la Silla" /></label>
          <label>Descripción<textarea rows={6} value={f.descripcion} maxLength={4000} onChange={set("descripcion")} placeholder="Qué van a hacer, qué van a aprender, cómo es el día…" /><small>{f.descripcion.length} letras · mínimo 40</small></label>
          <label>Qué incluye <small>(uno por renglón)</small><textarea rows={4} value={f.incluye} maxLength={600} onChange={set("incluye")} placeholder={"Transporte\nEntrada\nRevisión de fotos"} /></label>
          <div className="fx-me-dos">
            <label>Nivel<select value={f.nivel} onChange={set("nivel")}>{Object.entries(niveles).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label>Duración<input value={f.duracion} maxLength={30} onChange={set("duracion")} placeholder="3 horas, 2 días…" /></label>
          </div>
        </div>
        <div className="fx-me-col">
          <div className="fx-me-foto">
            {enEdicion?.foto && <div className="fx-me-foto-vista"><ImgEncuadre src={enEdicion.foto} alt="" encuadre={enEdicion.encuadre} /></div>}
            <ZonaArchivos accept="image/jpeg,image/png,image/webp" compacta={!!enEdicion?.foto} titulo={enEdicion?.foto ? "Cambiar foto: arrastra otra o haz clic" : "Arrastra aquí la foto o haz clic"}
              ayuda="JPG, PNG o WebP · mínimo 800 px de ancho" onArchivos={([a]) => setNueva({ file: a, url: URL.createObjectURL(a) })} />
            {enEdicion?.foto && <button type="button" className="fx-btn fx-btn-ghost" onClick={() => setAjustar(true)}>Ajustar encuadre</button>}
          </div>
          {(nueva || (ajustar && enEdicion?.foto)) && <Encuadre src={nueva?.url ?? enEdicion!.foto} inicial={nueva ? null : enEdicion?.encuadre} razon={4 / 3} sinCompleta
            titulo="Qué parte de la foto se ve en la tarjeta" ayuda="Arrastra la foto y usa el zoom. En la ficha se ve más ancha, centrada en el mismo punto."
            alListo={(r) => listoEncuadre(r.encuadre)} alCancelar={() => { if (nueva) URL.revokeObjectURL(nueva.url); setNueva(null); setAjustar(false); }} />}
          <div className="fx-me-dos">
            <label>Modalidad<select value={f.modalidad} onChange={set("modalidad")}><option value="presencial">Presencial</option><option value="en_linea">En línea</option></select></label>
            <label>Cupo por fecha<input type="number" min={1} max={500} value={f.cupo} onChange={set("cupo")} /></label>
          </div>
          {f.modalidad === "presencial" && <>
            <label>Lugar o punto de encuentro<input value={f.lugar} maxLength={160} onChange={set("lugar")} /></label>
            <div className="fx-me-dos">
              <label>Ciudad<input value={f.ciudad} maxLength={80} onChange={set("ciudad")} /></label>
              <label>Estado<input value={f.entidad} maxLength={40} onChange={set("entidad")} /></label>
            </div>
          </>}
          <label>Precio por persona (MXN)<input type="number" min={0} max={200000} value={f.precio} onChange={set("precio")} placeholder="0 = a consultar" />
            {Number(f.precio) > 0 && <small>Recibes {pesos(Math.round(Number(f.precio) * (1 - comision / 100)))} por lugar · comisión Hora Dorada {comision}%</small>}</label>
          <div className="fx-me-fechas">
            <b>Fechas</b>
            <ul>{f.fechas.map((x, i) => (
              <li key={x.f + x.h}>{diaCorto(x.f)}{x.h && ` · ${x.h}`}<button type="button" aria-label="Quitar fecha" onClick={() => setF({ ...f, fechas: f.fechas.filter((_, j) => j !== i) })}>×</button></li>
            ))}</ul>
            <div className="fx-me-dos">
              <input type="date" value={nf.f} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setNf({ ...nf, f: e.target.value })} />
              <input type="time" value={nf.h} onChange={(e) => setNf({ ...nf, h: e.target.value })} />
            </div>
            <button type="button" className="fx-btn fx-btn-ghost" disabled={!nf.f || f.fechas.length >= 30} onClick={() => { setF({ ...f, fechas: [...f.fechas.filter((x) => x.f + x.h !== nf.f + nf.h), nf].sort((a, b) => (a.f + a.h).localeCompare(b.f + b.h)) }); setNf({ f: "", h: nf.h }); }}>+ Agregar fecha</button>
          </div>
        </div>
      </div>
      {msg && <p className="fx-me-msg" role="status">{msg}</p>}
      <div className="fx-me-botones">
        <button className="fx-btn fx-btn-ghost" onClick={() => guardar()}>Guardar</button>
        {(!enEdicion || ["borrador", "rechazada"].includes(enEdicion.estado)) && <button className="fx-btn fx-btn-accent" onClick={() => guardar("enviar")}>Guardar y mandar a revisión</button>}
        {f.codigo && <a className="fx-link-sutil" href={`/fotografos/experiencias/ver/?c=${f.codigo}`} target="_blank">Vista previa ↗</a>}
      </div>
    </section>
  );

  return (
    <section className="fx-me">
      <div className="fx-mr-cabeza">
        <p className="fx-muted">Publica tus salidas, talleres, workshops o cursos. Nosotros los mostramos, recibimos las inscripciones y cobramos por ti; tú recibes lo vendido menos {comision}% de comisión.</p>
        <button className="fx-btn fx-btn-light" onClick={() => { setF(VACIO); setMsg(""); }}>+ Nueva experiencia</button>
      </div>
      {lista.length > 0 && totalVendido > 0 && (
        <div className="fx-me-kpis">
          <div><small>Vendido</small><b>{pesos(totalVendido)}</b></div>
          <div><small>Para ti</small><b>{pesos(totalNeto)}</b></div>
          <div><small>Lugares</small><b>{lista.reduce((s, e) => s + e.lugaresVendidos, 0)}</b></div>
        </div>
      )}
      {msg && <p className="fx-me-msg" role="status">{msg}</p>}
      {!lista.length ? (
        <div className="fx-me-vacio">
          <p><b>Todavía no publicas ninguna.</b></p>
          <p className="fx-muted">Una salida a un spot del mapa es la forma más fácil de empezar: pones fecha, cupo y precio, y la gente aparta su lugar aquí.</p>
          <p className="fx-muted fx-small">Por ahora los pagos están en modo prueba: no se cobra nada hasta que conectemos el pago con tarjeta.</p>
        </div>
      ) : (
        <ul className="fx-me-lista">
          {lista.map((e) => {
            const [et, ayuda] = ESTADOS[e.estado] ?? [e.estado, ""];
            const vivos = e.inscritos.filter((x) => x.estado !== "cancelada");
            return (
              <li key={e.codigo} className="fx-me-item">
                <div className="fx-me-fila">
                  {e.foto ? <img src={e.foto} alt="" /> : <i />}
                  <div className="fx-me-txt">
                    <span className={`fx-me-estado is-${e.estado}`}>{et}</span>
                    <b>{e.titulo}</b>
                    <small className="fx-muted">{e.tipoTexto} · {e.fechas.length ? `${e.fechas.length} fecha${e.fechas.length > 1 ? "s" : ""}, la próxima ${diaCorto(e.fechas[0].fecha)}` : "sin fechas"} · {pesos(e.precio)}</small>
                    {e.estado === "rechazada" || (e.estado === "pausada" && e.motivo) ? <small className="fx-me-motivo">{e.motivo || "Revisa los datos y vuelve a mandarla."}</small> : ayuda && <small className="fx-muted">{ayuda}</small>}
                  </div>
                  <div className="fx-me-vendido"><b>{e.lugaresVendidos}</b><small>lugares</small>{e.neto > 0 && <small>{pesos(e.neto)} para ti</small>}</div>
                  <div className="fx-me-acciones">
                    <button className="fx-link-sutil" onClick={() => { setF(aForm(e)); setMsg(""); }}>Editar</button>
                    {["borrador", "rechazada"].includes(e.estado) && <button className="fx-link-sutil" onClick={() => accion("enviar", e)}>Mandar a revisión</button>}
                    {["publicada", "pausada"].includes(e.estado) && <button className="fx-link-sutil" onClick={() => accion("pausar", e)}>{e.estado === "pausada" ? "Reanudar" : "Pausar"}</button>}
                    {vivos.length > 0 && <button className="fx-link-sutil" onClick={() => setAbierta(abierta === e.codigo ? "" : e.codigo)}>Inscritos ({vivos.length})</button>}
                    <Link className="fx-link-sutil" href={`/fotografos/experiencias/ver/?c=${e.codigo}`}>Ver</Link>
                    {e.estado === "publicada" && <Compartir url={`/fotografos/experiencias/ver/?c=${e.codigo}`} corto={`/t/${e.codigo}`} frase={e.tipoTexto} titulo={e.titulo} sub={e.fechas[0] ? diaCorto(e.fechas[0].fecha) : ""} fotos={e.foto ? [e.foto] : []} clase="fx-btn fx-btn-ghost fx-compartir-btn" />}
                    {!vivos.length && <button className="fx-link-sutil fx-me-borrar" onClick={() => accion("borrar", e)}>Borrar</button>}
                  </div>
                </div>
                {abierta === e.codigo && (
                  <table className="fx-me-inscritos">
                    <thead><tr><th>Fecha</th><th>Nombre</th><th>Contacto</th><th>Lugares</th><th>Para ti</th></tr></thead>
                    <tbody>{vivos.map((x, i) => (
                      <tr key={i}><td>{diaCorto(x.fecha)}{x.hora && ` ${x.hora}`}</td><td>{x.nombre}</td>
                        <td><a href={`mailto:${x.correo}`}>{x.correo}</a>{x.whatsapp && <> · <a href={`https://wa.me/52${x.whatsapp.replace(/\D/g, "").slice(-10)}`} target="_blank" rel="noopener">WhatsApp</a></>}</td>
                        <td>{x.lugares}</td><td>{pesos(x.neto)}{x.pago === "prueba" && <em> (prueba)</em>}</td></tr>
                    ))}</tbody>
                  </table>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
