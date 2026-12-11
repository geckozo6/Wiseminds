"use client";
// Resumen de la cuenta (para todos): «qué tengo y qué sigue». Arriba tu nivel en miniatura y UN siguiente paso;
// lo de presumir (impacto, insignias, lugar en la comunidad) vive en «Mi nivel», para no repetirlo aquí.
// Abajo, tus servicios y lo que le falta a tu perfil; si aún no tienes página, cómo se vería con lo que ya compartiste.
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Liga } from "@/lib/spots";
import TuSitio from "./TuSitio";

type Servicio = { estado: string; nombre: string; slug: string };
type MiPerfil = {
  avatar: string; nombre: string; bio: string; ciudad: string; entidad: string; sesiones: string[]; disponible: boolean;
  portada: number; mirada: number[]; misFotos: unknown[]; ligas: Liga[]; slug: string; interes: string[];
};
export type TabCuenta = "miperfil" | "spots" | "rutas" | "nivel" | "perfil" | "fotos" | "diseno" | "impresiones" | "vender" | "reservas";

const estados: Record<string, string> = {
  nuevo: "En revisión", contactado: "En revisión", pago: "Configurando", configurando: "Configurando",
  publicado: "Publicada", activo: "Activo", cancelado: "Cancelado",
};

type Pagina = { publico: boolean; listo: boolean; slug: string; faltan: number; portada: string; fotos: number };
type Logros = {
  puntos: number; faltan: number; nivel: { n: number; nombre: string; desde: number; hasta: number | null; siguiente: string | null };
  sugerencias?: { nombre: string; slug: string; ancla: string; que: string }[];
  yo?: { nombre: string; avatar: string; fotos: string[]; lugar: { posicion: number; de: number } | null };
};
const num = (n: number) => n.toLocaleString("es-MX");
const plural = (n: number, uno: string, varios: string) => `${num(n)} ${n === 1 ? uno : varios}`;

type Tarjeta = { t: string; que: string; on: boolean; estado: string; accion?: { txt: string; href?: string; tab?: TabCuenta; fn?: () => void }; pronto?: boolean };

export default function ResumenCuenta({ servicios, panel, ir, pagina }: {
  servicios: { fotografos?: Servicio; locaciones?: Servicio }; panel: boolean; ir: (t: TabCuenta) => void; pagina?: Pagina;
}) {
  const [p, setP] = useState<MiPerfil | null>(null);
  const [lg, setLg] = useState<Logros | null>(null);
  const [vt, setVt] = useState<{ declaracion: unknown; fotos: { estado: string }[] } | null>(null);
  useEffect(() => {
    fetch("/api/mi-perfil.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.ok && setP(j)).catch(() => {});
    fetch("/api/logros.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.ok && setLg(j)).catch(() => {});
    fetch("/api/venta.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.ok && setVt(j)).catch(() => {});
  }, []);
  const interes = async (servicio: string, valor: boolean) => {
    const f = new FormData(); f.append("accion", "interes"); f.append("servicio", servicio); f.append("valor", valor ? "1" : "0");
    const r = await fetch("/api/mi-perfil.php", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
    const j = r?.ok ? await r.json().catch(() => null) : null;
    if (j?.ok) setP(j); else alert("No se pudo guardar.");
  };

  const f = servicios.fotografos, l = servicios.locaciones;
  const vivo = (x?: Servicio) => !!x && x.estado !== "cancelado";
  const quiere = (s: string) => !!p?.interes?.includes(s);
  const sesiones = p?.sesiones ?? [];
  const tarjetas: Tarjeta[] = [
    { t: "Comunidad", que: "Tus spots, tus fotos con tu crédito y tus redes verificadas.", on: true, estado: "Miembro ✓" },
    vivo(f)
      ? { t: "Mi página", que: "Tu sitio con dominio, galería y reservas.", on: true, estado: estados[f!.estado] ?? f!.estado, accion: panel ? { txt: "Editarla", tab: "perfil" } : undefined }
      : { t: "Mi página", que: "Tu sitio con dominio y reservas.", on: false, estado: "Sin activar", accion: { txt: "Armar mi sitio →", href: "/fotografos/empezar/" } },
    sesiones.length
      ? { t: "Ofrecer sesiones", que: `Sales en el directorio con ${sesiones.length} tipo${sesiones.length === 1 ? "" : "s"} de sesión.`, on: true, estado: p?.disponible ? "● Disponible" : "En pausa", accion: { txt: "Cambiar", tab: "miperfil" } }
      : { t: "Ofrecer sesiones", que: "Sal en el directorio para que te contraten.", on: false, estado: "Sin activar", accion: { txt: "Activar →", tab: "miperfil" } },
    vivo(l)
      ? { t: "Rentar mi espacio", que: "Las solicitudes de reserva te llegan por correo.", on: true, estado: `${estados[l!.estado] ?? l!.estado}${l!.nombre ? ` · ${l!.nombre}` : ""}` }
      : { t: "Rentar mi espacio", que: "Renta tu estudio o casa por hora.", on: false, estado: "Sin activar", accion: { txt: "Publicar mi espacio →", href: "/fotografos/publicar-locacion/" } },
    (() => {
      // Vender fotos: sección propia. Solo cuenta como activo cuando ya hay fotos en el catálogo (y aún sin pedidos).
      const ok = vt?.fotos.filter((x) => x.estado === "aprobada").length ?? 0, rev = vt?.fotos.filter((x) => x.estado === "revision").length ?? 0;
      return ok > 0
        ? { t: "Vender mis fotos", que: "Tu catálogo de impresiones.", on: true, estado: `${ok} en catálogo · pedidos aún cerrados`, accion: { txt: "Ver", tab: "vender" as TabCuenta } }
        : { t: "Vender mis fotos", que: rev ? `${rev} foto${rev === 1 ? "" : "s"} en revisión. Aún no abrimos pedidos.` : "Arma tu catálogo de impresiones. Aún no abrimos pedidos.", on: false,
          estado: "Sin activar", accion: { txt: rev ? "Ver" : vt?.declaracion ? "Subir fotos →" : "Empezar →", tab: "vender" as TabCuenta } };
    })(),
    { t: "Ofrecer un taller", que: "Salidas y talleres con cupo y cobro.", on: false, estado: quiere("talleres") ? "Te avisamos ✓" : "Próximamente", pronto: true, accion: { txt: quiere("talleres") ? "Quitar" : "Me interesa", fn: () => interes("talleres", !quiere("talleres")) } },
  ];
  const activos = tarjetas.filter((x) => x.on).length;

  // Lo que le falta a su perfil de comunidad (lo que ve quien llega a él).
  const pasos: [boolean, string, TabCuenta][] = p ? [
    [!!p.avatar, "Foto de perfil", "miperfil"],
    [(p.bio ?? "").length >= 40, "Una presentación corta (40 caracteres o más)", "miperfil"],
    [!!(p.ciudad && p.entidad), "Tu ciudad y estado", "miperfil"],
    [p.ligas.some((x) => x.verificada), "Una red verificada (Instagram, TikTok…)", "miperfil"],
    [p.misFotos.length >= 3, `Al menos 3 fotos publicadas en spots (llevas ${p.misFotos.length})`, "spots"],
    [!!p.portada, "Foto de portada de tu perfil", "miperfil"],
    [p.mirada.length > 0, "Elegir «Su mirada»: lo primero que ven de ti", "miperfil"],
    [sesiones.length > 0, "Qué sesiones haces", "miperfil"],
  ] : [];
  const hechos = pasos.filter(([ok]) => ok).length;

  const activas = tarjetas.filter((x) => x.on), porSumar = tarjetas.filter((x) => !x.on);
  const faltan = pasos.filter(([ok]) => !ok);
  const Accion = ({ x }: { x: Tarjeta }) => !x.accion ? null : x.accion.href
    ? <Link href={x.accion.href} className="fx-rc-acc">{x.accion.txt}</Link>
    : <button type="button" className="fx-rc-acc" onClick={() => (x.accion!.fn ? x.accion!.fn() : ir(x.accion!.tab!))}>{x.accion.txt}</button>;
  const r = 22, c = 2 * Math.PI * r;

  return (
    <div className="fx-rc">
      {lg && p && <Hoy lg={lg} p={p} pagina={pagina} ir={ir} />}
      <div className="fx-rc-top">
        <section className="fx-rc-caja" aria-label="Tus servicios">
          <div className="fx-rc-cabeza"><h2 className="fx-h4">Tus servicios</h2><span className="fx-muted fx-small">{activas.length} activos</span></div>
          <ul className="fx-rc-activos">
            {activas.map((x) => (
              <li key={x.t}><i aria-hidden="true" /><b>{x.t}</b><span>{x.estado.replace(/^● /, "").replace(/ ✓$/, "")}</span><Accion x={x} /></li>
            ))}
          </ul>
          {porSumar.length > 0 && <>
            <p className="fx-rc-sub">Puedes sumar</p>
            <ul className="fx-rc-sumar">
              {porSumar.map((x) => (
                <li key={x.t} className={x.pronto ? "is-pronto" : ""}>
                  <div><b>{x.t}{x.pronto && <em>{x.estado}</em>}</b><span>{x.que}</span></div>
                  <Accion x={x} />
                </li>
              ))}
            </ul>
          </>}
        </section>

        {p && (
          <section className="fx-rc-caja fx-rc-perfil" aria-label="Tu perfil de comunidad">
            <div className="fx-rc-perfil-cab">
              <span className="fx-rc-aro" aria-hidden="true">
                <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r={r} /><circle cx="26" cy="26" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - hechos / pasos.length)} /></svg>
                <b>{hechos}/{pasos.length}</b>
              </span>
              <div>
                <h2 className="fx-h4">Tu perfil</h2>
                <Link href={`/fotografos/comunidad/${p.slug}/`} target="_blank" className="fx-small">Verlo como lo ven los demás ↗</Link>
              </div>
            </div>
            {faltan.length === 0
              ? <p className="fx-small">✓ Completo. Así es más fácil que te encuentren y te escriban.</p>
              : <>
                <p className="fx-muted fx-small">{p.avatar && p.ciudad ? "Te falta poco para que dé toda la confianza:" : <>Con tu <b>foto y tu ciudad</b> ganas <b>+3 puntos</b>. Te falta:</>}</p>
                <ul className="fx-rc-pasos">
                  {faltan.map(([, txt, t]) => <li key={txt}><button type="button" onClick={() => ir(t)}><span>{txt}</span><i aria-hidden="true">→</i></button></li>)}
                </ul>
              </>}
            {hechos > 0 && faltan.length > 0 && <p className="fx-rc-listos fx-small">✓ {hechos} {hechos === 1 ? "cosa lista" : "cosas listas"}</p>}
          </section>
        )}
      </div>

      {!f && <TuSitio />}
    </div>
  );
}

// «Hoy»: a la izquierda tu nivel en miniatura (el detalle y el orgullo viven en «Mi nivel»), a la derecha UN paso,
// el que más vale hoy. Elegir entre muchos cansa; uno claro se hace.
function Hoy({ lg, p, pagina, ir }: { lg: Logros; p: MiPerfil; pagina?: Pagina; ir: (t: TabCuenta) => void }) {
  type Paso = { eyebrow: string; t: React.ReactNode; sub?: string; btn: string; tab?: TabCuenta; href?: string };
  let paso: Paso | null = null;
  if (pagina && !pagina.publico && !pagina.listo) {
    paso = pagina.faltan > 0
      ? { eyebrow: "Tu página", t: <>A tu página le {pagina.faltan === 1 ? "falta" : "faltan"} <b>{pagina.faltan} {pagina.faltan === 1 ? "cosa" : "cosas"}</b> para poder publicarla.</>, btn: "Terminarla", tab: "perfil" }
      : { eyebrow: "Tu página", t: <>Tu página está <b>lista para publicarse</b>.</>, sub: "Avísanos y la revisamos para ponerla en línea.", btn: "Publicarla", tab: "perfil" };
  } else if (!p.avatar || !p.ciudad) {
    paso = { eyebrow: "+3 puntos", t: <>Pon <b>tu foto y tu ciudad</b> para que sepan quién está detrás de tus fotos.</>, btn: "Ponerlas", tab: "miperfil" };
  } else {
    const s = lg.sugerencias?.[0];
    if (s) {
      const m = s.que.match(/^(.*?)\s*·\s*(\+\d+)$/);
      paso = { eyebrow: m ? `${m[2]} puntos` : "Para sumar", t: <>{m ? m[1] : s.que}: <b>{s.nombre}</b>.</>, btn: "Ir al spot", href: `/fotografos/spots/${s.slug}/#${s.ancla}` };
    } else paso = { eyebrow: "Para sumar", t: <>Comparte un lugar bueno para fotografiar.</>, btn: "Proponer un spot", tab: "spots" };
  }
  const yo = lg.yo, r = 30, c = 2 * Math.PI * r;
  const av = lg.nivel.hasta === null ? 1 : Math.min(1, Math.max(0.04, (lg.puntos - lg.nivel.desde) / (lg.nivel.hasta - lg.nivel.desde)));
  return (
    <section className="fx-rch" aria-label="Hoy">
      <button type="button" className="fx-rch-nivel" onClick={() => ir("nivel")} aria-label={`Nivel ${lg.nivel.n}: ${lg.nivel.nombre}. Ver mi nivel`}>
        <span className="fx-rch-aro" aria-hidden="true">
          <svg viewBox="0 0 68 68"><circle cx="34" cy="34" r={r} /><circle cx="34" cy="34" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - av)} /></svg>
          {yo?.avatar ? <img src={yo.avatar} alt="" /> : <i>{(yo?.nombre || "?").slice(0, 1)}</i>}
        </span>
        <span className="fx-rch-n">
          <small>Nivel {lg.nivel.n}</small>
          <b>{lg.nivel.nombre}</b>
          <em>{lg.nivel.siguiente ? `A ${plural(lg.faltan, "punto", "puntos")} de ${lg.nivel.siguiente}` : "Nivel máximo"} · Ver mi nivel →</em>
        </span>
      </button>
      {paso && (
        <div className="fx-rch-paso">
          <div>
            <p className="fx-rcp-eyebrow">Tu siguiente paso · {paso.eyebrow}</p>
            <p className="fx-rcp-t">{paso.t}</p>
            {paso.sub && <p className="fx-rcp-sub">{paso.sub}</p>}
          </div>
          {paso.href
            ? <Link href={paso.href} className="fx-btn fx-btn-accent">{paso.btn} →</Link>
            : <button type="button" className="fx-btn fx-btn-accent" onClick={() => ir(paso!.tab!)}>{paso.btn} →</button>}
        </div>
      )}
    </section>
  );
}
