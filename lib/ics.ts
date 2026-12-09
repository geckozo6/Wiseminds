// Archivo .ics de un evento de día completo, con recordatorio dos días antes. Se descarga en el navegador.
const f8 = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");
const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/[;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

export function descargarIcs({ id, titulo, ini, fin, lugar, texto, url }: { id: string; titulo: string; ini: Date; fin: Date; lugar?: string; texto: string; url: string }) {
  const despues = new Date(fin.getTime() + 864e5);
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Hora Dorada//Escena//ES", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${id}-${f8(ini)}@wiseminds.mx`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${f8(ini)}`, `DTEND;VALUE=DATE:${f8(despues)}`, `SUMMARY:${esc(titulo)}`,
    lugar ? `LOCATION:${esc(lugar)}` : "", `DESCRIPTION:${esc(texto + "\n" + url)}`, `URL:${url}`,
    "BEGIN:VALARM", "TRIGGER:-P2D", "ACTION:DISPLAY", `DESCRIPTION:${esc(titulo)} en dos días`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  a.download = `${id}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
