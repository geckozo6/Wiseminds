"use client";
// «¿El nombre o la ubicación están mal?» en la ficha de un spot.
// Equipo (admin o moderador): liga directa al editor del back, donde se corrige al momento (nombre, liga de Maps, pin y,
// si hace falta, la dirección de la página). Comunidad: propone la corrección y el equipo la aplica o no.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { coordsDeLiga, enMexico } from "@/lib/coordsGoogle";
import { errSpot } from "@/lib/spots";

const Mapa = dynamic(() => import("./Mapa"), { ssr: false });
type Mia = { nombre: string | null; lat: string | null; lng: string | null; google: string | null; nota: string } | null;
const ERR: Record<string, string> = { nada: "Cambia el nombre, la liga o mueve el pin.", nombre: "El nombre es muy corto.", fuera: errSpot.fuera ?? "Esa ubicación no está en México.",
  sesion: "Entra a tu cuenta para proponer.", limite: "Demasiados intentos; prueba más tarde." };

export default function CorregirSpot({ s }: { s: { id: number; slug: string; nombre: string; lat: number | null; lng: number | null; pinAprox?: boolean } }) {
  const [info, setInfo] = useState<{ sesion: boolean; equipo: boolean; mia: Mia } | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState(s.nombre);
  const [liga, setLiga] = useState("");
  const [pin, setPin] = useState<[number, number] | null>(s.lat !== null ? [s.lat, s.lng!] : null);
  const [nota, setNota] = useState("");
  const [msg, setMsg] = useState("");
  const [listo, setListo] = useState(false);
  useEffect(() => {
    fetch(`/api/spot-correccion.php?spot=${s.id}`, { credentials: "same-origin" }).then((r) => r.json()).then((j) => {
      if (!j?.ok) return;
      setInfo(j);
      // Desde «Spots por completar» (pin por confirmar) llega con #corregir: se abre el formulario.
      if (location.hash === "#corregir" && j.sesion && !j.equipo) { setAbierto(true); setTimeout(() => document.getElementById("corregir")?.scrollIntoView({ block: "center" }), 300); }
      if (j.mia) { if (j.mia.nombre) setNombre(j.mia.nombre); if (j.mia.lat) setPin([+j.mia.lat, +j.mia.lng]); setLiga(j.mia.google ?? ""); setNota(j.mia.nota ?? ""); }
    }).catch(() => {});
  }, [s.id]);
  if (!info) return null;

  if (info.equipo) return (
    <p className="fx-corregir fx-small"><a href={`/admin/?tab=spots&s=${s.slug}`} target="_blank" rel="noopener">Editar este spot en el back ↗</a>
      <span className="fx-muted"> · nombre, liga de Maps, pin y dirección</span></p>
  );

  // La liga de Google mueve el pin (las cortas, maps.app.goo.gl, las resuelve el servidor).
  const usarLiga = async (t: string) => {
    setMsg("");
    if (!t.trim()) return;
    const local = coordsDeLiga(t);
    if (local) return enMexico(...local) ? setPin(local) : setMsg(ERR.fuera);
    const f = new FormData(); f.append("accion", "resolver"); f.append("url", t.trim());
    const j = await fetch("/api/mis-spots.php", { method: "POST", body: f, credentials: "same-origin" }).then((r) => r.json()).catch(() => null);
    if (j?.ok) setPin([j.lat, j.lng]); else setMsg("No pude sacar la ubicación de esa liga: mueve el pin a mano.");
  };
  const enviar = async () => {
    setMsg("");
    const j = await fetch("/api/spot-correccion.php", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ spot: s.id, nombre: nombre.trim(), google: liga.trim(), lat: pin?.[0] ?? null, lng: pin?.[1] ?? null, nota: nota.trim() }) }).then((r) => r.json()).catch(() => null);
    if (j?.ok) { setListo(true); setAbierto(false); } else setMsg(ERR[j?.error] ?? "No se pudo enviar.");
  };

  if (!abierto) return (
    <p className="fx-corregir fx-small" id="corregir">
      {listo || info.mia ? <>Tu corrección está en revisión. </> : s.pinAprox ? <><b>El pin de este lugar es aproximado.</b> ¿Sabes dónde está exactamente? </> : <>¿El nombre o la ubicación están mal? </>}
      {info.sesion
        ? <button type="button" className="fx-link-btn" onClick={() => setAbierto(true)}>{listo || info.mia ? "Cambiarla" : "Propón la corrección"}</button>
        : <><Link href="/fotografos/cuenta/">Entra</Link> para proponer la corrección.</>}
    </p>
  );
  return (
    <div className="fx-corregir-form" id="corregir">
      <h2 className="fx-h4">Corregir nombre o ubicación</h2>
      <p className="fx-muted fx-small">La revisamos antes de publicarla. Si el lugar es otro, mejor agrégalo como spot nuevo.</p>
      <label>Nombre<input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={120} /></label>
      <label>Liga de Google Maps del lugar correcto<input value={liga} onChange={(e) => setLiga(e.target.value)} onBlur={(e) => usarLiga(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); usarLiga(liga); } }} placeholder="https://maps.app.goo.gl/… (opcional)" /></label>
      <Mapa pin={pin} onPin={(lat, lng) => setPin([+lat.toFixed(6), +lng.toFixed(6)])} alto={260} ajustar={false} />
      <p className="fx-muted fx-small">Arrastra el pin o toca el mapa donde está de verdad.</p>
      <label>¿Qué está mal? (opcional)<textarea value={nota} onChange={(e) => setNota(e.target.value)} maxLength={300} rows={2} placeholder="Ej. el pin cae a 7 km del pueblo" /></label>
      {msg && <p role="alert" className="fx-error-subir">{msg}</p>}
      <div className="fx-corregir-botones">
        <button type="button" className="fx-btn fx-btn-light" onClick={enviar}>Enviar corrección</button>
        <button type="button" className="fx-btn fx-btn-ghost" onClick={() => setAbierto(false)}>Cancelar</button>
      </div>
    </div>
  );
}
