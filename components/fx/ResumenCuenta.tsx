"use client";
// Resumen de la cuenta (para todos). Arriba, quién eres aquí: tus fotos, tu nivel y lo que tu trabajo ya movió
// (orgullo antes que tareas). Luego UN siguiente paso, el que más vale hoy, en vez de una lista de pendientes.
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
export type TabCuenta = "miperfil" | "spots" | "rutas" | "nivel" | "perfil" | "fotos" | "diseno" | "impresiones" | "reservas";

const estados: Record<string, string> = {
  nuevo: "En revisión", contactado: "En revisión", pago: "Configurando", configurando: "Configurando",
  publicado: "Publicada", activo: "Activo", cancelado: "Cancelado",
};

type Pagina = { publico: boolean; listo: boolean; slug: string; faltan: number; portada: string; fotos: number };
type Logros = {
  puntos: number; faltan: number; nivel: { n: number; nombre: string; siguiente: string | null };
  insignias: { ganada: boolean }[]; contadores: Record<string, number>; impacto: { vistasSpots: number; visitasLiga: number };
  sugerencias?: { nombre: string; slug: string; ancla: string; que: string }[];
  yo?: { nombre: string; avatar: string; fotos: string[]; lugar: { posicion: number; de: number } | null };
};
const num = (n: number) => n.toLocaleString("es-MX");
const plural = (n: number, uno: string, varios: string) => `${num(n)} ${n === 1 ? uno : varios}`;

type Tarjeta = { t: string; que: string; on: boolean; estado: string; accion?: { txt: string; href?: string; tab?: TabCuenta; fn?: () => void }; pronto?: boolean };

export default function ResumenCuenta({ servicios, panel, venta, ir, pagina }: {
  servicios: { fotografos?: Servicio; locaciones?: Servicio }; panel: boolean; venta: boolean; ir: (t: TabCuenta) => void; pagina?: Pagina;
}) {
  const [p, setP] = useState<MiPerfil | null>(null);
  const [lg, setLg] = useState<Logros | null>(null);
  useEffect(() => {
    fetch("/api/mi-perfil.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.ok && setP(j)).catch(() => {});
    fetch("/api/logros.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.ok && setLg(j)).catch(() => {});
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
    panel
      ? { t: "Vender mis fotos", que: "Impresiones con tu margen, desde tu página.", on: venta, estado: venta ? "Activado · aún sin pedidos en línea" : "Sin activar", accion: { txt: venta ? "Ajustar" : "Activar →", tab: "impresiones" } }
      : { t: "Vender mis fotos", que: "Impresiones con tu margen (va con Mi página).", on: false, estado: quiere("venta") ? "Te avisamos ✓" : "Próximamente", pronto: true, accion: { txt: quiere("venta") ? "Quitar" : "Me interesa", fn: () => interes("venta", !quiere("venta")) } },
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
      {lg && <Credencial lg={lg} ir={ir} />}
      {lg && p && <SiguientePaso lg={lg} p={p} pagina={pagina} ir={ir} />}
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

// Quién eres aquí, con tus propias fotos de fondo: lo primero que ves es tu trabajo, no tus pendientes.
function Credencial({ lg, ir }: { lg: Logros; ir: (t: TabCuenta) => void }) {
  const yo = lg.yo, k = lg.contadores ?? {}, fotos = yo?.fotos ?? [];
  const ganadas = lg.insignias.filter((i) => i.ganada).length;
  // La frase de orgullo: el número más concreto y verdadero que tenga, en personas y lugares antes que en puntos.
  const frase = lg.impacto.vistasSpots > 0
    ? <>Este mes, los spots donde está tu foto se vieron <b>{plural(lg.impacto.vistasSpots, "vez", "veces")}</b>.</>
    : (k.fotos ?? 0) > 0
      ? <><b>{plural(k.fotos, "foto tuya ya está", "fotos tuyas ya están")}</b> en el mapa, con tu nombre.</>
      : (k.spots ?? 0) > 0
        ? <><b>{plural(k.spots, "lugar", "lugares")}</b> del mapa {k.spots === 1 ? "existe" : "existen"} gracias a ti.</>
        : <>Tu primera foto en un spot pone <b>tu nombre en el mapa</b>.</>;
  const datos: [number, string][] = [
    [k.fotos ?? 0, (k.fotos ?? 0) === 1 ? "foto en el mapa" : "fotos en el mapa"],
    [k.spots ?? 0, (k.spots ?? 0) === 1 ? "spot tuyo" : "spots tuyos"],
    [k.estados ?? 0, (k.estados ?? 0) === 1 ? "estado" : "estados"],
    [lg.impacto.visitasLiga, lg.impacto.visitasLiga === 1 ? "persona llegó por ti" : "personas llegaron por ti"],
  ];
  return (
    <section className={`fx-rcr${fotos.length ? "" : " is-sin"}`} aria-label="Tu lugar en la comunidad">
      {fotos.length > 0 && (
        <div className="fx-rcr-fotos" aria-hidden="true">
          {fotos.slice(0, 3).map((f) => <img key={f} src={f} alt="" />)}
        </div>
      )}
      <div className="fx-rcr-in">
        <div className="fx-rcr-quien">
          {yo?.avatar ? <img className="fx-rcr-avatar" src={yo.avatar} alt="" /> : <span className="fx-rcr-avatar is-vacio" aria-hidden="true">{(yo?.nombre || "?").slice(0, 1)}</span>}
          <div>
            <p className="fx-rcr-eyebrow">Tu lugar en Hora Dorada</p>
            <button type="button" className="fx-rcr-nivel" onClick={() => ir("nivel")}>
              <span>Nivel {lg.nivel.n}</span><b>{lg.nivel.nombre}</b><i aria-hidden="true">→</i>
            </button>
          </div>
        </div>
        <p className="fx-rcr-frase">{frase}</p>
        <ul className="fx-rcr-datos">
          {datos.filter(([n]) => n > 0).map(([n, t]) => <li key={t}><b>{num(n)}</b><span>{t}</span></li>)}
          <li><b>{ganadas}</b><span>de {lg.insignias.length} insignias</span></li>
        </ul>
      </div>
    </section>
  );
}

// Un solo paso, el que más vale hoy. Elegir entre muchos cansa; uno claro se hace.
function SiguientePaso({ lg, p, pagina, ir }: { lg: Logros; p: MiPerfil; pagina?: Pagina; ir: (t: TabCuenta) => void }) {
  type Paso = { eyebrow: string; t: React.ReactNode; sub: string; btn: string; tab?: TabCuenta; href?: string; foto?: string };
  let paso: Paso | null = null;
  if (pagina && !pagina.publico && !pagina.listo) {
    paso = pagina.faltan > 0
      ? { eyebrow: "Tu página", t: <>Tu página ya existe. Le {pagina.faltan === 1 ? "falta" : "faltan"} <b>{pagina.faltan} {pagina.faltan === 1 ? "cosa" : "cosas"}</b> para poder publicarla.</>,
        sub: pagina.fotos ? `Ya tiene ${plural(pagina.fotos, "foto tuya", "fotos tuyas")}.` : "Empieza por subir tus mejores fotos.", btn: "Terminarla", tab: "perfil", foto: pagina.portada }
      : { eyebrow: "Tu página", t: <>Tu página está <b>lista para publicarse</b>.</>, sub: "Avísanos y la revisamos para ponerla en línea.", btn: "Publicarla", tab: "perfil", foto: pagina.portada };
  } else if (!p.avatar || !p.ciudad) {
    paso = { eyebrow: "+3 puntos", t: <>Pon <b>tu foto y tu ciudad</b> para que sepan quién está detrás de tus fotos.</>,
      sub: "Es lo primero que ve quien llega a tu perfil.", btn: "Ponerlas", tab: "miperfil" };
  } else if (lg.nivel.siguiente) {
    const s = lg.sugerencias?.[0];
    paso = { eyebrow: `Hacia ${lg.nivel.siguiente}`, t: <>Estás a <b>{plural(lg.faltan, "punto", "puntos")}</b> de ser <b>{lg.nivel.siguiente}</b>.</>,
      sub: s ? `${s.que.replace(/\s*·\s*\+\d+$/, "")}: ${s.nombre}.` : "Cada foto, spot o dato que aportas suma.",
      btn: s ? "Ir a ese spot" : "Ver cómo sumar", ...(s ? { href: `/fotografos/spots/${s.slug}/#${s.ancla}` } : { tab: "nivel" as TabCuenta }) };
  }
  if (!paso) return null;
  return (
    <section className="fx-rcp" aria-label="Tu siguiente paso">
      {paso.foto && <img className="fx-rcp-foto" src={paso.foto} alt="" />}
      <div className="fx-rcp-txt">
        <p className="fx-rcp-eyebrow">Tu siguiente paso · {paso.eyebrow}</p>
        <p className="fx-rcp-t">{paso.t}</p>
        <p className="fx-rcp-sub">{paso.sub}</p>
      </div>
      {paso.href
        ? <Link href={paso.href} className="fx-btn fx-btn-accent">{paso.btn} →</Link>
        : <button type="button" className="fx-btn fx-btn-accent" onClick={() => ir(paso!.tab!)}>{paso.btn} →</button>}
    </section>
  );
}
