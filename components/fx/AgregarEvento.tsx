"use client";
// Formulario para proponer un evento al calendario. Entra como pendiente; se publica cuando lo aprobamos.
import { useEffect, useRef, useState } from "react";
import { enviarConFicha, pedirFicha } from "@/lib/ficha";
import { meses } from "@/lib/guias";

const URL = "/api/calendario.php";

export default function AgregarEvento() {
  const [f, setF] = useState({ nombre: "", tipo: "fiesta", mes: "", hasta: "", cuando: "", donde: "", detalle: "", enlace: "", credito: "", contacto: "", sitio_web: "" });
  const [estado, setEstado] = useState<"" | "enviando" | "listo" | "error" | "limite">("");
  const ficha = useRef({ ficha: "", desde: Date.now() });
  useEffect(() => { pedirFicha(URL).then((x) => { ficha.current = x; }); }, []);
  const campo = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEstado("enviando");
    setEstado(await enviarConFicha(URL, ficha.current, { ...f, mes: Number(f.mes), hasta: Number(f.hasta) || 0 }));
  };
  if (estado === "listo") return <p className="fx-hd-ahora" role="status">Gracias. Lo revisamos y, si todo cuadra, aparece en el calendario.</p>;
  return (
    <form className="fx-sugerir" onSubmit={enviar}>
      <label>¿Qué evento es?
        <input required minLength={4} maxLength={120} value={f.nombre} placeholder="Ej. Carnaval de Huejotzingo" onChange={campo("nombre")} />
      </label>
      <div className="fx-sugerir-fila">
        <label>Tipo
          <select value={f.tipo} onChange={campo("tipo")}>
            <option value="fiesta">Fiesta o tradición</option>
            <option value="naturaleza">Naturaleza</option>
            <option value="cielo">Cielo</option>
            <option value="otro">Otro</option>
          </select>
        </label>
        <label>¿Dónde?
          <input required minLength={2} maxLength={120} value={f.donde} placeholder="Pueblo o ciudad, estado" onChange={campo("donde")} />
        </label>
      </div>
      <div className="fx-sugerir-fila">
        <label>Mes
          <select required value={f.mes} onChange={campo("mes")}>
            <option value="" disabled>Elige el mes</option>
            {meses.map((m, i) => <option key={m} value={i + 1}>{m[0].toUpperCase() + m.slice(1)}</option>)}
          </select>
        </label>
        <label>¿Dura varios meses? (opcional)
          <select value={f.hasta} onChange={campo("hasta")}>
            <option value="">Solo ese mes</option>
            {meses.map((m, i) => <option key={m} value={i + 1}>Hasta {m}</option>)}
          </select>
        </label>
      </div>
      <label>Fecha o días, si los sabes (opcional)
        <input maxLength={120} value={f.cuando} placeholder="Ej. El martes antes del Miércoles de Ceniza" onChange={campo("cuando")} />
      </label>
      <label>¿Qué hay que fotografiar y algún consejo? (opcional)
        <textarea maxLength={1500} rows={3} value={f.detalle} placeholder="Qué se ve, a qué hora conviene llegar, si hay que pedir permiso…" onChange={campo("detalle")} />
      </label>
      <label>Página oficial o con más información (opcional)
        <input type="url" maxLength={300} value={f.enlace} placeholder="https://…" onChange={campo("enlace")} />
      </label>
      <div className="fx-sugerir-fila">
        <label>Tu nombre, para darte crédito (opcional)
          <input maxLength={80} value={f.credito} onChange={campo("credito")} />
        </label>
        <label>Instagram o correo para avisarte (opcional)
          <input maxLength={160} value={f.contacto} onChange={campo("contacto")} />
        </label>
      </div>
      <input type="text" name="sitio_web" tabIndex={-1} autoComplete="off" className="fx-trampa" aria-hidden="true" value={f.sitio_web} onChange={campo("sitio_web")} />
      <button type="submit" className="fx-btn fx-btn-accent" disabled={estado === "enviando"}>{estado === "enviando" ? "Enviando…" : "Proponer evento"}</button>
      {estado === "limite" && <p className="fx-muted" role="alert">Ya recibimos varios eventos desde tu conexión. Intenta de nuevo en una hora.</p>}
      {estado === "error" && <p className="fx-muted" role="alert">No se pudo enviar. Revisa que tenga nombre, lugar y mes, e intenta de nuevo.</p>}
    </form>
  );
}
