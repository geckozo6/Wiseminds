"use client";
// Quién firma lo que sube el equipo: su propio perfil (por omisión), otro perfil de la comunidad, un crédito escrito
// (alguien sin perfil) o la marca. Devuelve { autor, credito } tal como lo esperan las APIs:
// autor = "" (el mío) | "ninguno" (Hora Dorada) | id de perfil; credito = texto (si hay, manda sobre el autor).
import { useEffect, useState } from "react";

export type Perfil = { id: number; nombre: string; slug: string; sector: string };
export type Yo = { correo: string; rol: "admin" | "moderador"; dueno: boolean; perfil: Perfil | null };
export type Autoria = { autor: string; credito: string };

let yoP: Promise<Yo | null> | null = null;
export const cargarYo = (nuevo = false) => {
  if (!yoP || nuevo) yoP = fetch("/api/admin/equipo.php", { credentials: "same-origin" }).then((r) => r.json()).then((j) => (j.ok ? (j.yo as Yo) : null)).catch(() => null);
  return yoP;
};

export function BuscarPerfil({ onElegir, placeholder = "Busca por nombre o correo" }: { onElegir: (p: Perfil) => void; placeholder?: string }) {
  const [t, setT] = useState("");
  const [res, setRes] = useState<Perfil[]>([]);
  useEffect(() => {
    if (t.trim().length < 2) { setRes([]); return; }
    const k = setTimeout(() => {
      fetch(`/api/admin/equipo.php?perfiles=${encodeURIComponent(t.trim())}`, { credentials: "same-origin" }).then((r) => r.json()).then((j) => setRes(j.perfiles ?? [])).catch(() => setRes([]));
    }, 250);
    return () => clearTimeout(k);
  }, [t]);
  return (
    <div className="sa-buscar">
      <input value={t} onChange={(e) => setT(e.target.value)} placeholder={placeholder} aria-label="Buscar perfil" />
      {res.length > 0 && (
        <ul>
          {res.map((p) => <li key={p.id}><button type="button" onClick={() => { onElegir(p); setT(""); setRes([]); }}>{p.nombre} <small>{p.slug ? `/${p.slug}` : p.sector}</small></button></li>)}
        </ul>
      )}
      {t.trim().length >= 2 && res.length === 0 && <small className="sl-muted">Sin coincidencias.</small>}
    </div>
  );
}

// inicial: lo que ya tiene (para editar). Sin inicial, arranca en «mi perfil».
// sinTexto: para spots y rutas, que se atribuyen a un perfil o a la marca (el crédito escrito es solo para fotos).
export default function SelectorAutor({ inicial, onCambio, etiqueta = "Autor", sinTexto = false }: {
  inicial?: { clienteId: number | null; nombre?: string; credito?: string }; onCambio: (a: Autoria) => void; etiqueta?: string; sinTexto?: boolean;
}) {
  const [yo, setYo] = useState<Yo | null>(null);
  const arranque = (): { modo: string; perfil: Perfil | null; texto: string } => {
    if (!inicial) return { modo: "yo", perfil: null, texto: "" };
    if (inicial.credito) return { modo: "texto", perfil: null, texto: inicial.credito };
    if (!inicial.clienteId) return { modo: "ninguno", perfil: null, texto: "" };
    return { modo: "perfil", perfil: { id: inicial.clienteId, nombre: inicial.nombre ?? `Perfil ${inicial.clienteId}`, slug: "", sector: "" }, texto: "" };
  };
  const [e, setE] = useState(arranque);
  useEffect(() => { cargarYo().then(setYo); }, []);
  // Si el perfil elegido es el mío, se muestra como «mi perfil».
  useEffect(() => { if (yo?.perfil && e.modo === "perfil" && e.perfil?.id === yo.perfil.id) setE((x) => ({ ...x, modo: "yo" })); }, [yo, e.modo, e.perfil?.id]);

  const emitir = (x: typeof e) => {
    setE(x);
    if (x.modo === "texto") onCambio({ autor: "", credito: x.texto.trim() });
    else if (x.modo === "ninguno") onCambio({ autor: "ninguno", credito: "" });
    else if (x.modo === "perfil" && x.perfil) onCambio({ autor: String(x.perfil.id), credito: "" });
    else onCambio({ autor: "", credito: "" }); // «yo»: el servidor pone el perfil de quien sube
  };

  return (
    <div className="sa">
      <label className="sa-fila">
        <span>{etiqueta}</span>
        <select value={e.modo} onChange={(ev) => emitir({ ...e, modo: ev.target.value })}>
          <option value="yo">{yo?.perfil ? `Yo · ${yo.perfil.nombre}` : "Yo (liga tu perfil en Equipo)"}</option>
          <option value="perfil">{e.perfil && e.modo === "perfil" ? `Perfil · ${e.perfil.nombre}` : "Otro perfil de la comunidad…"}</option>
          {!sinTexto && <option value="texto">Crédito escrito (alguien sin perfil)…</option>}
          <option value="ninguno">Hora Dorada</option>
        </select>
      </label>
      {e.modo === "perfil" && <BuscarPerfil onElegir={(p) => emitir({ ...e, perfil: p })} placeholder={e.perfil ? `Cambiar: ${e.perfil.nombre}` : "Busca por nombre o correo"} />}
      {e.modo === "texto" && <input className="sa-texto" value={e.texto} maxLength={120} placeholder="Nombre de quien tomó la foto" onChange={(ev) => emitir({ ...e, texto: ev.target.value })} />}
    </div>
  );
}
