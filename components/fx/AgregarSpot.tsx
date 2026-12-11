"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { accesos, categorias, entidades, errSpot, luces } from "@/lib/spots";
import { coordsDeLiga, enMexico } from "@/lib/coordsGoogle";
import { reducir } from "./reducir";
import { huella } from "@/lib/huella";
import ZonaArchivos from "./ZonaArchivos";
import TusDerechos from "./TusDerechos";
import Encuadre from "./Encuadre";

type Previa = { archivo: File; url: string; encuadre: string | null; vista: string };

const Mapa = dynamic(() => import("./Mapa"), { ssr: false, loading: () => <div className="fx-mapa fx-mapa-carga" style={{ height: 380 }} /> });

const vacio = { nombre: "", ciudad: "", entidad: "", categoria: "", luz: "", acceso: "", costo: "", descripcion: "" };

// Formulario para proponer un spot. Queda pendiente hasta que lo revisamos.
export default function AgregarSpot({ alTerminar }: { alTerminar: () => void }) {
  const [d, setD] = useState(vacio);
  const [pin, setPin] = useState<[number, number] | null>(null);
  const [liga, setLiga] = useState("");
  const [fotos, setFotos] = useState<Previa[]>([]);
  const [ajustando, setAjustando] = useState<number | null>(null);
  const [derechos, setDerechos] = useState(false);
  const [anonimo, setAnonimo] = useState(false);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const set = (k: keyof typeof vacio) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setD({ ...d, [k]: e.target.value });

  const usarLiga = async () => {
    setError("");
    const local = coordsDeLiga(liga);
    if (local) return enMexico(...local) ? setPin(local) : setError(errSpot.fuera);
    const f = new FormData();
    f.append("accion", "resolver");
    f.append("url", liga.trim());
    const r = await fetch("/api/mis-spots.php", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
    const j = r ? await r.json().catch(() => null) : null;
    if (j?.ok) setPin([j.lat, j.lng]);
    else setError(errSpot[j?.error] ?? errSpot.liga);
  };
  const miUbicacion = () => navigator.geolocation?.getCurrentPosition(
    (p) => (enMexico(p.coords.latitude, p.coords.longitude) ? setPin([+p.coords.latitude.toFixed(6), +p.coords.longitude.toFixed(6)]) : setError(errSpot.fuera)),
    () => setError("No pudimos leer tu ubicación. Marca el punto en el mapa."),
  );

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!pin) return setError(errSpot.ubicacion);
    if (!fotos.length) return setError(errSpot.fotos);
    setEnviando(true);
    const f = new FormData();
    f.append("accion", "crear");
    Object.entries(d).forEach(([k, v]) => f.append(k, v));
    f.append("lat", String(pin[0]));
    f.append("lng", String(pin[1]));
    f.append("derechos", derechos ? "1" : "0");
    f.append("anonimo", anonimo ? "1" : "0");
    for (const p of fotos.slice(0, 6)) {
      f.append("huella[]", await huella(p.archivo));
      f.append("fotos[]", await reducir(p.archivo, 2000).catch(() => p.archivo), "foto.jpg");
      f.append("encuadre[]", p.encuadre ?? "");
    }
    const r = await fetch("/api/mis-spots.php", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
    const j = r ? await r.json().catch(() => null) : null;
    setEnviando(false);
    if (j?.ok) alTerminar();
    else setError(errSpot[j?.error] ?? "No se pudo guardar. Intenta de nuevo.");
  };

  return (
    <form className="fx-spot-form" onSubmit={enviar}>
      <fieldset>
        <legend>1. ¿Dónde está?</legend>
        <p className="fx-muted fx-small">Toca el mapa para poner el pin (lo puedes arrastrar), pega la liga de Google Maps o usa tu ubicación si estás ahí.</p>
        <div className="fx-liga">
          <input type="url" placeholder="https://maps.app.goo.gl/…" value={liga} onChange={(e) => setLiga(e.target.value)} aria-label="Liga de Google Maps" />
          <button type="button" className="fx-btn fx-btn-ghost" onClick={usarLiga} disabled={!liga.trim()}>Usar liga</button>
          <button type="button" className="fx-btn fx-btn-ghost" onClick={miUbicacion}>Mi ubicación</button>
        </div>
        <Mapa pin={pin} onPin={(lat, lng) => (enMexico(lat, lng) ? setPin([lat, lng]) : setError(errSpot.fuera))} alto={380} ajustar={false} />
        {pin && <p className="fx-muted fx-small">Pin en {pin[0].toFixed(5)}, {pin[1].toFixed(5)}</p>}
      </fieldset>
      <fieldset>
        <legend>2. Datos del spot</legend>
        <div className="fx-grid2">
          <label>Nombre del spot<input required maxLength={120} value={d.nombre} onChange={set("nombre")} placeholder="Mirador de la Peña" /></label>
          <label>Ciudad o municipio<input maxLength={80} value={d.ciudad} onChange={set("ciudad")} /></label>
          <label>Estado<select required value={d.entidad} onChange={set("entidad")}><option value="">Elige…</option>{entidades.map((x) => <option key={x}>{x}</option>)}</select></label>
          <label>Tipo de lugar<select required value={d.categoria} onChange={set("categoria")}><option value="">Elige…</option>{Object.entries(categorias).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Mejor luz<select value={d.luz} onChange={set("luz")}><option value="">No sé</option>{Object.entries(luces).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Acceso<select required value={d.acceso} onChange={set("acceso")}><option value="">Elige…</option>{Object.entries(accesos).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        </div>
        {d.acceso && d.acceso !== "libre" && <label>¿Cuánto cuesta o con quién se pide permiso?<input maxLength={120} value={d.costo} onChange={set("costo")} /></label>}
        <label>Tips para fotografiar<textarea required rows={4} maxLength={2000} value={d.descripcion} onChange={set("descripcion")} placeholder="Qué se fotografía, desde dónde, cómo llegar, si hay gente a cierta hora, si piden permiso para dron…" /></label>
      </fieldset>
      <fieldset>
        <legend>3. Tus fotos de este lugar</legend>
        <ZonaArchivos accept="image/jpeg,image/png,image/webp" multiple titulo="Arrastra tus fotos aquí o haz clic para elegirlas"
          ayuda="De 1 a 6 fotos JPG, PNG o WebP. Les quitamos los datos de ubicación." onArchivos={(n) => setFotos([...fotos, ...n.map((a) => ({ archivo: a, url: URL.createObjectURL(a), encuadre: null, vista: "" }))].slice(0, 6))} />
        {fotos.length > 0 && (
          <ul className="fx-previas">
            {fotos.map((f, i) => (
              <li key={f.url}>
                <img src={f.vista || f.url} alt="" />
                <button type="button" onClick={() => setFotos(fotos.filter((_, k) => k !== i))} aria-label="Quitar foto">×</button>
                <button type="button" className="fx-ajustar" onClick={() => setAjustando(i)}>{f.encuadre ? "Reajustar miniatura" : "Ajustar miniatura"}</button>
              </li>
            ))}
          </ul>
        )}
        {fotos.length > 0 && <p className="fx-muted fx-small">Opcional: elige qué parte de cada foto sale en la miniatura del mapa y las tarjetas.</p>}
        {ajustando !== null && fotos[ajustando] && (
          <Encuadre src={fotos[ajustando].url} inicial={fotos[ajustando].encuadre} alCancelar={() => setAjustando(null)}
            alListo={({ encuadre, vista }) => { setFotos(fotos.map((f, k) => (k === ajustando ? { ...f, encuadre, vista: encuadre ? vista : "" } : f))); setAjustando(null); }} />
        )}
        <label className="fx-check"><input type="checkbox" checked={derechos} onChange={(e) => setDerechos(e.target.checked)} /> Las fotos son mías y doy permiso de mostrarlas en Hora Dorada.</label>
        <TusDerechos />
        <label className="fx-check"><input type="checkbox" checked={anonimo} onChange={(e) => setAnonimo(e.target.checked)} /> Publicar como anónimo: en el sitio sale «Un miembro de la comunidad» en lugar de tu nombre. Nosotros sí sabemos quién lo compartió.</label>
      </fieldset>
      {error && <p className="q-alert" role="alert">{error}</p>}
      <button type="submit" className="fx-btn fx-btn-accent" disabled={enviando}>{enviando ? "Enviando…" : "Proponer spot"}</button>
      <p className="fx-muted fx-small">Lo revisamos antes de publicarlo y te avisamos por correo.</p>
    </form>
  );
}
