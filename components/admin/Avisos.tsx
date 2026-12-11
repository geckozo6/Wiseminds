"use client";
// Confirmación visible de todo lo que se guarda en el back: escucha las respuestas de los POST a /api/ y muestra un aviso
// arriba a la derecha («✓ Cambios guardados», «✓ Foto principal actualizada»…). Los errores los sigue diciendo cada pantalla.
import { useEffect, useState } from "react";

const TEXTOS: Record<string, string> = {
  editar: "Cambios guardados", guardar: "Guardado", aprobar: "Aprobado y publicado", rechazar: "Rechazado", ocultar: "Ocultado",
  principal: "Foto principal actualizada", elegir: "Portada cambiada", encuadre: "Miniatura ajustada", autor_foto: "Firma guardada", autor_spot: "Autor actualizado",
  autor: "Firma guardada", credito: "Firma guardada", destacar: "Destacado actualizado", limpiar_reportes: "Reportes quitados",
  resolver_borrado: "Solicitud resuelta", subir: "Fotos subidas", crear: "Creado", estado: "Estado actualizado", orden: "Orden guardado",
  borrar: "Borrado", quitar: "Quitado", agregar: "Agregado", cambiar: "Cambio guardado", mi_perfil: "Perfil ligado",
};
// Consultas que no cambian nada: no merecen aviso.
const CALLADAS = new Set(["resolver", "salir.php", "acceso.php"]);

function accionDe(body: BodyInit | null | undefined): string {
  if (typeof body === "string") { try { return String(JSON.parse(body).accion ?? ""); } catch { return ""; } }
  if (body instanceof FormData) return String(body.get("accion") ?? "");
  return "";
}

export default function Avisos() {
  const [aviso, setAviso] = useState<{ t: string; n: number } | null>(null);
  useEffect(() => {
    const original = window.fetch;
    window.fetch = async (entrada, init) => {
      const r = await original(entrada, init);
      const url = typeof entrada === "string" ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
      const metodo = (init?.method ?? (entrada instanceof Request ? entrada.method : "GET")).toUpperCase();
      const accion = accionDe(init?.body);
      if (metodo === "POST" && url.includes("/api/") && ![...CALLADAS].some((c) => url.includes(c) || accion === c)) {
        r.clone().json().then((j) => {
          if (!j?.ok) return;
          let t = TEXTOS[accion] ?? "Guardado";
          if (accion === "subir" && j.subidas) t = `${j.subidas === 1 ? "Foto subida" : `${j.subidas} fotos subidas`}`;
          if (accion === "foto") t = typeof init?.body === "string" && JSON.parse(init.body).estado === "publicada" ? "Foto aprobada" : "Foto ocultada";
          setAviso({ t: `✓ ${t}`, n: Date.now() });
        }).catch(() => {});
      }
      return r;
    };
    return () => { window.fetch = original; };
  }, []);
  useEffect(() => { if (!aviso) return; const k = setTimeout(() => setAviso(null), 3200); return () => clearTimeout(k); }, [aviso]);
  return aviso ? <div key={aviso.n} className="bo-aviso" role="status">{aviso.t}</div> : null;
}
