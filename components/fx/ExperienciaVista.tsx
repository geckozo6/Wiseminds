"use client";
// Ficha de una experiencia (/fotografos/experiencias/ver/?c=…): qué es, quién la da, fechas con cupo e inscripción con pago.
// El pago está en MODO PRUEBA: no se cobra nada; queda registrado como si se hubiera pagado, para probar todo el flujo
// (correos, panel de quien organiza, comisión en el back) antes de conectar el proveedor de pagos.
import ImgEncuadre from "./ImgEncuadre";
import Link from "next/link";
import { useEffect, useState } from "react";
import Migas from "./Migas";
import Compartir from "./Compartir";
import { diaCorto, diaLargo, donde, pesos, type Experiencia } from "./experiencias";

const ERR: Record<string, string> = {
  nombre: "Escribe tu nombre.", correo: "Revisa tu correo.", whatsapp: "Revisa tu WhatsApp (10 dígitos).", fecha: "Esa fecha ya no está disponible.",
  cupo: "Ya no hay lugares suficientes en esa fecha.", limite: "Demasiados intentos: espera unos minutos.",
};

export default function ExperienciaVista() {
  const [e, setE] = useState<Experiencia | null | false>(null);
  const [sel, setSel] = useState(0);
  const [lugares, setLugares] = useState(1);
  const [f, setF] = useState({ nombre: "", correo: "", whatsapp: "", sitio_web: "" });
  const [paso, setPaso] = useState<"elegir" | "datos" | "pagando" | "listo">("elegir");
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState<{ ref: string; total: number; cuando: string; lugares: number } | null>(null);
  // El código se lee ya montado: en la navegación del lado del cliente la dirección aún no cambia durante el primer render.
  const cargar = (codigo = new URLSearchParams(location.search).get("c") ?? "") => !codigo ? setE(false) : fetch(`/api/experiencias.php?c=${encodeURIComponent(codigo)}`, { credentials: "same-origin" }).then((r) => r.json()).then((j) => {
    if (!j.ok) return setE(false);
    setE(j.experiencia); document.title = `${j.experiencia.titulo} · ${j.experiencia.tipoTexto} | Hora Dorada`;
  }).catch(() => setE(false));
  useEffect(() => { cargar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (e === null) return <p className="fx-muted">Cargando…</p>;
  if (e === false) return <div className="fx-empty"><p>No encontramos esta experiencia (o ya no está publicada).</p><Link href="/fotografos/experiencias/" className="fx-btn fx-btn-accent">Ver talleres y salidas</Link></div>;

  const fecha = e.fechas[sel];
  const max = Math.min(10, fecha?.quedan ?? 0);
  const total = e.precio * lugares;
  const pagar = async () => {
    setMsg(""); setPaso("pagando");
    const r = await fetch("/api/inscripcion.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ c: e.codigo, fecha: fecha.fecha, hora: fecha.hora, lugares, ...f }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (j.ok) { setOk(j.inscripcion); setPaso("listo"); cargar(); return; }
    setMsg(ERR[j.error] ?? "No se pudo completar. Intenta de nuevo."); setPaso("datos");
    if (j.error === "cupo" || j.error === "fecha") cargar();
  };

  return (
    <article className="fx-exp">
      <Migas ruta={[{ href: "/fotografos/experiencias/", nombre: "Talleres y salidas" }, { nombre: e.titulo }]} />
      {e.publicada === false && <p className="fx-exp-aviso">Vista previa: esta experiencia todavía no está publicada ({e.estado ?? "borrador"}).</p>}
      <div className="fx-exp-grid">
        <div className="fx-exp-info">
          <div className="fx-exp-portada">{e.foto ? <ImgEncuadre src={e.foto} alt="" encuadre={e.encuadre} /> : <i />}</div>
          <p className="fx-eyebrow">{e.tipoTexto} · {e.nivelTexto}</p>
          <h1 className="fx-h1">{e.titulo}</h1>
          <p className="fx-exp-datos">
            <span>📍 {e.modalidad === "en_linea" ? "En línea (te mandan la liga al inscribirte)" : [e.lugar, donde(e)].filter(Boolean).join(" · ")}</span>
            {e.duracion && <span>⏱ {e.duracion}</span>}
            <span>👥 Cupo de {e.cupo}</span>
          </p>
          <div className="fx-exp-quien">
            {e.quien.avatar ? <img src={e.quien.avatar} alt="" /> : <i />}
            <div><small>Lo organiza</small>{e.quien.slug ? <Link href={`/fotografos/comunidad/${e.quien.slug}/`}>{e.quien.nombre}</Link> : <b>{e.quien.nombre}</b>}</div>
            <Compartir url={`/fotografos/experiencias/ver/?c=${e.codigo}`} corto={`/t/${e.codigo}`} frase={e.tipoTexto} titulo={e.titulo}
              sub={[fecha ? diaCorto(fecha.fecha) : "", donde(e)].filter(Boolean).join(" · ")} fotos={e.foto ? [e.foto] : []} clase="fx-btn fx-btn-ghost fx-compartir-btn" />
          </div>
          <div className="fx-exp-desc">{e.descripcion.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>
          {e.incluye && (
            <section className="fx-exp-incluye"><h2>Qué incluye</h2>
              <ul>{e.incluye.split(/\n|·|;/).map((x) => x.trim()).filter(Boolean).map((x) => <li key={x}>{x}</li>)}</ul></section>
          )}
          {e.spot && <p className="fx-exp-spot">Es en un spot del mapa: <Link href={`/fotografos/spots/${e.spot}/`}>ver el spot, sus fotos y la hora dorada →</Link></p>}
        </div>

        <aside className="fx-exp-caja">
          {paso === "listo" && ok ? (
            <div className="fx-exp-listo">
              <p className="fx-exp-check">✓</p>
              <h2>¡Tu lugar está apartado!</h2>
              <p>{ok.lugares} lugar{ok.lugares > 1 ? "es" : ""} · {ok.cuando}</p>
              <p className="fx-exp-total">{pesos(ok.total)}</p>
              <p className="fx-muted fx-small">Te mandamos la confirmación a tu correo. Referencia: <b>{ok.ref}</b></p>
              <p className="fx-exp-prueba">Modo prueba: no se hizo ningún cargo.</p>
              <button className="fx-btn fx-btn-ghost" onClick={() => { setPaso("elegir"); setOk(null); setLugares(1); }}>Apartar otro lugar</button>
            </div>
          ) : (
            <>
              <p className="fx-exp-precio">{pesos(e.precio)}{e.precio > 0 && <small> por persona</small>}</p>
              {e.fechas.length ? (
                <>
                  <p className="fx-exp-et">Elige la fecha</p>
                  <ul className="fx-exp-fechas">
                    {e.fechas.map((x, i) => (
                      <li key={x.fecha + x.hora}>
                        <button aria-pressed={sel === i} disabled={!x.quedan} onClick={() => { setSel(i); setLugares(1); }}>
                          <b>{diaCorto(x.fecha)}</b><span>{x.hora || "Horario por confirmar"}</span>
                          <em className={x.quedan <= 3 ? "is-pocos" : ""}>{x.quedan ? `${x.quedan} lugar${x.quedan > 1 ? "es" : ""}` : "Lleno"}</em>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {fecha && fecha.quedan > 0 && (
                    <>
                      <label className="fx-exp-lugares">Lugares
                        <span><button type="button" onClick={() => setLugares(Math.max(1, lugares - 1))} aria-label="Menos">−</button><b>{lugares}</b><button type="button" onClick={() => setLugares(Math.min(max, lugares + 1))} aria-label="Más" disabled={lugares >= max}>+</button></span>
                      </label>
                      {paso === "elegir" ? (
                        <button className="fx-btn fx-btn-accent fx-exp-cta" onClick={() => setPaso("datos")}>Apartar mi lugar · {pesos(total)}</button>
                      ) : (
                        <form className="fx-exp-form" onSubmit={(ev) => { ev.preventDefault(); pagar(); }}>
                          <p className="fx-exp-et">{diaLargo(fecha.fecha)}{fecha.hora ? `, ${fecha.hora}` : ""}</p>
                          <label>Nombre<input required value={f.nombre} onChange={(x) => setF({ ...f, nombre: x.target.value })} autoComplete="name" /></label>
                          <label>Correo<input required type="email" value={f.correo} onChange={(x) => setF({ ...f, correo: x.target.value })} autoComplete="email" /></label>
                          <label>WhatsApp <small>(opcional, para avisos del día)</small><input inputMode="tel" value={f.whatsapp} onChange={(x) => setF({ ...f, whatsapp: x.target.value })} autoComplete="tel" /></label>
                          <input className="fx-trampa" tabIndex={-1} autoComplete="off" value={f.sitio_web} onChange={(x) => setF({ ...f, sitio_web: x.target.value })} aria-hidden="true" />
                          <div className="fx-exp-tarjeta" aria-label="Pago">
                            <p><b>Pago con tarjeta</b><span className="fx-exp-prueba">Modo prueba</span></p>
                            <p className="fx-muted fx-small">Todavía no cobramos: al confirmar se aparta tu lugar como si hubieras pagado, sin cargo. Pronto aquí irá el pago seguro con tarjeta.</p>
                          </div>
                          <dl className="fx-exp-desglose"><dt>{lugares} × {pesos(e.precio)}</dt><dd>{pesos(total)}</dd></dl>
                          {msg && <p className="fx-exp-error" role="alert">{msg}</p>}
                          <button className="fx-btn fx-btn-accent fx-exp-cta" disabled={paso === "pagando"}>{paso === "pagando" ? "Procesando…" : `Confirmar y pagar ${pesos(total)}`}</button>
                          <button type="button" className="fx-exp-volver" onClick={() => setPaso("elegir")}>← Cambiar fecha o lugares</button>
                        </form>
                      )}
                    </>
                  )}
                </>
              ) : <p className="fx-muted">Las fechas se anuncian pronto.</p>}
            </>
          )}
        </aside>
      </div>
    </article>
  );
}
