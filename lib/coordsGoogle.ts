// Coordenadas a partir de una liga de Google Maps, sin llamar a Google.
// Las ligas de lugares guardados (Takeout) traen un identificador "!1s0x<celda>:0x<id>": la primera parte es una
// celda S2 (geometría esférica de Google) que corresponde a la ubicación del lugar. Aquí se decodifica a lat/lng.

const LOOKUP_BITS = 4, SWAP = 1, INVERT = 2, MAX_LEVEL = 30, MAX_SIZE = 2 ** MAX_LEVEL;
const POS_TO_IJ = [[0, 1, 3, 2], [0, 2, 3, 1], [3, 2, 0, 1], [3, 1, 0, 2]];
const POS_TO_ORIENT = [SWAP, 0, 0, INVERT | SWAP];
const LOOKUP_IJ: number[] = new Array(1 << (2 * LOOKUP_BITS + 2));

function iniciar(nivel: number, i: number, j: number, orig: number, pos: number, orient: number) {
  if (nivel === LOOKUP_BITS) {
    LOOKUP_IJ[(pos << 2) + orig] = (((i << LOOKUP_BITS) + j) << 2) + orient;
    return;
  }
  const r = POS_TO_IJ[orient];
  for (let k = 0; k < 4; k++) iniciar(nivel + 1, (i << 1) + (r[k] >> 1), (j << 1) + (r[k] & 1), orig, (pos << 2) + k, orient ^ POS_TO_ORIENT[k]);
}
for (const o of [0, SWAP, INVERT, SWAP | INVERT]) iniciar(0, 0, 0, o, 0, o);

const stAuv = (s: number) => (s >= 0.5 ? (1 / 3) * (4 * s * s - 1) : (1 / 3) * (1 - 4 * (1 - s) * (1 - s)));

export function celdaALatLng(hex: string): [number, number] {
  const id = BigInt(hex);
  const cara = Number(id >> 61n);
  let bits = cara & SWAP, i = 0, j = 0;
  for (let k = 7; k >= 0; k--) {
    const n = k === 7 ? MAX_LEVEL - 7 * LOOKUP_BITS : LOOKUP_BITS;
    bits += Number((id >> BigInt(k * 2 * LOOKUP_BITS + 1)) & BigInt((1 << (2 * n)) - 1)) << 2;
    bits = LOOKUP_IJ[bits];
    i += (bits >> (LOOKUP_BITS + 2)) * 2 ** (k * LOOKUP_BITS);
    j += ((bits >> 2) & ((1 << LOOKUP_BITS) - 1)) * 2 ** (k * LOOKUP_BITS);
    bits &= SWAP | INVERT;
  }
  const hoja = (id & 1n) === 1n;
  const delta = hoja ? 1 : (BigInt(i) ^ (id >> 2n)) & 1n ? 2 : 0;
  const u = stAuv((0.5 / MAX_SIZE) * (2 * i + delta));
  const v = stAuv((0.5 / MAX_SIZE) * (2 * j + delta));
  const [x, y, z] = [[1, u, v], [-u, 1, v], [-u, -v, 1], [-1, -v, -u], [v, -1, -u], [v, u, -1]][cara];
  const g = 180 / Math.PI;
  return [Math.atan2(z, Math.hypot(x, y)) * g, Math.atan2(y, x) * g];
}

export function coordsDeLiga(url: string): [number, number] | null {
  for (const re of [/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, /@(-?\d+\.\d+),(-?\d+\.\d+)/, /[?&/](?:q=|query=|search\/)(-?\d+\.\d+),\s*(-?\d+\.\d+)/]) {
    const m = url.match(re);
    if (m) return [parseFloat(m[1]), parseFloat(m[2])];
  }
  const f = url.match(/!1s(0x[0-9a-f]{6,16}):0x/i);
  return f ? celdaALatLng(f[1]) : null;
}

export const enMexico = (lat: number, lng: number) => lat >= 14.3 && lat <= 32.8 && lng >= -118.6 && lng <= -86.5;
