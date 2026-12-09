// Envío de formularios públicos con la ficha firmada que da el servidor (ver ficha_formulario en api/inc/base.php).
// El servidor exige unos segundos entre pedir la ficha y enviar; si la ficha venció, se pide otra y se reintenta una vez.
const MIN_MS = 6000;
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function pedirFicha(url: string): Promise<{ ficha: string; desde: number; datos: Record<string, unknown> }> {
  const datos = await fetch(url, { credentials: "same-origin", cache: "no-store" }).then((r) => r.json()).catch(() => ({}));
  return { ficha: String(datos.ficha ?? ""), desde: Date.now(), datos };
}

export async function enviarConFicha(url: string, ficha: { ficha: string; desde: number }, cuerpo: object): Promise<"listo" | "limite" | "error"> {
  const mandar = (f: string) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ ...cuerpo, ficha: f }) }).catch(() => null);
  const falta = MIN_MS - (Date.now() - ficha.desde);
  if (falta > 0) await esperar(falta);
  let r = await mandar(ficha.ficha);
  if (r?.status === 400 && (await r.clone().json().catch(() => ({}))).error === "ficha") {
    const nueva = await pedirFicha(url);
    await esperar(MIN_MS);
    r = await mandar(nueva.ficha);
  }
  return r?.ok ? "listo" : r?.status === 429 ? "limite" : "error";
}
