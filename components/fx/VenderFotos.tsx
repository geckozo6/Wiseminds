"use client";
// «Vender mis fotos»: sección propia. Todavía no hay pedidos ni cobros; aquí se arma el catálogo con lo que se necesita
// para vender con tranquilidad: la declaración de que las fotos son tuyas, el original en alta y la revisión del equipo.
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

export default function VenderFotos() {
  const [d, setD] = useState<Datos | null>(null);
  const [estado, setEstado] = useState("");
  const cargar = () => fetch("/api/venta.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.ok && setD(j)).catch(() => {});
  useEffect(() => { cargar(); }, []);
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

  return (
    <div className="fx-vf">
      <header className="fx-vf-cab">
        <p className="fx-rcp-eyebrow">Vender mis fotos · aún no abrimos pedidos</p>
        <h2 className="fx-vf-t">Arma tu catálogo de impresiones</h2>
        <p className="fx-muted">Todavía no vendemos: estamos preparando la imprenta y los cobros. Lo que subas aquí se revisa con calma y, cuando abramos, tu catálogo ya va a estar listo. No pagas nada por subirlas.</p>
        <ol className="fx-vf-pasos">
          <li className={d.declaracion ? "is-ok" : "is-ahora"}><b>1</b><span>Confirmas que son tuyas</span></li>
          <li className={d.fotos.length ? "is-ok" : d.declaracion ? "is-ahora" : ""}><b>2</b><span>Subes el original en alta</span></li>
          <li className={enCatalogo ? "is-ok" : d.fotos.length ? "is-ahora" : ""}><b>3</b><span>Lo revisamos y entra a tu catálogo</span></li>
        </ol>
      </header>

      {!d.declaracion ? <Declaracion alAceptar={setD} /> : (
        <>
          <section className="fx-rc-caja fx-vf-subir">
            <div className="fx-rc-cabeza"><h3 className="fx-h4">Sube tus originales</h3><span className="fx-muted fx-small">Declaraste como {d.declaracion.nombre} · {d.declaracion.fecha.slice(0, 10)}</span></div>
            <ul className="fx-vf-reglas">
              <li><b>JPG original</b>, como sale de tu cámara o de tu editor: sin recortar ni reducir.</li>
              <li><b>{reglas.minLargo} px</b> o más del lado largo y <b>{reglas.minMp} MP</b> o más. Hasta {reglas.maxMb} MB.</li>
              <li><b>Con sus datos de cámara</b> (EXIF). Nos ayudan a confirmar que es tuya.</li>
              <li>Si salen <b>personas reconocibles</b> o un <b>lugar privado</b>, necesitas su permiso por escrito.</li>
            </ul>
            <ZonaArchivos accept="image/jpeg" multiple onArchivos={subir} titulo="Arrastra aquí tus originales o haz clic" ayuda="Revisamos la resolución antes de subir: si no alcanza, te decimos." />
            {estado && <p className="fx-small fx-vf-estado" role="status">{estado}</p>}
          </section>

          {d.fotos.length > 0 && (
            <section>
              <div className="fx-rc-cabeza"><h3 className="fx-h4">Tu catálogo</h3><span className="fx-muted fx-small">{enCatalogo} lista{enCatalogo === 1 ? "" : "s"} · {d.fotos.length - enCatalogo} por revisar o sin aceptar</span></div>
              <ul className="fx-vf-lista">
                {d.fotos.map((f) => {
                  const [txt, cls] = ESTADO[f.estado] ?? [f.estado, ""];
                  return (
                    <li key={f.id}>
                      <img src={f.mini} alt="" loading="lazy" />
                      <div className="fx-vf-info">
                        <b>{f.titulo || "Sin título"}</b>
                        <span className="fx-small fx-muted">{f.ancho}×{f.alto} · {f.mp} MP · {f.mb} MB{f.camara ? ` · ${f.camara}` : ""}</span>
                        <span className="fx-small">Se puede imprimir hasta <b>{f.maxCm[0]}×{f.maxCm[1]} cm</b> con buena calidad.</span>
                        {f.estado === "rechazada" && f.motivo && <span className="fx-small fx-vf-motivo">{f.motivo}</span>}
                        {f.estado === "revision" && f.alertas.map((a) => ALERTA[a] && <span key={a} className="fx-small fx-vf-alerta">{ALERTA[a]}</span>)}
                      </div>
                      <div className="fx-vf-der">
                        <em className={`fx-mp-pill ${cls}`}>{txt}</em>
                        <button type="button" className="fx-link fx-small" onClick={() => retirar(f)}>Quitar</button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

// La declaración: qué afirmas al vender y qué pasa si alguien reclama. Se guarda con nombre, fecha, IP y navegador.
function Declaracion({ alAceptar }: { alAceptar: (d: Datos) => void }) {
  const [nombre, setNombre] = useState("");
  const [acepto, setAcepto] = useState(false);
  const [msg, setMsg] = useState("");
  const aceptar = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg("Guardando…");
    const { ok, j } = await enviar({ accion: "aceptar", nombre_legal: nombre.trim(), acepto: acepto ? "1" : "0" });
    if (ok && j) alAceptar(j as Datos); else setMsg((j as { error?: string })?.error === "nombre" ? "Escribe tu nombre completo (nombre y apellido)." : "No se pudo guardar.");
  };
  return (
    <form className="fx-rc-caja fx-vf-decl" onSubmit={aceptar}>
      <h3 className="fx-h4">Antes de vender: confirma que tus fotos son tuyas</h3>
      <p className="fx-small fx-muted">Cada foto que pongas a la venta la vas a declarar como tuya. Esto es lo que aceptas:</p>
      <ul className="fx-vf-decl-lista">
        <li>Soy quien tomó las fotos que subo para vender, o tengo los derechos para venderlas.</li>
        <li>Si en una foto salen personas reconocibles, tengo su permiso por escrito para venderla. Si se tomó en un lugar privado, tengo permiso del dueño.</li>
        <li>Las fotos no son de otra persona, no las descargué de internet y no infringen marcas ni derechos de nadie.</li>
        <li>Si alguien reclama que una foto es suya, Hora Dorada puede quitarla de la venta mientras se aclara y pedirme pruebas (el archivo original, otras tomas de la misma sesión).</li>
        <li>Si resulta que no era mía, respondo yo frente a quien reclame y Hora Dorada puede cerrar mi catálogo.</li>
        <li>Sigo siendo el autor: solo autorizo que se impriman y se vendan con mi crédito.</li>
      </ul>
      <label>Tu nombre completo <span className="fx-muted">(como aparece en tu identificación)</span>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={120} autoComplete="name" />
      </label>
      <label className="fx-check"><input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} /> Declaro que lo anterior es cierto.</label>
      <div className="fx-ru-botones">
        <button className="fx-btn fx-btn-accent" disabled={!acepto || nombre.trim().length < 5}>Aceptar y empezar</button>
        <span className="fx-small fx-muted" role="status">{msg}</span>
      </div>
    </form>
  );
}
