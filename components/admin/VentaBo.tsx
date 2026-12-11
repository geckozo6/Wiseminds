"use client";
// Backoffice: fotos para vender. Antes de que una foto entre al catálogo, alguien del equipo confirma que es de quien la sube:
// mira las alertas automáticas, los datos de cámara, el historial de la cuenta y, si hace falta, descarga el original.
import { useEffect, useState } from "react";

type Foto = {
  id: number; mini: string; titulo: string; ancho: number; alto: number; mb: number; exif: Record<string, string>; alertas: string[];
  estado: string; motivo: string; creado: string;
  cuenta: { nombre: string; correo: string; slug: string; alta: string; publicadas: number; declaracion: { nombre: string; fecha: string } | null };
};
const ALERTA: Record<string, string> = {
  sin_camara: "Sin datos de cámara", sin_fecha: "Sin fecha de toma", firma_otra: "El EXIF dice otro autor", otra_cuenta: "El mismo archivo está en otra cuenta",
};
const EXIF: [string, string][] = [["camara", "Cámara"], ["fecha", "Tomada"], ["autor", "Autor"], ["copyright", "Copyright"], ["programa", "Programa"], ["serie", "Serie"]];
const api = (init?: RequestInit) => fetch("/api/admin/venta.php", { credentials: "same-origin", ...init }).then((r) => r.json());

export default function VentaBo() {
  const [fotos, setFotos] = useState<Foto[] | null>(null);
  const cargar = () => api().then((j) => setFotos(j.ok ? j.fotos : [])).catch(() => setFotos([]));
  useEffect(() => { cargar(); }, []);
  if (!fotos) return <p className="sl-muted">Cargando…</p>;
  const decidir = async (f: Foto, accion: "aprobar" | "rechazar") => {
    const motivo = accion === "rechazar" ? prompt("¿Por qué no se acepta? (le llega por correo)", f.alertas.includes("otra_cuenta") ? "No pudimos confirmar que la foto es tuya." : "") : "";
    if (motivo === null || (accion === "rechazar" && !motivo.trim())) return;
    const j = await api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion, id: f.id, motivo }) });
    if (j.ok) cargar(); else alert("No se pudo.");
  };
  const pend = fotos.filter((f) => f.estado === "revision");
  return (
    <div className="bo-completar">
      <h2 className="bo-subtitulo">Fotos para vender por revisar <span className="bo-num">{pend.length}</span></h2>
      <p className="sl-muted">Aún no hay pedidos: esto arma los catálogos. Aprueba solo si te convence que la foto es de quien la sube. Las alertas no deciden; te dicen dónde mirar. Si dudas, pide por correo otras tomas de la misma sesión o el RAW.</p>
      {!fotos.length && <p className="sl-muted">No hay fotos.</p>}
      <ul className="bo-venta">
        {fotos.map((f) => (
          <li key={f.id} className={f.estado !== "revision" ? "is-hecho" : ""}>
            <a href={`/api/admin/venta.php?original=${f.id}`} target="_blank" rel="noopener" title="Abrir el original"><img src={f.mini} alt="" /></a>
            <div>
              <b>{f.titulo || "Sin título"}</b> <span className="sl-muted">{f.ancho}×{f.alto} · {f.mb} MB · {f.creado.slice(0, 10)}</span>
              <p className="sl-muted">
                {f.cuenta.nombre} · {f.cuenta.correo} · cuenta desde {f.cuenta.alta} · {f.cuenta.publicadas} fotos publicadas en spots
                {f.cuenta.slug && <> · <a href={`/fotografos/comunidad/${f.cuenta.slug}/`} target="_blank" rel="noopener">perfil ↗</a></>}
              </p>
              <p className="sl-muted">Declaró como <b>{f.cuenta.declaracion?.nombre ?? "—"}</b> el {f.cuenta.declaracion?.fecha ?? "—"}</p>
              {f.alertas.length > 0 && <p>{f.alertas.map((a) => <span key={a} className="bo-badge">{ALERTA[a] ?? a}</span>)}</p>}
              <dl className="bo-exif">{EXIF.filter(([k]) => f.exif[k]).map(([k, t]) => <div key={k}><dt>{t}</dt><dd>{f.exif[k]}</dd></div>)}</dl>
              {f.estado === "revision" ? (
                <div className="bo-acciones">
                  <button className="sl-btn sl-btn-primary" onClick={() => decidir(f, "aprobar")}>Aprobar</button>
                  <button className="sl-btn sl-btn-ghost" onClick={() => decidir(f, "rechazar")}>No aceptar</button>
                  <a className="sl-btn sl-btn-ghost" href={`/api/admin/venta.php?original=${f.id}`} target="_blank" rel="noopener">Ver original</a>
                </div>
              ) : <p className="sl-muted">{f.estado === "aprobada" ? "✓ Aprobada" : `No aceptada: ${f.motivo}`}</p>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
