"use client";
// «Vender mis fotos»: sección propia. Todavía no hay pedidos ni cobros; aquí se arma el catálogo con lo que se necesita
// para vender con tranquilidad: la declaración de que las fotos son tuyas, el original en alta y la revisión del equipo.
// sin-encuadre: las fotos a la venta se muestran completas (es lo que se compra), no se recortan.
import { useEffect, useState } from "react";
import ZonaArchivos from "./ZonaArchivos";
import { reducir } from "./reducir";

type FotoV = {
  id: number; mini: string; titulo: string; ancho: number; alto: number; mp: number; maxCm: [number, number]; mb: number;
  camara: string; fecha: string; estado: string; motivo: string; alertas: string[];
};
type Datos = { declaracion: { nombre: string; fecha: string } | null; fotos: FotoV[]; reglas: { minLargo: number; minMp: number; maxMb: number; ppp: number } };

const ESTADO: Record<string, [string, string]> = {
  revision: ["En revisión", "is-rev"], aprobada: ["En tu catálogo", "is-on"], rechazada: ["No aceptada", "is-no"],
};
// Lo que vio la revisión automática, dicho para quien sube (no acusa: avisa qué le vamos a preguntar).
const ALERTA: Record<string, string> = {
  sin_camara: "El archivo no trae los datos de la cámara. Sube el JPG tal como salió de tu cámara o de tu editor, sin quitarle los metadatos.",
  sin_fecha: "No trae la fecha en que se tomó.",
  firma_otra: "El archivo dice que el autor es otra persona. Si es un error de tu cámara, cuéntanos al revisarla.",
  otra_cuenta: "Este mismo archivo ya está en otra cuenta. Te pediremos más pruebas de que es tuyo.",
};
const ERROR: Record<string, string> = {
  tipo: "Solo JPG.", chica: "Le falta resolución.", pesada: "Pesa demasiado.", repetida: "Esa foto ya está en tu catálogo.",
  declaracion: "Primero confirma que tus fotos son tuyas.", limite: "Muchas subidas seguidas; espera unos minutos.", archivo: "No se pudo leer el archivo.",
};

const enviar = async (campos: Record<string, string | Blob>, nombreArchivo = "foto.jpg") => {
  const f = new FormData();
  Object.entries(campos).forEach(([k, v]) => (v instanceof Blob ? f.append(k, v, k === "vista" ? "vista.jpg" : nombreArchivo) : f.append(k, v)));
  const r = await fetch("/api/venta.php", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
  if (r?.status === 413) return { ok: false, j: { error: "pesada" } as { error: string } };
  const j = r ? await r.json().catch(() => null) : null;
  return { ok: !!r?.ok && !!j?.ok, j };
};

// Mide la foto en el navegador antes de subirla: si no da la resolución, ni la mandamos.
const medir = (f: File) => createImageBitmap(f).then((b) => { const r = { w: b.width, h: b.height }; b.close(); return r; });

// Lo que ya le dice algo a quien vende: no «43 cm», sino para dónde alcanza.
const tamano = (cm: number) => (cm >= 90 ? "para una pared grande" : cm >= 60 ? "tamaño póster" : cm >= 40 ? "para un cuadro de sala" : cm >= 25 ? "tamaño carta" : "tamaño postal");

export default function VenderFotos() {
  const [d, setD] = useState<Datos | null>(null);
  const [estado, setEstado] = useState("");
  const [mias, setMias] = useState<string[]>([]);
  const cargar = () => fetch("/api/venta.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.ok && setD(j)).catch(() => {});
  useEffect(() => {
    cargar();
    // Para el cuadro de muestra usamos una foto tuya, si ya subiste alguna a un spot.
    fetch("/api/mi-perfil.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((j) => setMias((j?.misFotos ?? []).slice(0, 3).map((f: { mini: string }) => f.mini))).catch(() => {});
  }, []);
  if (!d) return <p className="fx-muted">Cargando…</p>;
  const { reglas } = d;

  const subir = async (archivos: File[]) => {
    const malas: string[] = [];
    for (const [i, f] of archivos.entries()) {
      setEstado(`Revisando ${i + 1} de ${archivos.length}…`);
      if (!/jpe?g$/i.test(f.type) && !/\.jpe?g$/i.test(f.name)) { malas.push(`${f.name}: ${ERROR.tipo}`); continue; }
      if (f.size > reglas.maxMb * 1048576) { malas.push(`${f.name}: pesa ${(f.size / 1048576).toFixed(0)} MB (máximo ${reglas.maxMb}).`); continue; }
      const m = await medir(f).catch(() => null);
      if (!m) { malas.push(`${f.name}: ${ERROR.archivo}`); continue; }
      if (Math.max(m.w, m.h) < reglas.minLargo || (m.w * m.h) / 1e6 < reglas.minMp) {
        malas.push(`${f.name}: mide ${m.w}×${m.h} (${((m.w * m.h) / 1e6).toFixed(1)} MP). Pedimos ${reglas.minLargo} px del lado largo y ${reglas.minMp} MP.`);
        continue;
      }
      setEstado(`Subiendo ${i + 1} de ${archivos.length} (${(f.size / 1048576).toFixed(0)} MB)…`);
      const vista = await reducir(f, 1600).catch(() => null);
      if (!vista) { malas.push(`${f.name}: ${ERROR.archivo}`); continue; }
      const { ok, j } = await enviar({ accion: "subir", original: f, vista, titulo: f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") }, f.name);
      if (ok && j) setD(j as Datos); else malas.push(`${f.name}: ${ERROR[(j as { error?: string })?.error ?? ""] ?? "No se pudo subir."}`);
    }
    setEstado(malas.length ? malas.join("\n") : "Listo ✓ La revisamos y te avisamos por correo.");
  };
  const retirar = async (f: FotoV) => {
    if (!confirm("¿Quitarla de tu catálogo? Borramos el original que subiste.")) return;
    const { ok, j } = await enviar({ accion: "retirar", id: String(f.id) });
    if (ok && j) setD(j as Datos); else alert("No se pudo.");
  };
  const enCatalogo = d.fotos.filter((f) => f.estado === "aprobada").length;
  const enRevision = d.fotos.filter((f) => f.estado === "revision").length;
  const paso = !d.declaracion ? 1 : !d.fotos.length ? 2 : 3;
  const cuadro = d.fotos.find((f) => f.estado !== "rechazada");
  const img = cuadro?.mini || mias[0];
  const ir = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="fx-vt">
      <section className="fx-vt-hero">
        <div className="fx-vt-hero-txt">
          <p className="fx-vt-eyebrow">Vender mis fotos · la tienda abre pronto</p>
          <h2>Tu foto, colgada en la sala de alguien.</h2>
          <p className="fx-vt-lead">Estamos armando la tienda de Hora Dorada. Subes el original una vez y quien compre elige cómo se la lleva:</p>
          <ul className="fx-vt-formas">
            <li><i aria-hidden="true">▣</i><span><b>Impresión</b> para colgarla. Nosotros la mandamos imprimir y la enviamos.</span></li>
            <li><i aria-hidden="true">↓</i><span><b>Archivo con licencia</b> para su web, revista o campaña, en alta y con tu crédito.</span></li>
            <li><i aria-hidden="true">+</i><span><b>O las dos.</b> Eso lo decide el cliente al comprar; tú no tienes que elegir nada.</span></li>
          </ul>
          <div className="fx-vt-cta">
            <button className="fx-btn fx-btn-accent" onClick={() => ir(paso === 1 ? "vt-firma" : "vt-subir")}>{paso === 1 ? "Empezar mi catálogo" : "Subir originales"}</button>
            <span className="fx-small fx-muted">Lo que revisemos antes de abrir sale a la venta el primer día.</span>
          </div>
        </div>
        <div className="fx-vt-pared" aria-hidden="true">
          <div className="fx-vt-marco"><div className="fx-vt-paspartu">{img ? <img src={img} alt="" /> : <i />}</div></div>
          <div className="fx-vt-luz" />
          <span className="fx-vt-medida">{cuadro ? `Hasta ${cuadro.maxCm[0]}×${cuadro.maxCm[1]} cm` : "Así se vería en una sala"}</span>
        </div>
      </section>

      <ol className="fx-vt-pasos">
        {[["Firmas que son tuyas", "Una vez, y queda guardado."], ["Subes el original", `JPG en alta, ${reglas.minMp} MP o más.`], ["Lo revisamos", "Te avisamos por correo y entra a tu catálogo."]].map(([t, x], i) => (
          <li key={t} className={i + 1 < paso || (i === 2 && enCatalogo > 0) ? "is-ok" : i + 1 === paso ? "is-ahora" : ""}>
            <b>{i + 1 < paso || (i === 2 && enCatalogo > 0) ? "✓" : i + 1}</b><span><strong>{t}</strong><small>{x}</small></span>
          </li>
        ))}
      </ol>

      {!d.declaracion ? <Declaracion alAceptar={setD} /> : (
        <>
          <section className="fx-vt-caja" id="vt-subir">
            <header className="fx-vt-cab">
              <div><h3>Sube tus originales</h3><p>Sube las que alguien colgaría en su casa: luz bonita, composición limpia, sin gente reconocible.</p></div>
              <span className="fx-vt-firmado">✍ Firmado por {d.declaracion.nombre}</span>
            </header>
            <ul className="fx-vt-reglas">
              <li><b>JPG original</b><span>sin recortar ni reducir</span></li>
              <li><b>{reglas.minLargo} px+</b><span>del lado largo</span></li>
              <li><b>{reglas.minMp} MP+</b><span>hasta {reglas.maxMb} MB</span></li>
              <li><b>Con EXIF</b><span>los datos de tu cámara</span></li>
            </ul>
            <ZonaArchivos accept="image/jpeg" multiple onArchivos={subir} titulo="Arrastra tus originales aquí o haz clic" ayuda="Medimos la resolución antes de subir: si no alcanza, te decimos y no la mandamos." />
            {estado && <p className="fx-small fx-vt-msg" role="status">{estado}</p>}
            <p className="fx-small fx-muted fx-vt-nota">¿Salen personas reconocibles o es un lugar privado? Necesitas su permiso por escrito para venderla.</p>
          </section>

          <section className="fx-vt-caja">
            <header className="fx-vt-cab">
              <div><h3>Tu catálogo</h3><p>{d.fotos.length ? `${enCatalogo} lista${enCatalogo === 1 ? "" : "s"} para vender · ${enRevision} en revisión` : "Aquí van a vivir tus fotos a la venta."}</p></div>
            </header>
            {d.fotos.length === 0 ? (
              <div className="fx-vt-vacio">
                {mias.length > 0 ? (
                  <>
                    <div className="fx-vt-vacio-fotos">{mias.map((m) => <div key={m} className="fx-vt-print"><div className="fx-vt-paspartu"><img src={m} alt="" loading="lazy" /></div></div>)}</div>
                    <div className="fx-vt-vacio-txt">
                      <b>Empieza por las que ya compartiste.</b>
                      <p>Estas ya las ve la comunidad en tus spots. Si tienes su original en alta, son las primeras candidatas para tu catálogo.</p>
                      <button className="fx-btn fx-btn-ghost fx-btn-chico" onClick={() => ir("vt-subir")}>Subir sus originales</button>
                    </div>
                  </>
                ) : (
                  <div className="fx-vt-vacio-txt">
                    <b>Tu primera foto va aquí.</b>
                    <p>Piensa en la que te han pedido más veces, o la que tú colgarías en tu casa. Con una basta para empezar.</p>
                    <button className="fx-btn fx-btn-ghost fx-btn-chico" onClick={() => ir("vt-subir")}>Subir mi primer original</button>
                  </div>
                )}
              </div>
            ) : (
              <ul className="fx-vt-grid">
                {d.fotos.map((f) => {
                  const [txt, cls] = ESTADO[f.estado] ?? [f.estado, ""];
                  const largo = Math.max(f.maxCm[0], f.maxCm[1]);
                  return (
                    <li key={f.id} className="fx-vt-print">
                      <div className="fx-vt-paspartu"><img src={f.mini} alt="" loading="lazy" /><em className={`fx-vt-estado ${cls}`}>{txt}</em></div>
                      <div className="fx-vt-info">
                        <b>{f.titulo || "Sin título"}</b>
                        <span className="fx-vt-tam">Hasta {f.maxCm[0]}×{f.maxCm[1]} cm · {tamano(largo)}</span>
                        <small>{f.ancho}×{f.alto} px · {f.mp} MP{f.camara ? ` · ${f.camara}` : ""}</small>
                        {f.estado === "rechazada" && f.motivo && <small className="fx-vt-aviso">{f.motivo}</small>}
                        {f.estado === "revision" && f.alertas.some((a) => ALERTA[a]) && (
                          <details className="fx-vt-alertas"><summary>Te vamos a preguntar algo</summary>{f.alertas.map((a) => ALERTA[a] && <p key={a}>{ALERTA[a]}</p>)}</details>
                        )}
                        <button type="button" className="fx-link fx-small" onClick={() => retirar(f)}>Quitar</button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

// La declaración, como firma: qué afirmas al vender y qué pasa si alguien reclama. Se guarda con nombre, fecha, IP y navegador.
const CLAUSULAS: [string, string][] = [
  ["Son mías", "Tomé las fotos que subo para vender, o tengo los derechos para venderlas."],
  ["Tengo permisos", "Si salen personas reconocibles, tengo su permiso por escrito. Si es un lugar privado, el del dueño."],
  ["No son de nadie más", "No las descargué de internet y no infringen marcas ni derechos de otros."],
  ["Si alguien reclama", "Hora Dorada puede pausarla mientras se aclara y pedirme pruebas: el original u otras tomas de la sesión."],
  ["Si no era mía", "Respondo yo frente a quien reclame, y Hora Dorada puede cerrar mi catálogo."],
  ["Sigo siendo el autor", "Solo autorizo que se impriman y se vendan, siempre con mi crédito."],
];

function Declaracion({ alAceptar }: { alAceptar: (d: Datos) => void }) {
  const [nombre, setNombre] = useState("");
  const [acepto, setAcepto] = useState(false);
  const [msg, setMsg] = useState("");
  const aceptar = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg("Guardando…");
    const { ok, j } = await enviar({ accion: "aceptar", nombre_legal: nombre.trim(), acepto: acepto ? "1" : "0" });
    if (ok && j) alAceptar(j as Datos); else setMsg((j as { error?: string })?.error === "nombre" ? "Escribe tu nombre completo (nombre y apellido)." : "No se pudo guardar.");
  };
  const hoy = new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });
  return (
    <form className="fx-vt-caja fx-vt-firma" id="vt-firma" onSubmit={aceptar}>
      <header className="fx-vt-cab"><div><h3>Firma que tus fotos son tuyas</h3><p>Es lo que hace que un comprador confíe en lo que compra, y lo que te protege si alguien copia tu trabajo.</p></div></header>
      <ol className="fx-vt-clausulas">{CLAUSULAS.map(([t, x]) => <li key={t}><b>{t}</b><span>{x}</span></li>)}</ol>
      <div className="fx-vt-hoja">
        <label className="fx-vt-linea">
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={120} autoComplete="name" placeholder="Tu nombre completo" aria-label="Tu nombre completo, como en tu identificación" />
          <small>Nombre completo, como en tu identificación · {hoy}</small>
        </label>
        <label className="fx-check"><input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} /> Declaro que lo anterior es cierto.</label>
        <div className="fx-vt-cta">
          <button className="fx-btn fx-btn-accent" disabled={!acepto || nombre.trim().length < 5}>Firmar y empezar</button>
          <span className="fx-small fx-muted" role="status">{msg}</span>
        </div>
      </div>
    </form>
  );
}
