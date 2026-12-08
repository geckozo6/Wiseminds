"use client";

import { useEffect, useRef, useState } from "react";
import { fx } from "@/lib/fotografos";
import { revisarTexto, sector } from "@/lib/sitiolisto";

type Perfil = Record<string, string>;
type Foto = { id: number; url: string; mini: string; portada: boolean; ancho: number; alto: number };
type Yo = { correo: string; estado: string; publico: boolean; perfil: Perfil; fotos: Foto[] };

const api = (ruta: string, init?: RequestInit) => fetch(`/api/${ruta}`, { credentials: "same-origin", ...init });
const json = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const errores: Record<string, string> = {
  slug: "La dirección solo admite minúsculas, números y guiones (3 a 40).",
  slug_ocupado: "Esa dirección ya la usa alguien más.",
  precio: "El precio va en números, sin signos.",
  maximo: "Llegaste al máximo de 40 fotos.",
  tipo: "Solo fotos JPG, PNG o WebP.",
};

// Reduce la foto en el navegador antes de subirla (más rápido y sin chocar con los límites del hosting).
async function reducir(archivo: File, lado = 2400): Promise<Blob> {
  const bmp = await createImageBitmap(archivo);
  const k = Math.min(1, lado / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error("imagen"))), "image/jpeg", 0.9));
}

export default function Panel() {
  const [yo, setYo] = useState<Yo | null | undefined>(undefined);
  const [error, setError] = useState("");

  const cargar = async () => {
    const r = await api("yo.php").catch(() => null);
    setYo(r && r.ok ? await r.json() : null);
  };
  useEffect(() => {
    if (new URLSearchParams(location.search).get("error") === "enlace") setError("El enlace venció o ya se usó. Pide uno nuevo.");
    cargar();
  }, []);

  if (yo === undefined) return <p className="fx-muted">Cargando…</p>;
  if (yo === null) return <Entrar aviso={error} />;
  return <Cuenta yo={yo} setYo={setYo} />;
}

function Entrar({ aviso }: { aviso: string }) {
  const [correo, setCorreo] = useState("");
  const [listo, setListo] = useState(false);
  const [error, setError] = useState(aviso);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const r = await api("acceso.php", json({ correo })).catch(() => null);
    if (r?.ok) setListo(true);
    else setError("No se pudo enviar. Intenta de nuevo en un momento.");
  };
  return (
    <div className="fx-login">
      <h1 className="fx-h1">Tu panel</h1>
      {listo ? (
        <p className="fx-lead fx-lead-dark" role="status">Si tu correo está dado de alta, te llegó un enlace para entrar. Vence en 15 minutos. Revisa también tu carpeta de spam.</p>
      ) : (
        <form onSubmit={enviar} className="fx-book">
          <p className="fx-muted">Te mandamos un enlace a tu correo para entrar, sin contraseña.</p>
          <label>Correo<input type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} autoComplete="email" /></label>
          {error && <p className="q-alert" role="alert">{error}</p>}
          <button type="submit" className="fx-btn fx-btn-accent">Enviarme el enlace</button>
        </form>
      )}
    </div>
  );
}

function Cuenta({ yo, setYo }: { yo: Yo; setYo: (y: Yo | null) => void }) {
  const [tab, setTab] = useState<"perfil" | "fotos">("perfil");
  const salir = async () => { await api("salir.php", json({})); setYo(null); };
  const enlace = yo.perfil.slug ? `/f/${yo.perfil.slug}/` : "";
  return (
    <div>
      <div className="fx-detail-head">
        <div>
          <p className="fx-eyebrow">{yo.correo}</p>
          <h1 className="fx-h1">{yo.perfil.nombre || "Tu panel"}</h1>
        </div>
        <div className="fx-detail-actions">
          {enlace && <a className="fx-btn fx-btn-ghost" href={`/fotografos/perfil/?u=${yo.perfil.slug}`} target="_blank">{yo.publico ? "Ver mi página" : "Vista previa"}</a>}
          <button className="fx-btn fx-btn-ghost" onClick={salir}>Salir</button>
        </div>
      </div>
      {!yo.publico && <p className="q-note">Tu página aún no es pública. Cuando esté lista, la publicamos en wiseminds.mx{enlace || "/f/tu-nombre/"}.</p>}
      <div className="fx-tabs" role="tablist">
        <button role="tab" aria-selected={tab === "perfil"} onClick={() => setTab("perfil")}>Perfil</button>
        <button role="tab" aria-selected={tab === "fotos"} onClick={() => setTab("fotos")}>Fotos <span>{yo.fotos.length}</span></button>
      </div>
      {tab === "perfil" ? <EditarPerfil yo={yo} setYo={setYo} /> : <Fotos yo={yo} setYo={setYo} />}
    </div>
  );
}

const campos: { k: string; label: string; area?: boolean; help?: string; opciones?: string[] }[] = [
  { k: "nombre", label: "Nombre o estudio" },
  { k: "slug", label: "Dirección de tu página", help: "Ej. mariana-soto → /f/mariana-soto/" },
  { k: "especialidad", label: "Especialidad", opciones: ["Paisaje y viaje", "Retrato", "Bodas", "Calle", "Dron", "Producto", "Moda", "Otra"] },
  { k: "ciudad", label: "Ciudad" },
  { k: "frase", label: "Frase principal" },
  { k: "descripcion", label: "Tu estilo y cómo trabajas", area: true },
  { k: "precio", label: "Sesiones desde (MXN)", help: "Solo números" },
  { k: "anticipo", label: "Anticipo para apartar", opciones: ["30 %", "50 %", "100 %"] },
  { k: "instagram", label: "Instagram" },
  { k: "whatsapp", label: "WhatsApp", help: "10 dígitos; aparece como botón de contacto" },
];

function EditarPerfil({ yo, setYo }: { yo: Yo; setYo: (y: Yo) => void }) {
  const [p, setP] = useState<Perfil>(yo.perfil);
  const [estado, setEstado] = useState("");
  const avisos = revisarTexto(sector("fotografos").reglas, `${p.frase ?? ""}. ${p.descripcion ?? ""}`);
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEstado("Guardando…");
    const r = await api("perfil.php", json(p)).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) { setYo({ ...yo, perfil: d.perfil }); setP(d.perfil); setEstado("Guardado ✓"); }
    else setEstado(errores[d.error] ?? "No se pudo guardar.");
  };
  return (
    <form className="q-panel fx-form" onSubmit={guardar}>
      <fieldset>
        {campos.map((c) => (
          <label key={c.k}>
            {c.label}
            {c.opciones ? (
              <select value={p[c.k] ?? ""} onChange={(e) => setP({ ...p, [c.k]: e.target.value })}>
                <option value="">Elige una</option>
                {c.opciones.map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : c.area ? (
              <textarea rows={5} value={p[c.k] ?? ""} onChange={(e) => setP({ ...p, [c.k]: e.target.value })} />
            ) : (
              <input value={p[c.k] ?? ""} onChange={(e) => setP({ ...p, [c.k]: c.k === "slug" ? e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") : e.target.value })} />
            )}
            {c.help && <small>{c.help}</small>}
          </label>
        ))}
        {avisos.length > 0 && <div className="q-alert" role="alert"><strong>Ajusta esto:</strong><ul>{avisos.map((a) => <li key={a.why}>{a.why}</li>)}</ul></div>}
        <div className="fx-form-actions">
          <button type="submit" className="fx-btn fx-btn-accent" disabled={avisos.length > 0}>Guardar</button>
          <span className="fx-muted" role="status">{estado}</span>
        </div>
      </fieldset>
    </form>
  );
}

function Fotos({ yo, setYo }: { yo: Yo; setYo: (y: Yo) => void }) {
  const [estado, setEstado] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const accion = async (datos: FormData) => {
    const r = await api("fotos.php", { method: "POST", body: datos }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) setYo({ ...yo, fotos: d.fotos });
    return r?.ok ? "" : errores[d.error] ?? "No se pudo.";
  };
  const subir = async (lista: FileList | null) => {
    if (!lista?.length) return;
    let fallas = 0;
    for (const [i, f] of [...lista].entries()) {
      setEstado(`Subiendo ${i + 1} de ${lista.length}…`);
      const datos = new FormData();
      datos.append("accion", "subir");
      try { datos.append("foto", await reducir(f), "foto.jpg"); } catch { fallas++; continue; }
      const e = await accion(datos);
      if (e) { fallas++; setEstado(e); if (e === errores.maximo) break; }
    }
    setEstado(fallas ? `Listo, ${fallas} no se pudieron subir.` : "Listo ✓");
    if (input.current) input.current.value = "";
  };
  const sobre = (id: number, a: "borrar" | "portada") => {
    const d = new FormData();
    d.append("accion", a);
    d.append("id", String(id));
    accion(d).then(setEstado);
  };
  return (
    <div>
      <label className="fx-drop">
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => subir(e.target.files)} />
        <b>Sube tus fotos</b>
        <span className="fx-muted">JPG, PNG o WebP. Las reducimos y les quitamos los datos de ubicación. Máximo 40.</span>
      </label>
      <p className="fx-muted" role="status">{estado}</p>
      {yo.fotos.length === 0 ? (
        <p className="fx-empty">Aún no subes fotos. La primera que subas será la portada.</p>
      ) : (
        <div className="fx-fotos">
          {yo.fotos.map((f) => (
            <figure key={f.id} className={f.portada ? "is-portada" : ""}>
              <img src={f.mini} alt="" loading="lazy" />
              <figcaption>
                {f.portada ? <span>Portada</span> : <button type="button" onClick={() => sobre(f.id, "portada")}>Hacer portada</button>}
                <button type="button" onClick={() => confirm("¿Borrar esta foto?") && sobre(f.id, "borrar")}>Borrar</button>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
