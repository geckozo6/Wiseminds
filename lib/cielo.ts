// Sol, luna y centro de la Vía Láctea: posiciones aproximadas calculadas en el navegador (fórmulas de SunCalc).
// Precisión: unos minutos en salidas y puestas, unas horas en el momento exacto de luna llena o nueva. Suficiente para planear una salida.

const rad = Math.PI / 180;
const DIA = 86400000;
const J1970 = 2440588;
const J2000 = 2451545;
const e = rad * 23.4397;

const dias = (d: Date) => d.valueOf() / DIA - 0.5 + J1970 - J2000;
const ascension = (l: number, b: number) => Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
const declinacion = (l: number, b: number) => Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
const sideral = (d: number, lw: number) => rad * (280.16 + 360.9856235 * d) - lw;
const altura = (H: number, phi: number, dec: number) => Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));

function solCoords(d: number) {
  const M = rad * (357.5291 + 0.98560028 * d);
  const L = M + rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + rad * 102.9372 + Math.PI;
  return { dec: declinacion(L, 0), ra: ascension(L, 0) };
}
function lunaCoords(d: number) {
  const L = rad * (218.316 + 13.176396 * d), M = rad * (134.963 + 13.064993 * d), F = rad * (93.272 + 13.22935 * d);
  const l = L + rad * 6.289 * Math.sin(M), b = rad * 5.128 * Math.sin(F);
  return { ra: ascension(l, b), dec: declinacion(l, b), dist: 385001 - 20905 * Math.cos(M) };
}

// Altura en grados sobre el horizonte.
export function alturaSol(t: Date, lat: number, lng: number) {
  const d = dias(t), c = solCoords(d);
  return altura(sideral(d, rad * -lng) - c.ra, rad * lat, c.dec) / rad;
}
export function alturaLuna(t: Date, lat: number, lng: number) {
  const d = dias(t), c = lunaCoords(d);
  return altura(sideral(d, rad * -lng) - c.ra, rad * lat, c.dec) / rad;
}
// Azimut desde el norte, en sentido horario (0 = N, 90 = E, 180 = S).
const azimut = (H: number, phi: number, dec: number) => (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / rad + 180) % 360;
const altAz = (t: Date, lat: number, lng: number, raGrados: number, decGrados: number) => {
  const H = sideral(dias(t), rad * -lng) - rad * raGrados;
  return { altura: altura(H, rad * lat, rad * decGrados) / rad, azimut: azimut(H, rad * lat, rad * decGrados) };
};
// Dónde está el núcleo y qué tan parado se ve el brazo: se compara con un punto 30° más adelante en el plano galáctico
// (l = 30°, rumbo al Águila). 90° = brazo vertical; 0° = acostado sobre el horizonte.
export function posicionNucleo(t: Date, lat: number, lng: number) {
  const n = altAz(t, lat, lng, 266.405, -28.936), b = altAz(t, lat, lng, 281.522, -2.609);
  let daz = ((b.azimut - n.azimut + 540) % 360) - 180;
  daz *= Math.cos(rad * ((n.altura + b.altura) / 2));
  const inclinacion = Math.abs(Math.atan2(b.altura - n.altura, Math.abs(daz)) / rad);
  return { altura: n.altura, azimut: n.azimut, inclinacion };
}
export const rumbo = (az: number) => ["norte", "noreste", "este", "sureste", "sur", "suroeste", "oeste", "noroeste"][Math.round(az / 45) % 8];

// Centro galáctico (Sagitario A*): AR 266.417°, Dec -29.008°.
export function alturaNucleo(t: Date, lat: number, lng: number) {
  const d = dias(t);
  return altura(sideral(d, rad * -lng) - rad * 266.417, rad * lat, rad * -29.008) / rad;
}

// Fase: 0 nueva, 0.25 cuarto creciente, 0.5 llena, 0.75 cuarto menguante. Fracción iluminada de 0 a 1.
export function luna(t: Date) {
  const d = dias(t), s = solCoords(d), m = lunaCoords(d), sdist = 149598000;
  const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
  const inc = Math.atan2(sdist * Math.sin(phi), m.dist - sdist * Math.cos(phi));
  const ang = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - m.ra), Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra));
  return { fraccion: (1 + Math.cos(inc)) / 2, fase: 0.5 + (0.5 * inc * (ang < 0 ? -1 : 1)) / Math.PI };
}

export function nombreFase(f: number) {
  if (f < 0.03 || f > 0.97) return "Luna nueva";
  if (f < 0.22) return "Creciente";
  if (f < 0.28) return "Cuarto creciente";
  if (f < 0.47) return "Gibosa creciente";
  if (f < 0.53) return "Luna llena";
  if (f < 0.72) return "Gibosa menguante";
  if (f < 0.78) return "Cuarto menguante";
  return "Menguante";
}

// Lunas llenas y nuevas entre dos fechas (busca cuándo la fase cruza 0.5 y cuándo da la vuelta de 1 a 0).
export function lunaciones(desde: Date, hasta: Date) {
  const r: { tipo: "llena" | "nueva"; fecha: Date }[] = [];
  const paso = 3600000;
  let prev = luna(desde).fase;
  for (let t = desde.valueOf() + paso; t <= hasta.valueOf(); t += paso) {
    const f = luna(new Date(t)).fase;
    if (prev < 0.5 && f >= 0.5) r.push({ tipo: "llena", fecha: new Date(t) });
    if (prev > 0.9 && f < 0.1) r.push({ tipo: "nueva", fecha: new Date(t) });
    prev = f;
  }
  return r;
}

// Momentos en que una altura cruza un umbral (subiendo y bajando) en [desde, hasta], con interpolación lineal.
function cruces(fn: (t: Date) => number, umbral: number, desde: number, hasta: number, paso = 600000) {
  const sube: Date[] = [], baja: Date[] = [];
  let t0 = desde, a0 = fn(new Date(t0)) - umbral;
  for (let t = desde + paso; t <= hasta; t += paso) {
    const a = fn(new Date(t)) - umbral;
    if ((a0 < 0) !== (a < 0)) {
      const x = new Date(t0 + (paso * a0) / (a0 - a));
      (a > 0 ? sube : baja).push(x);
    }
    t0 = t; a0 = a;
  }
  return { sube, baja };
}

// Salida y puesta de la luna en las 24 h que empiezan en `desde`.
export function salidaPuestaLuna(desde: Date, lat: number, lng: number) {
  const c = cruces((t) => alturaLuna(t, lat, lng), 0.125, desde.valueOf(), desde.valueOf() + DIA);
  return { sale: c.sube[0] ?? null, se_pone: c.baja[0] ?? null };
}

export type Noche = {
  oscura: { inicio: Date; fin: Date } | null; // sol 18° bajo el horizonte (noche astronómica)
  ventana: { inicio: Date; fin: Date } | null; // noche oscura, sin luna y con el núcleo a más de 10°
  alturaMax: number; // altura máxima del núcleo dentro de la noche oscura
  iluminada: number; // fracción de luna iluminada a medianoche
  mejor: { hora: Date; altura: number; azimut: number; inclinacion: number } | null; // momento más alto del núcleo dentro de la ventana
};

// La noche que empieza la tarde del día que contiene a `mediodia` (pasar el mediodía local).
export function noche(mediodia: Date, lat: number, lng: number): Noche {
  const ini = mediodia.valueOf(), fin = ini + DIA, paso = 600000;
  let oscIni: number | null = null, oscFin: number | null = null, vIni: number | null = null, vFin: number | null = null, alturaMax = -90;
  let mejorIni: number | null = null, mejorFin: number | null = null;
  for (let t = ini; t <= fin; t += paso) {
    const d = new Date(t);
    const oscuro = alturaSol(d, lat, lng) < -18;
    if (oscuro) { oscIni ??= t; oscFin = t; }
    const nucleo = oscuro ? alturaNucleo(d, lat, lng) : -90;
    if (oscuro) alturaMax = Math.max(alturaMax, nucleo);
    const bueno = oscuro && nucleo > 10 && alturaLuna(d, lat, lng) < 0;
    if (bueno) { vIni ??= t; vFin = t; }
    else if (vIni != null) {
      if (mejorIni == null || vFin! - vIni > mejorFin! - mejorIni) { mejorIni = vIni; mejorFin = vFin; }
      vIni = vFin = null;
    }
  }
  if (vIni != null && (mejorIni == null || vFin! - vIni > mejorFin! - mejorIni)) { mejorIni = vIni; mejorFin = vFin; }
  let mejor: Noche["mejor"] = null;
  if (mejorIni != null && mejorFin! > mejorIni) {
    for (let t = mejorIni; t <= mejorFin!; t += paso) {
      const p = posicionNucleo(new Date(t), lat, lng);
      if (!mejor || p.altura > mejor.altura) mejor = { hora: new Date(t), ...p };
    }
    if (mejor) mejor = { ...mejor, altura: Math.round(mejor.altura), azimut: Math.round(mejor.azimut), inclinacion: Math.round(mejor.inclinacion) };
  }
  return {
    mejor,
    oscura: oscIni != null ? { inicio: new Date(oscIni), fin: new Date(oscFin!) } : null,
    ventana: mejorIni != null && mejorFin! > mejorIni ? { inicio: new Date(mejorIni), fin: new Date(mejorFin!) } : null,
    alturaMax: Math.round(alturaMax),
    iluminada: luna(new Date(ini + DIA / 2)).fraccion,
  };
}
