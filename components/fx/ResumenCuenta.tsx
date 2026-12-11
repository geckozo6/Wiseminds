"use client";
// Resumen de la cuenta (para todos): qué servicios tienes y cuáles puedes activar, qué le falta a tu perfil
// de comunidad y, si aún no tienes página, cómo se vería con lo que ya compartiste.
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Liga } from "@/lib/spots";
import TuSitio from "./TuSitio";

type Servicio = { estado: string; nombre: string; slug: string };
type MiPerfil = {
  avatar: string; nombre: string; bio: string; ciudad: string; entidad: string; sesiones: string[]; disponible: boolean;
  portada: number; mirada: number[]; misFotos: unknown[]; ligas: Liga[]; slug: string; interes: string[];
};
export type TabCuenta = "miperfil" | "spots" | "rutas" | "nivel" | "perfil" | "fotos" | "impresiones" | "reservas";

const estados: Record<string, string> = {
  nuevo: "En revisión", contactado: "En revisión", pago: "Configurando", configurando: "Configurando",
  publicado: "Publicada", activo: "Activo", cancelado: "Cancelado",
};

type Tarjeta = { t: string; que: string; on: boolean; estado: string; accion?: { txt: string; href?: string; tab?: TabCuenta; fn?: () => void }; pronto?: boolean };

export default function ResumenCuenta({ servicios, panel, venta, ir }: {
  servicios: { fotografos?: Servicio; locaciones?: Servicio }; panel: boolean; venta: boolean; ir: (t: TabCuenta) => void;
}) {
  const [p, setP] = useState<MiPerfil | null>(null);
  const cargar = () => fetch("/api/mi-perfil.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.ok && setP(j)).catch(() => {});
  useEffect(() => { cargar(); }, []);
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
      : { t: "Mi página", que: "Tu sitio de fotógrafo con dominio, galería y botón para que te reserven.", on: false, estado: "Sin activar", accion: { txt: "Armar mi sitio →", href: "/fotografos/empezar/" } },
    sesiones.length
      ? { t: "Ofrecer sesiones", que: `Sales en el directorio con ${sesiones.length} tipo${sesiones.length === 1 ? "" : "s"} de sesión.`, on: true, estado: p?.disponible ? "● Disponible" : "En pausa", accion: { txt: "Cambiar", tab: "miperfil" } }
      : { t: "Ofrecer sesiones", que: "Marca qué sesiones haces y sales en el directorio para que te encuentren clientes.", on: false, estado: "Sin activar", accion: { txt: "Activar →", tab: "miperfil" } },
    vivo(l)
      ? { t: "Rentar mi espacio", que: "Las solicitudes de reserva te llegan por correo.", on: true, estado: `${estados[l!.estado] ?? l!.estado}${l!.nombre ? ` · ${l!.nombre}` : ""}` }
      : { t: "Rentar mi espacio", que: "¿Tienes un estudio, casa o terreno bonito? Réntalo por hora a fotógrafos.", on: false, estado: "Sin activar", accion: { txt: "Publicar mi espacio →", href: "/fotografos/publicar-locacion/" } },
    panel
      ? { t: "Vender mis fotos", que: "Impresiones de tus fotos desde tu página, tú pones el margen.", on: venta, estado: venta ? "Activado · aún sin pedidos en línea" : "Sin activar", accion: { txt: venta ? "Ajustar" : "Activar →", tab: "impresiones" } }
      : { t: "Vender mis fotos", que: "Impresiones de tus fotos con tu margen. Va con Mi página y todavía no recibe pedidos en línea.", on: false, estado: quiere("venta") ? "Te avisamos ✓" : "Próximamente", pronto: true, accion: { txt: quiere("venta") ? "Ya no me interesa" : "Me interesa", fn: () => interes("venta", !quiere("venta")) } },
    { t: "Ofrecer un taller", que: "Talleres y salidas fotográficas con cupo y cobro en línea. Aún no lo abrimos.", on: false, estado: quiere("talleres") ? "Te avisamos ✓" : "Próximamente", pronto: true, accion: { txt: quiere("talleres") ? "Ya no me interesa" : "Me interesa", fn: () => interes("talleres", !quiere("talleres")) } },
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

  return (
    <div className="fx-rc">
      <section aria-label="Tus servicios">
        <div className="fx-rc-cabeza">
          <h2 className="fx-h3">Tus servicios</h2>
          <span className="fx-muted fx-small">{activos} de {tarjetas.length} activos</span>
        </div>
        <ul className="fx-rc-servicios">
          {tarjetas.map((x) => (
            <li key={x.t} className={x.on ? "is-on" : x.pronto ? "is-pronto" : ""}>
              <span className="fx-memb-t">{x.t}</span>
              <b>{x.estado}</b>
              <span className="fx-muted fx-small">{x.que}</span>
              {x.accion && (x.accion.href
                ? <Link href={x.accion.href} className="fx-small fx-rc-acc">{x.accion.txt}</Link>
                : <button type="button" className="fx-small fx-rc-acc" onClick={() => (x.accion!.fn ? x.accion!.fn() : ir(x.accion!.tab!))}>{x.accion.txt}</button>)}
            </li>
          ))}
        </ul>
      </section>

      {p && (
        <section className="fx-rc-perfil" aria-label="Tu perfil de comunidad">
          <div className="fx-rc-cabeza">
            <h2 className="fx-h3">Tu perfil · {hechos} de {pasos.length}</h2>
            <Link href={`/fotografos/comunidad/${p.slug}/`} target="_blank" className="fx-small">Verlo como lo ven los demás ↗</Link>
          </div>
          <div className="fx-progreso"><i style={{ width: `${(hechos / pasos.length) * 100}%` }} /></div>
          {hechos === pasos.length
            ? <p className="fx-small">✓ Tu perfil está completo. Así es más fácil que te encuentren y te escriban.</p>
            : <p className="fx-muted fx-small">{p.avatar && p.ciudad ? "Entre más completo, más confianza da a quien llega desde el directorio o tus fotos." : <>Con tu <b>foto y tu ciudad</b> ganas <b>+3 puntos</b>; lo demás hace que quien llega desde el directorio o tus fotos te escriba con confianza.</>}</p>}
          <ul className="fx-rc-pasos">
            {pasos.map(([ok, txt, t]) => (
              <li key={txt} className={ok ? "is-ok" : ""}><span aria-hidden>{ok ? "✓" : "○"}</span>{txt}{!ok && <button type="button" onClick={() => ir(t)}>Completar</button>}</li>
            ))}
          </ul>
        </section>
      )}

      {!f && <TuSitio />}
    </div>
  );
}
