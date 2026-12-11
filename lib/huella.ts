// Huella SHA-256 del archivo original (antes de reducirlo): el servidor la usa para no aceptar la misma foto dos veces en un spot,
// aunque se llame distinto. Si el navegador no tiene crypto.subtle (http sin TLS), no se manda y el servidor usa la suya.
export async function huella(a: Blob): Promise<string> {
  try {
    const h = await crypto.subtle.digest("SHA-256", await a.arrayBuffer());
    return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, "0")).join("");
  } catch { return ""; }
}
