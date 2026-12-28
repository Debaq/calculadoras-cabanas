/** Muebles de ejemplo para ver el tamaño de cada ambiente: van contra los muros sin tapar puertas, pasos ni ventanas. Sin DOM. */
import type { V3 } from './tres';
export interface Rect { x0: number; x1: number; y0: number; y1: number }
type RGB = [number, number, number];
export type TipoM = 'cama' | 'ropero' | 'velador' | 'meson' | 'refri' | 'sofa' | 'comedor' | 'estufa' | 'ducha' | 'inodoro' | 'lavamanos' | 'calor' | 'estante' | 'banco' | 'cajas' | 'lena';
/** Pieza con medidas propias, como una estufa de masa: `m` son las formas que se prueban, ancho por fondo. */
export interface Fijo { s: string; n: string; m: [number, number][]; h: number }
/** `o`: esquina junto al muro; `d`: a lo largo del muro; `n`: hacia el ambiente; `w` × `p` × `h`. */
export interface Mueble { t: TipoM; o: [number, number]; d: [number, number]; n: [number, number]; w: number; p: number; h: number; z: number; /** qué pieza de calefacción es */ s?: string }
/** Medidas que se prueban, de la más cómoda a la más chica, y espacio libre al frente. */
const MED: Record<TipoM, { m: [number, number][]; h: number; libre: number }> = {
  cama: { m: [[1.5, 2], [1.4, 1.9], [.9, 1.9], [1.9, .9]], h: .5, libre: .5 }, ropero: { m: [[1.8, .6], [1.2, .6], [.8, .55]], h: 2, libre: .6 }, velador: { m: [[.45, .4]], h: .5, libre: .2 }, meson: { m: [[3, .6], [2.4, .6], [1.8, .6], [1.2, .6], [.9, .5]], h: .9, libre: .7 }, refri: { m: [[.6, .65]], h: 1.7, libre: .7 },
  sofa: { m: [[2, .85], [1.6, .8], [1.2, .75]], h: .8, libre: .6 }, comedor: { m: [[1.4, 1.5], [1.2, 1.4], [.8, 1.3]], h: .75, libre: .3 }, estufa: { m: [[.6, .5]], h: .85, libre: .9 }, ducha: { m: [[.8, .8], [.7, .7]], h: .08, libre: .5 }, inodoro: { m: [[.5, .65]], h: .75, libre: .5 }, lavamanos: { m: [[.55, .42], [.4, .3]], h: .85, libre: .5 }, calor: { m: [], h: 0, libre: .6 },
  estante: { m: [[2.4, .5], [1.8, .5], [1.2, .45], [.8, .4]], h: 1.8, libre: .7 }, banco: { m: [[1.8, .6], [1.4, .6], [1, .5]], h: .9, libre: .7 }, cajas: { m: [[1.2, .8], [.8, .6], [.6, .5]], h: 1.1, libre: .5 }, lena: { m: [[3, .7], [2.4, .7], [1.8, .7], [1.5, .35], [1, .35]], h: 1.5, libre: .5 }
};
/** Ventana en un muro: tramo que ocupa y altura a la que parte. */
export interface Hueco { lado: 'F' | 'P' | 'I' | 'D'; a: number; b: number; z: number }
const choca = (a: Rect, b: Rect) => a.x0 < b.x1 - 1e-6 && b.x0 < a.x1 - 1e-6 && a.y0 < b.y1 - 1e-6 && b.y0 < a.y1 - 1e-6;
export const caja = (m: Mueble, libre = 0): Rect => { const x = [m.o[0], m.o[0] + m.d[0] * m.w + m.n[0] * (m.p + libre)], y = [m.o[1], m.o[1] + m.d[1] * m.w + m.n[1] * (m.p + libre)]; return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) } };
export const dentroDe = (a: Rect, b: Rect) => a.x0 >= b.x0 - 1e-6 && a.x1 <= b.x1 + 1e-6 && a.y0 >= b.y0 - 1e-6 && a.y1 <= b.y1 + 1e-6;
/** Pone lo que cabe, en orden. `pasos`: lugares que deben quedar libres; `puerta`: por dónde se entra; `techo`: alto libre en un punto. */
export function amuebla(R: Rect, que: (TipoM | Fijo)[], o: { pasos?: Rect[]; huecos?: Hueco[]; puerta?: [number, number]; techo?: (x: number, y: number) => number; z?: number } = {}): Mueble[] {
  const out: Mueble[] = [], pasos = o.pasos ?? [], cen = [(R.x0 + R.x1) / 2, (R.y0 + R.y1) / 2], ent = o.puerta ?? [cen[0], R.y0], G = .04;
  const muros = [{ l: 'F' as const, o: [R.x0, R.y0 + G], d: [1, 0], n: [0, 1], L: R.x1 - R.x0 }, { l: 'P' as const, o: [R.x0, R.y1 - G], d: [1, 0], n: [0, -1], L: R.x1 - R.x0 }, { l: 'I' as const, o: [R.x0 + G, R.y0], d: [0, 1], n: [1, 0], L: R.y1 - R.y0 }, { l: 'D' as const, o: [R.x1 - G, R.y0], d: [0, 1], n: [-1, 0], L: R.y1 - R.y0 }];
  for (const e of que) {
    const fi = typeof e == 'string' ? null : e, t: TipoM = typeof e == 'string' ? e : 'calor', alta = fi?.s == 'bomba'; // la unidad interior va colgada
    let mejor: Mueble | null = null, pun = Infinity;
    for (const [w, p] of fi?.m ?? MED[t].m) {
      const h = fi?.h ?? MED[t].h; for (const q of muros) for (let s = G; s <= q.L - w - G + 1e-9; s += Math.max(.1, (q.L - w - 2 * G) / 40)) {
        const m: Mueble = { t, o: [q.o[0] + q.d[0] * s, q.o[1] + q.d[1] * s], d: q.d as [number, number], n: q.n as [number, number], w, p, h, z: o.z ?? 0, ...(fi ? { s: fi.s } : {}) }, c = caja(m), cl = caja(m, MED[t].libre);
        if (!dentroDe(c, R) || pasos.some(z => choca(c, z)) || !alta && out.some(z => z.s != 'bomba' && (choca(c, caja(z, Math.min(.5, MED[z.t].libre))) || choca(cl, caja(z))))) continue;
        const b = q.d[0] ? q.o[0] + s : q.o[1] + s; if ((o.huecos ?? []).some(v => v.lado == q.l && v.z < h - .02 && v.a < b + w && v.b > b)) continue;
        if (o.techo && [[c.x0, c.y0], [c.x1, c.y0], [c.x0, c.y1], [c.x1, c.y1]].some(e => o.techo!(e[0], e[1]) < h + .05)) continue;
        const x = (c.x0 + c.x1) / 2, y = (c.y0 + c.y1) / 2, dp = Math.hypot(x - ent[0], y - ent[1]), esq = Math.min(s, q.L - w - s), de = (k: TipoM) => { const z = out.find(z => z.t == k); if (!z) return 0; const r = caja(z); return Math.hypot(Math.max(0, r.x0 - c.x1, c.x0 - r.x1), Math.max(0, r.y0 - c.y1, c.y0 - r.y1)) };
        const v = (t == 'cama' ? -dp + esq * .3 : t == 'meson' ? -dp * .5 + esq : t == 'refri' ? de('meson') * 3 : t == 'velador' ? de('cama') * 3 : t == 'comedor' ? de('meson') : t == 'estufa' ? -de('sofa') * .1 - Math.min(1, de('meson')) - Math.min(1.5, dp) : t == 'sofa' ? -de('meson') + esq * .5 : t == 'calor' ? -Math.min(2, dp) + .3 * Math.hypot(x - cen[0], y - cen[1]) : esq) ; if (v < pun - 1e-9) { pun = v; mejor = m }
      } if (mejor) break;
    }
    if (mejor) out.push(mejor);
  }
  return out;
}
const B: RGB = [236, 236, 232], BL: RGB = [250, 250, 250], ME: RGB = [206, 198, 184], NE: RGB = [60, 66, 70], AZ: RGB = [110, 132, 140], AZ2: RGB = [94, 116, 124], TA: RGB = [186, 150, 104], RO: RGB = [176, 142, 100];
/** Cajas de un mueble: a lo largo, desde el muro, alto y color. */
function partes(m: Mueble): [number, number, number, number, number, number, RGB][] {
  const { w, p, h } = m, LA: RGB = [186, 104, 78], BA: RGB = [198, 160, 118], AC: RGB = [84, 90, 96]; if (m.s) switch (m.s) {
    case 'cohete': { const f = w > 4 ? p : p / 2; return [[0, w, 0, p, 0, .45, BA], [.05, .6, p - .56, p - .01, .45, .95, [150, 158, 164]], [.62, .82, p - .4, p - .2, .45, .6, NE], [w - .24, w - .1, f / 2 - .07, f / 2 + .07, .45, h, AC]] }
    case 'rusa': return [[0, w, 0, p, 0, h, LA], [w / 2 - .2, w / 2 + .2, p, p + .03, .35, .7, NE], [w / 2 - .18, w / 2 + .18, p, p + .03, .1, .22, NE]];
    case 'campana': return [[0, w, 0, p, 0, h, LA], [w / 2 - .17, w / 2 + .17, p, p + .03, .45, .85, NE], [w - .2, w - .06, .06, .2, h, h + .3, AC]];
    case 'cocina': return [[0, w, 0, .38, 0, h, LA], [w / 2 - .45, w / 2 + .45, .38, p, .1, .85, NE], [w / 2 - .45, w / 2 + .45, .38, p, .85, .88, AC]];
    case 'masa': return [[0, w, 0, .12, 0, h, LA], [w / 2 - .3, w / 2 + .3, .32, p, .15, .85, NE], [w / 2 - .07, w / 2 + .07, .4, .54, .85, 2, AC]];
    case 'serp': return [[0, w, 0, p, 0, h, [214, 120, 72]], [w / 2 - .1, w / 2 + .1, p, p + .02, h * .4, h * .55, BL]];
    case 'bomba': return [[0, w, 0, p, h - .3, h, BL], [.04, w - .04, p, p + .01, h - .28, h - .22, AC]];
    default: return [[0, w, 0, p, 0, h, BL], [w * .2, w * .8, p, p + .01, h * .7, h * .85, NE]];
  } switch (m.t) {
    case 'estante': return [[0, .04, 0, p, 0, h, RO], [w - .04, w, 0, p, 0, h, RO], ...[.15, .7, 1.25, h - .04].map((z): [number, number, number, number, number, number, RGB] => [.04, w - .04, 0, p, z, z + .04, TA]), [.15, w * .4, .06, p - .06, .19, .5, [176, 150, 116]], [w * .5, w - .15, .06, p - .06, .74, 1.05, AZ]];
    case 'banco': return [[0, w, 0, p, h - .06, h, TA], ...[[0, 0], [w - .08, 0], [0, p - .08], [w - .08, p - .08]].map(([a, b]): [number, number, number, number, number, number, RGB] => [a, a + .08, b, b + .08, 0, h - .06, RO])];
    case 'cajas': return [[0, w, 0, p, 0, .12, RO], [.04, w * .52, .04, p - .04, .12, .62, TA], [w * .55, w - .04, .04, p - .04, .12, .72, [200, 170, 126]], [.1, w * .5, .08, p - .08, .62, h, [200, 170, 126]]];
    case 'lena': { const o: [number, number, number, number, number, number, RGB][] = []; for (let z = 0, i = 0; z < h - .01; z += .25, i++) o.push([0, w, 0, p, z, Math.min(h, z + .25), i % 2 ? [168, 122, 78] : [148, 104, 66]]); return o }
    case 'cama': return [[0, w, 0, p, 0, .45, B], w > p ? [.05, .38, .08, p - .08, .45, .55, BL] : [.08, w - .08, .05, .38, .45, .55, BL]];
    case 'meson': return [[0, w, 0, p, 0, .86, ME], [0, w, 0, p, .86, .9, NE], [w * .15, w * .15 + .5, .1, p - .1, .9, .91, [170, 178, 184]]];
    case 'sofa': return [[0, w, 0, .22, 0, h, AZ2], [0, w, .22, p, 0, .42, AZ]];
    case 'comedor': return [[w / 2 - .4, w / 2 + .4, .1, p - .45, .7, .75, TA], [w / 2 - .05, w / 2 + .05, p / 2 - .25, p / 2 - .15, 0, .7, TA], ...(w > 1.1 ? [[0, .16, .3, .7, 0, .45, RO], [w - .16, w, .3, .7, 0, .45, RO]] as [number, number, number, number, number, number, RGB][] : []), [w / 2 - .2, w / 2 + .2, p - .4, p, 0, .45, RO]];
    case 'estufa': return [[0, w, 0, p, .15, h, NE], [.06, w - .06, 0, p, 0, .15, [44, 48, 52]], [w / 2 - .07, w / 2 + .07, .1, .24, h, 2, [84, 90, 96]]];
    case 'inodoro': return [[.06, w - .06, 0, .18, 0, .75, BL], [.08, w - .08, .18, p, 0, .4, BL]]; case 'lavamanos': return [[.05, w - .05, 0, p - .05, 0, .75, ME], [0, w, 0, p, .75, h, BL]];
    case 'ducha': return [[0, w, 0, p, 0, h, [190, 214, 224]]]; case 'ropero': return [[0, w, 0, p, 0, h, RO]]; case 'refri': return [[0, w, 0, p, 0, h, [214, 218, 220]]]; default: return [[0, w, 0, p, 0, h, RO]];
  }
}
/** Las cajas de un mueble puesto contra un muro recto, en planta. */
export const cajas = (m: Mueble) => partes(m).map(([a, b, c, d, z0, z1, col]) => { const x = [m.o[0] + m.d[0] * a + m.n[0] * c, m.o[0] + m.d[0] * b + m.n[0] * d], y = [m.o[1] + m.d[1] * a + m.n[1] * c, m.o[1] + m.d[1] * b + m.n[1] * d]; return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y), z0, z1, col } });
/** Caras para el 3D: puntos, color y hacia dónde miran. */
export function caras(M: Mueble[]): { p: V3[]; col: RGB; n: V3 }[] {
  const o: { p: V3[]; col: RGB; n: V3 }[] = []; for (const m of M) for (const [a, b, c, d, z0, z1, col] of partes(m)) {
    const P = (u: number, v: number, z: number): V3 => [m.o[0] + m.d[0] * u + m.n[0] * v, m.o[1] + m.d[1] * u + m.n[1] * v, m.z + z], D: V3 = [m.d[0], m.d[1], 0], N: V3 = [m.n[0], m.n[1], 0], neg = (v: V3): V3 => [-v[0], -v[1], 0];
    o.push({ p: [P(a, c, z1), P(b, c, z1), P(b, d, z1), P(a, d, z1)], col, n: [0, 0, 1] }, { p: [P(a, d, z0), P(b, d, z0), P(b, d, z1), P(a, d, z1)], col, n: N }, { p: [P(a, c, z0), P(b, c, z0), P(b, c, z1), P(a, c, z1)], col, n: neg(N) }, { p: [P(a, c, z0), P(a, d, z0), P(a, d, z1), P(a, c, z1)], col, n: neg(D) }, { p: [P(b, c, z0), P(b, d, z0), P(b, d, z1), P(b, c, z1)], col, n: D });
  } return o;
}
export const esquinas = (m: Mueble): [number, number][] => [[0, 0], [m.w, 0], [m.w, m.p], [0, m.p]].map(([u, v]) => [m.o[0] + m.d[0] * u + m.n[0] * v, m.o[1] + m.d[1] * u + m.n[1] * v]);
/** Dos rectángulos girados se cruzan si ningún lado los separa. */
const cruzan = (a: Mueble, b: Mueble) => { const p = esquinas(a), q = esquinas(b); return [a.d, a.n, b.d, b.n].every(e => { const f = (l: [number, number][]) => l.map(x => x[0] * e[0] + x[1] * e[1]), u = f(p), v = f(q); return Math.min(...u) < Math.max(...v) - .02 && Math.min(...v) < Math.max(...u) - .02 }) };
/** En una planta redonda: el mueble mira al centro, con sus esquinas de atrás contra el muro. El número es el ángulo desde el frente; si choca con otro, se corre. Un tipo repetido es una segunda ubicación, por si la primera no sirve. */
export function redondo(R: number, l: [TipoM | Fijo, number][], puerta = .8, x: { /** lugares ocupados */ tapa?: Mueble[]; techo?: (x: number, y: number) => number } = {}): Mueble[] {
  const out: Mueble[] = [], paso: Mueble = { t: 'velador', o: [-puerta / 2 - .05, -R], d: [1, 0], n: [0, 1], w: puerta + .1, p: .9, h: 0, z: 0 }; for (const [e, a0] of l) { const fi = typeof e == 'string' ? null : e, t: TipoM = typeof e == 'string' ? e : 'calor', alta = fi?.s == 'bomba', h = fi?.h ?? MED[t].h; if (!out.some(m => fi ? m.s == fi.s : m.t == t)) busca: for (const [w, p] of fi?.m ?? MED[t].m) for (const m0 of x.techo ? [0, .2, .4, .6, .8] : [0]) for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
    const r = Math.sqrt(Math.max(0, R * R - w * w / 4)) - .05 - m0, a = a0 + k * .06; if (r < p + (w > p ? .1 : .4)) break; const s = Math.sin(a), c = -Math.cos(a), d: [number, number] = [-c, s], m: Mueble = { t, w, p, h, z: 0, ...(fi ? { s: fi.s } : {}), d, n: [-s, -c], o: [s * r - d[0] * w / 2, c * r - d[1] * w / 2] }; if (w <= Math.max(R, 1.95) && ![paso, ...x.tapa ?? [], ...(alta ? [] : out.filter(z => z.s != 'bomba'))].some(z => cruzan(z, m)) && !(x.techo && esquinas(m).some(q => x.techo!(...q) < m.h + .05))) { out.push(m); break busca }
  } } return out;
}
