"use client";

import { useEffect, useState } from "react";
import Preview from "./Preview";
import { plantillas, revisarTexto, tsl } from "@/lib/tsl";

export type Datos = {
  especialidad: string; otraEspecialidad: string; nombre: string; cedula: string; formacion: string;
  correo: string; whatsapp: string; ciudad: string; modalidad: string; direccion: string;
  precio: string; duracion: string; cobro: string;
  frase: string; descripcion: string;
  plantilla: string; dominio: string;
};

const vacio: Datos = {
  especialidad: "", otraEspecialidad: "", nombre: "", cedula: "", formacion: "",
  correo: "", whatsapp: "", ciudad: "", modalidad: "linea", direccion: "",
  precio: "", duracion: "50", cobro: "",
  frase: "", descripcion: "",
  plantilla: "sereno", dominio: "",
};

const LLAVE = "sitiolisto-salud";
const pasos = ["Tu práctica", "Contacto", "Honorarios", "Tu descripción", "Plantilla", "Revisión"];

export default function Cuestionario() {
  const [d, setD] = useState<Datos>(vacio);
  const [paso, setPaso] = useState(0);
  const [enviado, setEnviado] = useState(false);

  useEffect(() => {
    try {
      const g = localStorage.getItem(LLAVE);
      if (g) setD({ ...vacio, ...JSON.parse(g) });
    } catch {}
  }, []);
  useEffect(() => {
    localStorage.setItem(LLAVE, JSON.stringify(d));
  }, [d]);

  const set = (k: keyof Datos) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setD((v) => ({ ...v, [k]: e.target.value }));

  const avisos = revisarTexto(`${d.frase}. ${d.descripcion}`);
  const faltan: string[][] = [
    [!d.especialidad && "especialidad", !d.nombre && "nombre", !/^\d{7,8}$/.test(d.cedula) && "cédula (7 u 8 dígitos)"].filter(Boolean) as string[],
    [!/^\S+@\S+\.\S+$/.test(d.correo) && "correo", d.whatsapp.replace(/\D/g, "").length < 10 && "WhatsApp a 10 dígitos", !d.ciudad && "ciudad", d.modalidad !== "linea" && !d.direccion && "dirección del consultorio"].filter(Boolean) as string[],
    [!d.precio && "honorarios", !d.cobro && "forma de cobro"].filter(Boolean) as string[],
    [!d.frase && "frase principal", d.descripcion.length < 80 && "descripción (mínimo 80 caracteres)", avisos.length > 0 && "corregir frases no permitidas"].filter(Boolean) as string[],
    [],
    [],
  ];
  const listo = (i: number) => faltan[i].length === 0;
  const avance = Math.round((faltan.slice(0, 4).filter((f) => f.length === 0).length / 4) * 100);

  const enviar = async () => {
    if (tsl.formEndpoint) {
      await fetch(tsl.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ sector: "salud", ...d }) });
    }
    setEnviado(true);
  };

  return (
    <div className="q">
      <div className="q-main">
        <div className="q-progress" aria-label={`Avance ${avance} %`}>
          <div className="q-progress-bar" style={{ width: `${avance}%` }} />
        </div>
        <ol className="q-steps">
          {pasos.map((p, i) => (
            <li key={p}>
              <button type="button" className={`${i === paso ? "is-on" : ""} ${i < 4 && listo(i) ? "is-done" : ""}`} onClick={() => setPaso(i)}>
                <span>{i < 4 && listo(i) ? "✓" : i + 1}</span>{p}
              </button>
            </li>
          ))}
        </ol>

        <div className="q-panel">
          {paso === 0 && (
            <fieldset>
              <legend>Tu práctica</legend>
              <label>Especialidad
                <select value={d.especialidad} onChange={set("especialidad")}>
                  <option value="">Elige una</option>
                  {["Psicología", "Nutrición", "Fisioterapia", "Odontología", "Otra"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </label>
              {d.especialidad === "Otra" && <label>¿Cuál?<input value={d.otraEspecialidad} onChange={set("otraEspecialidad")} /></label>}
              <label>Nombre como quieres aparecer<input value={d.nombre} onChange={set("nombre")} placeholder="Ej. Psic. Ana López" /></label>
              <label>Cédula profesional<input value={d.cedula} onChange={set("cedula")} inputMode="numeric" placeholder="7 u 8 dígitos" />
                <small>La ley pide que la publicidad de servicios de salud muestre tu cédula. Aparecerá en tu página.</small>
              </label>
              <label>Formación (opcional)<input value={d.formacion} onChange={set("formacion")} placeholder="Ej. Lic. en Psicología, UNAM" /></label>
            </fieldset>
          )}
          {paso === 1 && (
            <fieldset>
              <legend>Contacto</legend>
              <label>Correo<input type="email" value={d.correo} onChange={set("correo")} /></label>
              <label>WhatsApp<input value={d.whatsapp} onChange={set("whatsapp")} inputMode="tel" placeholder="10 dígitos" /></label>
              <label>Ciudad<input value={d.ciudad} onChange={set("ciudad")} /></label>
              <label>¿Cómo atiendes?
                <select value={d.modalidad} onChange={set("modalidad")}>
                  <option value="linea">Solo en línea</option>
                  <option value="presencial">Solo presencial</option>
                  <option value="ambas">En línea y presencial</option>
                </select>
              </label>
              {d.modalidad !== "linea" && <label>Dirección del consultorio<input value={d.direccion} onChange={set("direccion")} /></label>}
            </fieldset>
          )}
          {paso === 2 && (
            <fieldset>
              <legend>Honorarios</legend>
              <label>Precio por sesión (MXN)<input value={d.precio} onChange={set("precio")} inputMode="numeric" /></label>
              <label>Duración de la sesión
                <select value={d.duracion} onChange={set("duracion")}>
                  {["30", "45", "50", "60", "90"].map((m) => <option key={m} value={m}>{m} minutos</option>)}
                </select>
              </label>
              <label>¿Cómo quieres cobrar?
                <select value={d.cobro} onChange={set("cobro")}>
                  <option value="">Elige una</option>
                  {["PayPal", "Stripe", "Mercado Pago", "Aún no sé"].map((o) => <option key={o}>{o}</option>)}
                </select>
                <small>La cuenta de cobro va a tu nombre; las comisiones las cobra cada plataforma.</small>
              </label>
            </fieldset>
          )}
          {paso === 3 && (
            <fieldset>
              <legend>Tu descripción</legend>
              <label>Frase principal<input value={d.frase} onChange={set("frase")} maxLength={90} placeholder="Ej. Un espacio para hablar de lo que te preocupa" /></label>
              <label>A quién atiendes y cómo trabajas<textarea rows={6} value={d.descripcion} onChange={set("descripcion")} />
                <small>{d.descripcion.length} caracteres. Describe tu forma de trabajar; no prometas resultados.</small>
              </label>
              {avisos.length > 0 && (
                <div className="q-alert" role="alert">
                  <strong>Ajusta esto antes de seguir:</strong>
                  <ul>{avisos.map((a) => <li key={a.why}>{a.why}</li>)}</ul>
                </div>
              )}
            </fieldset>
          )}
          {paso === 4 && (
            <fieldset>
              <legend>Elige tu plantilla</legend>
              <div className="q-tpl">
                {plantillas.map((p) => (
                  <label key={p.id} className={`q-tpl-opt ${d.plantilla === p.id ? "is-on" : ""}`}>
                    <input type="radio" name="plantilla" value={p.id} checked={d.plantilla === p.id} onChange={set("plantilla")} />
                    <span className="q-swatch" style={{ background: `linear-gradient(135deg, ${p.bg} 50%, ${p.accent} 50%)` }} />
                    <b>{p.name}</b><small>{p.note}</small>
                  </label>
                ))}
              </div>
              <label>¿Ya tienes dominio? (opcional)<input value={d.dominio} onChange={set("dominio")} placeholder="Ej. analopez.com" />
                <small>Si no tienes, te proponemos opciones.</small>
              </label>
            </fieldset>
          )}
          {paso === 5 && (
            <div>
              <h2 className="q-title">Revisión</h2>
              <ul className="q-review">
                {pasos.slice(0, 4).map((p, i) => (
                  <li key={p} className={listo(i) ? "is-done" : ""}>
                    <b>{listo(i) ? "✓" : "•"} {p}</b>
                    {!listo(i) && <span> Falta: {faltan[i].join(", ")}</span>}
                  </li>
                ))}
              </ul>
              <h3 className="q-sub">Lo que sigue después de enviar</h3>
              <ul className="q-next">
                <li><b>Nosotros</b>: armamos tu página, la agenda y tus preguntas frecuentes.</li>
                <li><b>Tú</b>: confirmas tu ficha de Google Business (Google te pide verificarla) y abres tu cuenta de cobro.</li>
                <li><b>Juntos</b>: revisas tu página y la publicamos.</li>
              </ul>
              {enviado ? (
                <p className="q-ok" role="status">
                  {tsl.formEndpoint ? "Recibimos tus datos. Te contactamos para el siguiente paso." : "Prototipo: tus respuestas se guardaron solo en este navegador; todavía no se envían."}
                </p>
              ) : (
                <button type="button" className="sl-btn sl-btn-primary" disabled={avance < 100} onClick={enviar}>Enviar mis datos</button>
              )}
            </div>
          )}
        </div>

        <div className="q-nav">
          <button type="button" className="sl-btn sl-btn-ghost" disabled={paso === 0} onClick={() => setPaso((p) => p - 1)}>Atrás</button>
          {paso < pasos.length - 1 && (
            <button type="button" className="sl-btn sl-btn-primary" onClick={() => setPaso((p) => p + 1)}>Siguiente</button>
          )}
        </div>
      </div>
      <aside className="q-preview">
        <p className="sl-label">Así se ve tu página</p>
        <Preview d={d} />
      </aside>
    </div>
  );
}
