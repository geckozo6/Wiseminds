"use client";
// Panel: las rutas que armó la persona, con su estado y sus vistas. Si dejó una a medias antes de entrar, se ofrece retomarla.
import Link from "next/link";
import CompartirRutaU from "./CompartirRutaU";
import { useEffect, useState } from "react";
import { estadosRuta, urlRutaU, type RutaU } from "@/lib/rutasUsuario";

export default function MisRutas() {
  const [rutas, setRutas] = useState<RutaU[] | null>(null);
  const [perfil, setPerfil] = useState("");
  const [borrador, setBorrador] = useState<{ clave: string; titulo: string; n: number } | null>(null);
  useEffect(() => {
    fetch("/api/rutas-usuario.php?mias=1", { credentials: "same-origin" }).then((r) => r.json()).then((j) => { setRutas(j.ok ? j.rutas : []); setPerfil(j.perfil ?? ""); }).catch(() => setRutas([]));
    try {
      const b = JSON.parse(localStorage.getItem("fx-ruta-borrador") ?? "null");
      if (b?.datos?.paradas?.length) setBorrador({ clave: b.clave ?? "", titulo: b.datos.titulo, n: b.datos.paradas.length });
    } catch { /* nada */ }
  }, []);
  // Todas salen en tu perfil público (oficiales o no); aquí escondes las que no quieras mostrar.
  const enPerfil = async (r: RutaU, mostrar: boolean) => {
    setRutas((xs) => xs && xs.map((x) => (x.codigo === r.codigo ? { ...x, enPerfil: mostrar } : x)));
    const f = new FormData(); f.append("accion", "perfil"); f.append("codigo", r.codigo); f.append("mostrar", mostrar ? "1" : "");
    const ok = await fetch("/api/rutas-usuario.php", { method: "POST", body: f, credentials: "same-origin" }).then((x) => x.ok).catch(() => false);
    if (!ok) { alert("No se pudo cambiar."); setRutas((xs) => xs && xs.map((x) => (x.codigo === r.codigo ? { ...x, enPerfil: !mostrar } : x))); }
  };
  return (
    <section className="fx-mr">
      <div className="fx-mr-cabeza">
        <p className="fx-muted">Arma rutas con spots del mapa y compártelas con su link. Si una queda buena, pide que sea oficial y sale en las rutas de Hora Dorada.</p>
        <Link href="/fotografos/rutas/armar/" className="fx-btn fx-btn-light">+ Arma una ruta</Link>
      </div>
      {borrador && (
        <p className="fx-ar-aviso">Tienes una ruta a medias{borrador.titulo ? ` («${borrador.titulo}»)` : ""} con {borrador.n} {borrador.n === 1 ? "parada" : "paradas"}. <Link href={`/fotografos/rutas/armar/${borrador.clave}`}>Retomarla →</Link></p>
      )}
      {rutas === null ? <p className="fx-muted">Cargando…</p> : !rutas.length ? <p className="fx-muted">Todavía no armas ninguna ruta. Puedes empezar de cero o remezclar una de las <Link href="/fotografos/rutas/">rutas de Hora Dorada</Link>.</p> : (
        <ul className="fx-mr-lista">
          {rutas.map((r) => (
            <li key={r.codigo}>
              <div>
                <Link href={urlRutaU(r.codigo)}><b>{r.titulo}</b></Link>
                <small className="fx-muted">{r.n} paradas · {estadosRuta[r.estado]} · actualizada {r.actualizado}</small>
                {r.motivo && r.estado === "link" && <small>Para ser oficial le falta: {r.motivo}</small>}
                <label className="fx-check fx-small"><input type="checkbox" checked={r.enPerfil !== false} onChange={(e) => enPerfil(r, e.target.checked)} /> Mostrarla en {perfil ? <Link href={`/fotografos/comunidad/${perfil}/`}>mi perfil</Link> : "mi perfil"}</label>
              </div>
              <span className="fx-mr-vistas"><b>{r.vistas?.total ?? 0}</b> vistas<small className="fx-muted">{r.vistas?.d30 ?? 0} en 30 días</small></span>
              <span className="fx-mr-acciones"><CompartirRutaU ruta={r} clase="fx-btn fx-btn-ghost fx-compartir-btn" /><Link href={urlRutaU(r.codigo)} className="fx-link-sutil">Ver</Link><Link href={`/fotografos/rutas/armar/?c=${r.codigo}`} className="fx-link-sutil">Editar</Link></span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
