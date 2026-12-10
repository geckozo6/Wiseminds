"use client";
// Equipo del back: mi perfil (con el que firmo lo que subo), el equipo (solo dueños lo administran) y la bitácora (admins).
import { useEffect, useState } from "react";
import { BuscarPerfil, cargarYo, type Perfil, type Yo } from "./SelectorAutor";

type Miembro = { correo: string; rol: "admin" | "moderador"; dueno: boolean; activo: boolean; perfil: Perfil | null; agregadoPor: string };
type Accion = { correo: string; rol: string; accion: string; detalle: string; fecha: string };
type Datos = { yo: Yo; equipo?: Miembro[]; acciones?: Accion[] };

const api = (init?: RequestInit) => fetch("/api/admin/equipo.php", { credentials: "same-origin", ...init }).then((r) => r.json()).catch(() => null);
const post = (body: unknown) => api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const ERRORES: Record<string, string> = { correo: "Ese correo no es válido.", rol: "Elige un rol.", dueno: "Los dueños se definen en config.php.", perfil: "Elige un perfil.", permiso: "Solo los dueños administran el equipo." };
const ROL: Record<string, string> = { admin: "Admin", moderador: "Moderador", dueno: "Dueño" };

const LigaPerfil = ({ p }: { p: Perfil | null }) => p
  ? (p.slug ? <a href={`/fotografos/comunidad/${p.slug}/`} target="_blank" rel="noopener">{p.nombre}</a> : <>{p.nombre}</>)
  : <span className="sl-muted">sin perfil (firma «Hora Dorada»)</span>;

export default function EquipoBo() {
  const [d, setD] = useState<Datos | null>(null);
  const [cambiarMio, setCambiarMio] = useState(false);
  const [nuevo, setNuevo] = useState<{ correo: string; rol: "admin" | "moderador"; perfil: Perfil | null }>({ correo: "", rol: "moderador", perfil: null });
  const [perfilDe, setPerfilDe] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { api().then((j) => j?.ok && setD(j)); }, []);
  const accion = async (body: Record<string, unknown>) => {
    setMsg("");
    const j = await post(body);
    if (j?.ok) { setD(j); cargarYo(true); return true; }
    setMsg(ERRORES[j?.error] ?? "No se pudo.");
    return false;
  };
  if (!d) return <p className="sl-muted">Cargando…</p>;

  return (
    <div className="bo-equipo">
      <section className="sl-card">
        <h3 className="bo-sub">Mi perfil</h3>
        <p>Entras como <b>{d.yo.correo}</b> · {d.yo.dueno ? "Dueño" : ROL[d.yo.rol]}. Lo que subes sale firmado por <LigaPerfil p={d.yo.perfil} />, salvo que elijas otra firma al subir.</p>
        {cambiarMio ? <BuscarPerfil onElegir={async (p) => { if (await accion({ accion: "mi_perfil", perfil: p.id })) setCambiarMio(false); }} placeholder="Busca tu perfil de la comunidad" />
          : <button className="sl-btn sl-btn-ghost" onClick={() => setCambiarMio(true)}>{d.yo.perfil ? "Cambiar mi perfil" : "Ligar mi perfil"}</button>}
        {d.yo.rol === "moderador" && <p className="sl-muted">Como moderador puedes revisar y aprobar, dar de alta y editar spots y rutas, subir fotos y ocultar lo que no deba verse. No se borra nada; los dueños reciben un resumen de lo que haces.</p>}
      </section>

      {d.equipo && (
        <section className="sl-card">
          <h3 className="bo-sub">Equipo</h3>
          <p className="sl-muted">Admin: todo el back. Moderador: spots, rutas y vistas (revisar, aprobar, alta, edición y ocultar; no borra). Los dueños vienen de config.php y no se quitan desde aquí.</p>
          <table className="bo-tabla">
            <thead><tr><th>Correo</th><th>Rol</th><th>Firma con</th><th>Acceso</th><th /></tr></thead>
            <tbody>
              {d.equipo.map((m) => (
                <tr key={m.correo}>
                  <td>{m.correo}<br /><small className="sl-muted">{m.dueno ? "config.php" : `agregó ${m.agregadoPor}`}</small></td>
                  <td>{m.dueno ? "Dueño" : (
                    <select value={m.rol} onChange={(e) => accion({ accion: "cambiar", correo: m.correo, rol: e.target.value })} aria-label="Rol">
                      <option value="moderador">Moderador</option><option value="admin">Admin</option>
                    </select>)}</td>
                  <td>
                    <LigaPerfil p={m.perfil} />{" "}
                    {perfilDe === m.correo
                      ? <BuscarPerfil onElegir={async (p) => { if (await accion({ accion: "cambiar", correo: m.correo, perfil: p.id })) setPerfilDe(null); }} />
                      : <button className="bo-link" onClick={() => setPerfilDe(m.correo)}>cambiar</button>}
                  </td>
                  <td>{m.dueno ? "Siempre" : <label className="bo-check"><input type="checkbox" checked={m.activo} onChange={(e) => accion({ accion: "cambiar", correo: m.correo, activo: e.target.checked })} /> {m.activo ? "Activo" : "Pausado"}</label>}</td>
                  <td>{!m.dueno && <button className="sl-btn sl-btn-ghost" onClick={() => confirm(`¿Quitarle el acceso a ${m.correo}? Lo que subió se queda con su firma.`) && accion({ accion: "quitar", correo: m.correo })}>Quitar acceso</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <form className="bo-equipo-alta" onSubmit={async (e) => { e.preventDefault(); if (await accion({ accion: "agregar", correo: nuevo.correo, rol: nuevo.rol, perfil: nuevo.perfil?.id ?? 0 })) setNuevo({ correo: "", rol: "moderador", perfil: null }); }}>
            <h4 className="bo-sub">Agregar a alguien</h4>
            <label>Correo<input type="email" required value={nuevo.correo} onChange={(e) => setNuevo({ ...nuevo, correo: e.target.value })} placeholder="con el que entrará al back" /></label>
            <label>Rol<select value={nuevo.rol} onChange={(e) => setNuevo({ ...nuevo, rol: e.target.value as "admin" | "moderador" })}><option value="moderador">Moderador</option><option value="admin">Admin</option></select></label>
            <div><span className="bo-etq">Firma con (opcional)</span>{nuevo.perfil ? <p><LigaPerfil p={nuevo.perfil} /> · <button type="button" className="bo-link" onClick={() => setNuevo({ ...nuevo, perfil: null })}>cambiar</button></p> : <BuscarPerfil onElegir={(p) => setNuevo({ ...nuevo, perfil: p })} placeholder="Si no eliges, se usa el perfil con su correo" />}</div>
            <button className="sl-btn sl-btn-primary" type="submit">Dar acceso</button>
            <small className="sl-muted">Le llega un correo con el link del back. Entra con su correo, sin contraseña.</small>
          </form>
        </section>
      )}
      {msg && <p className="q-alert" role="alert">{msg}</p>}

      {d.acciones && (
        <section className="sl-card">
          <h3 className="bo-sub">Bitácora</h3>
          <p className="sl-muted">Lo que hace el equipo en spots, rutas y accesos. A los dueños les llega por correo, una vez al día, el resumen de lo que hicieron los moderadores.</p>
          {d.acciones.length === 0 ? <p className="sl-muted">Todavía no hay movimientos.</p> : (
            <table className="bo-tabla">
              <thead><tr><th>Cuándo</th><th>Quién</th><th>Qué</th><th>Detalle</th></tr></thead>
              <tbody>{d.acciones.map((a, i) => <tr key={i}><td>{a.fecha}</td><td>{a.correo}<br /><small className="sl-muted">{ROL[a.rol] ?? a.rol}</small></td><td>{a.accion}</td><td>{a.detalle}</td></tr>)}</tbody>
            </table>
          )}
        </section>
      )}
    </div>
  );
}
