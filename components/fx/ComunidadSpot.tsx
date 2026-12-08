"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { datosSpot, type ComunidadSpot } from "@/lib/spots";

async function enviar(campos: Record<string, string>): Promise<ComunidadSpot | null> {
  const f = new FormData();
  Object.entries(campos).forEach(([k, v]) => f.append(k, v));
  const r = await fetch("/api/spot-comunidad.php", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
  return r?.ok ? r.json() : null;
}

function useComunidad(spot: number) {
  const [c, setC] = useState<ComunidadSpot | null>(null);
  useEffect(() => {
    fetch(`/api/spot-comunidad.php?spot=${spot}`, { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then(setC).catch(() => {});
  }, [spot]);
  return [c, setC] as const;
}

const etiquetaDe = (campo: string, valor: string) => datosSpot.find((d) => d.campo === campo)?.opciones?.[valor] ?? valor;

// Botones «Quiero ir» y «Ya fui», con cuántas personas los marcaron.
export function MarcasSpot({ spot }: { spot: number }) {
  const [c, setC] = useComunidad(spot);
  const [aviso, setAviso] = useState(false);
  if (!c) return null;
  const marcar = async (tipo: "quiero" | "fui" | "favorito") => {
    if (!c.sesion) return setAviso(true);
    const r = await enviar({ accion: "marcar", spot: String(spot), tipo, valor: c.mias.includes(tipo) ? "0" : "1" });
    if (r) setC(r); else if (tipo === "favorito") alert("Puedes tener hasta 12 favoritos. Quita alguno desde tu perfil.");
  };
  return (
    <div className="fx-marcas">
      <button className={c.mias.includes("quiero") ? "is-on" : ""} aria-pressed={c.mias.includes("quiero")} onClick={() => marcar("quiero")}>
        <span aria-hidden="true">{c.mias.includes("quiero") ? "♥" : "♡"}</span> Quiero ir{c.marcas.quiero > 0 && <b>{c.marcas.quiero}</b>}
      </button>
      <button className={c.mias.includes("fui") ? "is-on" : ""} aria-pressed={c.mias.includes("fui")} onClick={() => marcar("fui")}>
        <span aria-hidden="true">✓</span> Ya fui{c.marcas.fui > 0 && <b>{c.marcas.fui}</b>}
      </button>
      <button className={c.mias.includes("favorito") ? "is-on" : ""} aria-pressed={c.mias.includes("favorito")} onClick={() => marcar("favorito")} title="Sale en tu perfil de la comunidad">
        <span aria-hidden="true">★</span> {c.mias.includes("favorito") ? "En mis favoritos" : "Favorito"}
      </button>
      {aviso && <p className="fx-small fx-marcas-aviso"><Link href="/fotografos/spots/agregar/">Crea tu cuenta</Link> o <Link href="/fotografos/cuenta/">entra</Link> para guardar spots.</p>}
    </div>
  );
}

// Lo que dice la comunidad del spot (acceso, dron, horario, si sigue abierto) y el formulario para aportar.
export function DatosComunidad({ spot }: { spot: number }) {
  const [c, setC] = useComunidad(spot);
  const [editar, setEditar] = useState(false);
  const [horario, setHorario] = useState("");
  useEffect(() => { if (c) setHorario(c.misDatos.horario ?? ""); }, [c]);
  if (!c) return null;
  const guardar = async (campo: string, valor: string) => {
    const r = await enviar({ accion: "dato", spot: String(spot), campo, valor });
    if (r) setC(r); else alert("No se pudo guardar.");
  };
  const conDatos = datosSpot.filter((d) => c.datos[d.campo]);
  const cerrado = c.datos.sigue && c.datos.sigue.valor !== "abierto";
  return (
    <section className="fx-comunidad-datos">
      <h2 className="fx-h4">Según la comunidad</h2>
      {cerrado && <p className="fx-alerta-spot">⚠ {c.datos.sigue.votos} {c.datos.sigue.votos === 1 ? "persona reporta" : "personas reportan"}: {etiquetaDe("sigue", c.datos.sigue.valor).toLowerCase()}.</p>}
      {conDatos.length === 0 ? <p className="fx-muted fx-small">Nadie ha aportado datos todavía. ¿Ya fuiste? Cuéntanos cómo está.</p> : (
        <dl className="fx-datos-spot">
          {conDatos.map((d) => {
            const x = c.datos[d.campo];
            return <div key={d.campo}><dt>{d.titulo}</dt><dd>{etiquetaDe(d.campo, x.valor)} <span className="fx-muted fx-small">· {x.total === 1 ? "1 persona" : `${x.votos} de ${x.total}`}{d.campo === "horario" && x.fecha && ` · ${x.fecha.split("-").reverse().join("/")}`}</span></dd></div>;
          })}
        </dl>
      )}
      {!c.sesion ? (
        <p className="fx-small"><Link href="/fotografos/cuenta/">Entra</Link> para aportar datos de este spot.</p>
      ) : !editar ? (
        <button className="fx-btn fx-btn-ghost fx-btn-chico" onClick={() => setEditar(true)}>{Object.keys(c.misDatos).length ? "Actualizar lo que sabes" : "Aportar datos"}</button>
      ) : (
        <div className="fx-aportar">
          {datosSpot.map((d) => (
            <label key={d.campo}>{d.titulo}
              {d.opciones ? (
                <select value={c.misDatos[d.campo] ?? ""} onChange={(e) => guardar(d.campo, e.target.value)}>
                  <option value="">No sé</option>
                  {Object.entries(d.opciones).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              ) : (
                <input value={horario} maxLength={80} placeholder={d.ayuda} onChange={(e) => setHorario(e.target.value)}
                  onBlur={() => horario !== (c.misDatos.horario ?? "") && guardar("horario", horario)} />
              )}
            </label>
          ))}
          <button className="fx-btn fx-btn-ghost fx-btn-chico" onClick={() => setEditar(false)}>Listo</button>
          <p className="fx-muted fx-small">Se guarda al elegir. Cuenta lo que viste la última vez que fuiste.</p>
        </div>
      )}
    </section>
  );
}
