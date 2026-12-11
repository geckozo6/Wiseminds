"use client";
// /fotografos/cuenta/cierre/?a=confirmar|deshacer&t=<token>: la liga del correo abre esta página y la persona aprieta el
// botón (la liga sola no hace nada: los revisores de correo abren las ligas y no queremos que cierren cuentas por error).
import { useEffect, useState } from "react";

const ERR: Record<string, string> = {
  liga: "Esta liga no existe o tu cuenta ya se cerró.", vencida: "La liga venció (dura 2 días). Pide el cierre de nuevo desde tu panel.",
  bloqueado: "Hay algo que resolver antes de cerrar (por ejemplo, talleres con inscritos por venir). Entra a tu panel para verlo.", muchas: "Demasiados intentos. Prueba en un rato.",
};

export default function CierreCuenta() {
  const [p, setP] = useState<{ a: string; t: string } | null>(null);
  const [res, setRes] = useState<{ ok: boolean; t: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { const q = new URLSearchParams(location.search); setP({ a: q.get("a") ?? "", t: q.get("t") ?? "" }); }, []);
  if (!p) return null;
  const confirmar = p.a === "confirmar";
  const ir = async () => {
    setOcupado(true);
    const j = await fetch("/api/mis-datos.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion: confirmar ? "confirmar" : "deshacer", token: p.t }) }).then((r) => r.json()).catch(() => null);
    setOcupado(false);
    if (j?.ok) setRes({ ok: true, t: confirmar ? `Listo. Tu cuenta ya no se ve y se borra el ${j.ejecutar}. Te mandamos un correo con la liga por si cambias de opinión antes de esa fecha.` : "Tu cuenta quedó como estaba. Ya puedes entrar de nuevo." });
    else setRes({ ok: false, t: ERR[j?.error] ?? "No se pudo. Intenta de nuevo." });
  };
  return (
    <section className="fx-card fx-cu-caja fx-cu-pagina">
      <h1 className="fx-h3">{confirmar ? "Confirmar el cierre de tu cuenta" : "Dejar tu cuenta como estaba"}</h1>
      {!res ? <>
        <p className="fx-muted">{confirmar
          ? "Al confirmar, tu perfil deja de verse y nadie puede entrar con tu cuenta. En 30 días borramos tus datos. Hasta ese día lo puedes deshacer desde el correo que te mandaremos; después ya no se puede deshacer."
          : "Tu cuenta vuelve a verse y puedes entrar como siempre. No se pierde nada."}</p>
        <div className="fx-cu-acc">
          <button type="button" className={`fx-btn fx-btn-accent${confirmar ? " fx-cu-rojo" : ""}`} disabled={ocupado || !p.t} onClick={ir}>{ocupado ? "Un momento…" : confirmar ? "Sí, cerrar mi cuenta" : "Sí, quiero quedarme"}</button>
          <a className="fx-link-sutil" href="/fotografos/">{confirmar ? "No, me quedo" : "Volver"}</a>
        </div>
      </> : <>
        <p className={res.ok ? "fx-me-msg" : "fx-cu-mal"} role="status">{res.t}</p>
        <a className="fx-btn fx-btn-ghost" href={res.ok && !confirmar ? "/fotografos/cuenta/" : "/fotografos/"}>{res.ok && !confirmar ? "Ir a mi panel" : "Ir a Hora Dorada"}</a>
      </>}
    </section>
  );
}
