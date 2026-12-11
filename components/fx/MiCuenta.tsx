"use client";
// Panel › Mis datos y cuenta: bajar todo lo que la persona subió (ZIP por correo) y, si quiere irse, cerrar su cuenta
// eligiendo qué pasa con sus fotos. El cierre se confirma por correo, se puede deshacer 30 días y luego es definitivo.
// Primero se ofrece lo menos drástico (bajar tus datos); cerrar va al final y pide confirmar lo que se pierde.
import { useEffect, useState } from "react";

type Estado = {
  cuenta: { fotosSpots: number; portafolio: number; venta: number; spots: number; rutas: number; talleres: number };
  cierrePedido: { fotos: string; pedido: string } | null; bloqueos: { clave: string; texto: string }[]; diasGracia: number; diasLiga: number; correo: string;
};
const api = (b?: object) => fetch("/api/mis-datos.php", b ? { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) } : { credentials: "same-origin" }).then((r) => r.json()).catch(() => null);
const ERR: Record<string, string> = { muchas: "Ya lo pediste varias veces hoy. Intenta mañana.", bloqueado: "Antes de cerrar hay algo que resolver (abajo).", zip: "No pudimos armar el archivo. Intenta en un rato." };

export default function MiCuenta() {
  const [e, setE] = useState<Estado | null>(null);
  const [zip, setZip] = useState<{ liga: string; fotos: number } | null>(null);
  const [msg, setMsg] = useState({ donde: "", t: "", mal: false });
  const [ocupado, setOcupado] = useState("");
  const [abrir, setAbrir] = useState(false);
  const [fotos, setFotos] = useState<"" | "dejar" | "borrar">("");
  const [entiendo, setEntiendo] = useState(false);
  useEffect(() => { api().then((j) => j?.ok && setE(j)); }, []);
  if (!e) return <p className="fx-muted">Cargando…</p>;

  const c = e.cuenta, totalFotos = c.fotosSpots + c.portafolio + c.venta;
  const preparar = async () => {
    setOcupado("zip"); setMsg({ donde: "zip", t: "", mal: false });
    const j = await api({ accion: "preparar" }); setOcupado("");
    if (j?.ok) { setE(j); setZip({ liga: j.zip, fotos: j.fotos }); setMsg({ donde: "zip", t: `Listo ✓ También te mandamos la liga a ${e.correo}.`, mal: false }); }
    else setMsg({ donde: "zip", t: ERR[j?.error] ?? "No se pudo. Intenta de nuevo.", mal: true });
  };
  const cerrar = async () => {
    setOcupado("cerrar"); setMsg({ donde: "cerrar", t: "", mal: false });
    const j = await api({ accion: "cerrar", fotos }); setOcupado("");
    if (j?.ok) { setE(j); setMsg({ donde: "cerrar", t: `Te mandamos un correo a ${e.correo}. Tu cuenta no se cierra hasta que lo confirmes desde ahí.`, mal: false }); }
    else { if (j?.bloqueos) setE({ ...e, bloqueos: j.bloqueos }); setMsg({ donde: "cerrar", t: ERR[j?.error] ?? "No se pudo. Intenta de nuevo.", mal: true }); }
  };
  const aviso = (donde: string) => msg.donde === donde && msg.t ? <p className={msg.mal ? "fx-cu-mal" : "fx-me-msg"} role="status">{msg.t}</p> : null;

  return (
    <section className="fx-me fx-cu">
      <div className="fx-card fx-cu-caja">
        <h2 className="fx-h3">Tus datos son tuyos</h2>
        <p className="fx-muted">Baja en un ZIP todas tus fotos y lo que has escrito en Hora Dorada: perfil, spots, rutas, talleres e inscripciones. Sirve como respaldo o para llevártelo a donde quieras.</p>
        <div className="fx-me-kpis fx-cu-kpis">
          <div><small>Fotos</small><b>{totalFotos}</b></div>
          <div><small>Spots y rutas</small><b>{c.spots + c.rutas}</b></div>
          <div><small>Talleres</small><b>{c.talleres}</b></div>
        </div>
        <div className="fx-cu-acc">
          <button type="button" className="fx-btn fx-btn-accent" disabled={!!ocupado} onClick={preparar}>{ocupado === "zip" ? "Armando tu archivo…" : "Bajar mis datos"}</button>
          {zip && <a className="fx-btn fx-btn-ghost" href={zip.liga}>Descargar ZIP ({zip.fotos} fotos)</a>}
        </div>
        <small className="fx-muted">La liga dura {e.diasLiga} días y sólo abre con tu cuenta.</small>
        {aviso("zip")}
      </div>

      <div className="fx-card fx-cu-caja fx-cu-cierre">
        {!abrir ? <>
          <h2 className="fx-h3">Cerrar mi cuenta</h2>
          <p className="fx-muted">Si te quieres ir, tú decides qué pasa con tus fotos. Te pedimos confirmarlo por correo y tienes {e.diasGracia} días para arrepentirte.</p>
          <button type="button" className="fx-btn fx-btn-ghost fx-cu-peligro" onClick={() => setAbrir(true)}>Quiero cerrar mi cuenta</button>
        </> : <>
          <h2 className="fx-h3">Antes de cerrar</h2>
          {e.bloqueos.length > 0 && <div className="fx-cu-bloqueo">{e.bloqueos.map((b) => <p key={b.clave}>{b.texto}</p>)}</div>}
          {!zip && <p className="fx-me-nota">¿Ya bajaste tus datos? Después de cerrar no podremos recuperarlos. <button type="button" className="fx-link-sutil" onClick={preparar}>Bajarlos ahora</button></p>}
          <p className="fx-cu-preg">¿Qué hacemos con tus {c.fotosSpots} fotos en spots?</p>
          <div className="fx-cu-opciones" role="radiogroup">
            <button type="button" role="radio" aria-checked={fotos === "dejar"} className={fotos === "dejar" ? "is-on" : ""} onClick={() => setFotos("dejar")}>
              <b>Déjalas en los spots</b><span>Siguen ayudando a otros fotógrafos, firmadas como «Fotógrafo de la comunidad», sin tu nombre ni liga a tu perfil.</span>
            </button>
            <button type="button" role="radio" aria-checked={fotos === "borrar"} className={fotos === "borrar" ? "is-on" : ""} onClick={() => setFotos("borrar")}>
              <b>Bórralas todas</b><span>Se borran junto con tu cuenta. Los spots siguen, pero sin tus fotos.</span>
            </button>
          </div>
          <ul className="fx-cu-pasa">
            <li>Tu perfil, portafolio, fotos a la venta, ligas y rutas propias se borran siempre.</li>
            <li>Los spots y datos que aportaste se quedan, sin tu nombre.</li>
            <li>Al confirmar, tu cuenta deja de verse y nadie puede entrar con ella. En {e.diasGracia} días se borra.</li>
            <li>Hasta ese día lo puedes deshacer desde el correo. <b>Después ya no se puede deshacer.</b></li>
          </ul>
          <label className="fx-cu-entiendo"><input type="checkbox" checked={entiendo} onChange={(x) => setEntiendo(x.target.checked)} /> Entiendo que pasados {e.diasGracia} días no se puede deshacer.</label>
          <div className="fx-cu-acc">
            <button type="button" className="fx-btn fx-btn-accent fx-cu-rojo" disabled={!fotos || !entiendo || e.bloqueos.length > 0 || !!ocupado} onClick={cerrar}>{ocupado === "cerrar" ? "Enviando…" : "Mandarme el correo para confirmar"}</button>
            <button type="button" className="fx-link-sutil" onClick={() => { setAbrir(false); setFotos(""); setEntiendo(false); }}>Mejor no</button>
          </div>
          {e.cierrePedido && !msg.t && <p className="fx-muted">Ya pediste el cierre el {e.cierrePedido.pedido.slice(0, 10)}: revisa tu correo para confirmarlo.</p>}
          {aviso("cerrar")}
        </>}
      </div>
    </section>
  );
}
