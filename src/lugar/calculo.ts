/** Terreno: deslinde, alturas, horizonte, sol y dónde conviene construir. Sin DOM.
 *  Metros locales: x al este, y al norte, desde el origen del sitio. Rumbos en grados desde el norte, a favor del reloj. */
import { escala } from './exacto';
import { DIAS, largoDia, radiacion, sol } from '../confort/calculo';
import type { Sup } from '../confort/calculo';
export type P = [number, number];
export type V3 = [number, number, number];
export interface Malla { n: number; paso: number; x0: number; y0: number; z: number[] }
const R = Math.PI / 180, lim = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const NH = 72;
/** Día 15 de cada mes. */
export const DIA = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];
export const MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
export const aLocal = (o: { lat: number; lon: number }, lat: number, lon: number): P => [(lon - o.lon) * escala(o.lat)[0], (lat - o.lat) * escala(o.lat)[1]];
export const aMapa = (o: { lat: number; lon: number }, [x, y]: P): P => [o.lat + y / escala(o.lat)[1], o.lon + x / escala(o.lat)[0]];
export const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const rumbo = (a: P, b: P) => (Math.atan2(b[0] - a[0], b[1] - a[1]) / R + 360) % 360;

/* ========== DESLINDE ========== */
export const area = (d: P[]) => Math.abs(d.reduce((s, a, i) => { const b = d[(i + 1) % d.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)) / 2;
export const perimetro = (d: P[]) => d.reduce((s, a, i) => s + dist(a, d[(i + 1) % d.length]), 0);
/** Cerco de varas de quila paradas y juntas (25 mm), con postes cada 2 m y travesaños. */
export function cerco(per: number, h: number, porton: number) { const L = Math.max(0, per - porton), n = Math.ceil(L / .025), tr = h > 1.5 ? 3 : 2; return { L, postes: Math.ceil(L / 2) + 1, lPoste: h + .7, trav: L * tr, filas: tr, n, varas: n * h, torn: n * tr } }
export function dentro(d: P[], [x, y]: P) { let r = false; d.forEach((a, i) => { const b = d[(i + 1) % d.length]; if (a[1] > y != b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r }); return r }
export const aBorde = (d: P[], p: P) => Math.min(...d.map((a, i) => { const b = d[(i + 1) % d.length], l = dist(a, b) ** 2, t = l ? lim(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l) : 0; return dist(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]) }));
/** Distancia al deslinde mirando hacia un rumbo. */
export function rayo(d: P[], p: P, az: number) {
  const u = Math.sin(az * R), v = Math.cos(az * R); let m = Infinity;
  d.forEach((a, i) => { const b = d[(i + 1) % d.length], ex = b[0] - a[0], ey = b[1] - a[1], k = u * ey - v * ex; if (Math.abs(k) < 1e-9) return; const wx = a[0] - p[0], wy = a[1] - p[1], t = (wx * ey - wy * ex) / k, s = (wx * v - wy * u) / k; if (t > 0 && s >= 0 && s <= 1) m = Math.min(m, t) }); return m;
}

/* ========== ALTURAS ========== */
export function altura(m: Malla, [x, y]: P) {
  const u = lim((x - m.x0) / m.paso, 0, m.n - 1.0001), v = lim((y - m.y0) / m.paso, 0, m.n - 1.0001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, z = (i: number, j: number) => m.z[j * m.n + i];
  return z(i, j) * (1 - a) * (1 - b) + z(i + 1, j) * a * (1 - b) + z(i, j + 1) * (1 - a) * b + z(i + 1, j + 1) * a * b;
}
/** Cuánto sube el terreno por metro hacia el este y hacia el norte, promediado en `r` metros a cada lado. */
export const gradiente = (m: Malla, [x, y]: P, r = 15): P => [(altura(m, [x + r, y]) - altura(m, [x - r, y])) / 2 / r, (altura(m, [x, y + r]) - altura(m, [x, y - r])) / 2 / r];
/** Gradiente del plano que mejor calza con las alturas a menos de `r` metros. En pistas de aeropuerto el mapa llega a dar 11 % entre dos puntos a 30 m del centro; así queda bajo 9 %. */
export function ladea(z: (x: number, y: number) => number, [px, py]: P, r = 80): P { let a = 0, b = 0, d = 0; const h = r / 4; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (i * i + j * j <= 16) { const v = z(px + i * h, py + j * h); a += v * i * h; b += v * j * h; d += i * i * h * h } return [a / d, b / d] }
/** De un gradiente a pendiente en % y rumbo hacia donde baja. */
export const deGrad = ([x, y]: P): [number, number] => [+(Math.hypot(x, y) * 100).toFixed(1), Math.round((Math.atan2(-x, -y) / R + 360) % 360)];
/** Ángulo del horizonte en 72 rumbos por cerros lejanos, con la curvatura de la Tierra. */
export function horizonteLejano(z: (x: number, y: number) => number, desde = 150, hasta = 7000) {
  const z0 = z(0, 0); return Array.from({ length: NH }, (_, i) => { const a = i * 360 / NH * R; let m = 0; for (let d = desde; d <= hasta; d *= 1.05) m = Math.max(m, Math.atan2(z(d * Math.sin(a), d * Math.cos(a)) - d * d / 14.65e6 - z0, d) / R); return +m.toFixed(2) });
}
export type Tapa = (az: number) => number;
/** Horizonte visto desde un punto: cerros lejanos, lomas cercanas y árboles de altura `arb` en el deslinde. */
export function horizonte(m: Malla, lejos: number[], des: P[], p: P, arb = 0): Tapa {
  const z0 = altura(m, p) + 1.5, fin = m.paso * (m.n - 1), h = Array.from({ length: NH }, (_, i) => {
    const az = i * 360 / NH, s = Math.sin(az * R), c = Math.cos(az * R); let a = lejos[i] ?? 0;
    for (let d = 2 * m.paso; d < fin; d += m.paso * 1.5) { const x = p[0] + d * s, y = p[1] + d * c; if (x < m.x0 || y < m.y0 || x > m.x0 + fin || y > m.y0 + fin) break; a = Math.max(a, Math.atan2(altura(m, [x, y]) - z0, d) / R) }
    if (arb > 1.5) { const d = rayo(des, p, az); if (isFinite(d)) a = Math.max(a, Math.atan2(altura(m, [p[0] + d * s, p[1] + d * c]) + arb - z0, Math.max(1, d)) / R) } return a;
  });
  return az => { const u = ((az % 360) + 360) % 360 / 360 * NH, i = Math.floor(u) % NH, k = u - Math.floor(u); return h[i] * (1 - k) + h[(i + 1) % NH] * k };
}
/** Horas de sol directo en un día y entre qué horas (hora solar). */
export function horasSol(lat: number, dia: number, tapa: Tapa) {
  let n = 0, a = 0, b = 0; for (let h = .125; h < 24; h += .25) { const s = sol(lat, dia, h); if (s.alt > .5 && s.alt > tapa(s.az)) { if (!n) a = h - .125; b = h + .125; n++ } } return { horas: n / 4, desde: a, hasta: b };
}
export const invierno = (lat: number) => lat < 0 ? DIAS.invierno : DIAS.verano;

/* ========== CASA EN EL TERRENO ========== */
/** Hacia dónde apuntan el frente y el costado derecho (mirando la casa desde el frente). */
export const ejes = (az: number): { f: P; d: P } => ({ f: [Math.sin(az * R), Math.cos(az * R)], d: [-Math.cos(az * R), Math.sin(az * R)] });
export const esquinas = (c: P, az: number, w: number, l: number): P[] => { const { f, d } = ejes(az); return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => [c[0] + d[0] * i * w / 2 + f[0] * j * l / 2, c[1] + d[1] * i * w / 2 + f[1] * j * l / 2]) };
export type Lado = 'F' | 'P' | 'I' | 'D';
export interface Caida { frente: number; derecha: number; baja: Lado; desn: number; otro: number }
/** Cuánto baja el terreno bajo la casa. Positivo: hacia el frente y hacia la derecha. */
export function caida(g: P, az: number, w: number, l: number): Caida { const { f, d } = ejes(az); return deCaida(-(g[0] * f[0] + g[1] * f[1]) * l, -(g[0] * d[0] + g[1] * d[1]) * w) }
export const deCaida = (frente: number, derecha: number): Caida => { const a = Math.abs(frente), b = Math.abs(derecha); return { frente, derecha, baja: a >= b ? frente > 0 ? 'F' : 'P' : derecha > 0 ? 'D' : 'I', desn: Math.max(a, b), otro: Math.min(a, b) } };
/** kWh al día de sol directo y difuso que entran por las ventanas. */
export const entra = (sup: Sup[], lat: number, dia: number, az: number, tapa: Tapa, g = .75, som?: Luz) => sup.reduce((s, x) => s + (x.vid > 0 ? x.vid * g * .8 * radiacion(lat, dia, az + x.az, x.inc, tapa, x.t == 'muro' && som?.(x.az) ? (a, h) => som(x.az)!((a - az + 720) % 360, h) : undefined).E : 0), 0);
/** Rumbo del frente que junta más sol de invierno en las ventanas sin cruzar la pendiente. */
export function mejorFrente(sup: Sup[], lat: number, g: P, w: number, l: number, tapa: Tapa, som?: Luz) {
  const n = invierno(lat), vid = sup.filter(s => s.vid > 0), c = Array.from({ length: 24 }, (_, i) => i * 15).map(az => ({ az, E: vid.length ? entra(vid, lat, n, az, tapa, .75, som) : radiacion(lat, n, az, 90, tapa).E, q: caida(g, az, w, l) })), mx = Math.max(...c.map(x => x.E), 1e-9), p = lim(Math.hypot(...g) / .1);
  return c.map(x => ({ az: x.az, nota: x.E / mx - .3 * p * x.q.otro / Math.max(.01, x.q.desn + x.q.otro) })).sort((a, b) => b.nota - a.nota)[0].az;
}

/* ========== DÓNDE CONSTRUIR ========== */
export interface Lugar { p: P; nota: number; pend: number; sol: number; alto: number; acc: number | null }
/** Recorre el terreno y califica: pendiente 40 %, sol de invierno 35 %, que no sea un bajo 15 % y cercanía al acceso 10 %. */
export function buscar(m: Malla, lejos: number[], des: P[], lat: number, o: { w: number; l: number; retiro: number; arb: number; acc: P | null; otras?: Puesta[]; /** metros libres entre casas */ sep?: number; /** rocas y árboles que dan sombra */ bul?: Puesta[]; /** no se puede poner ahí algo de ese radio */ no?: (p: P, r: number) => boolean }): Lugar[] {
  const xs = des.map(p => p[0]), ys = des.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), W = Math.max(...xs) - x0, H = Math.max(...ys) - y0, paso = Math.max(3, Math.sqrt(W * H / 350)), libre = o.retiro + Math.hypot(o.w, o.l) / 2, n = invierno(lat), dia = largoDia(lat, n), out: Lugar[] = [];
  for (let x = x0 + paso / 2; x < x0 + W; x += paso) for (let y = y0 + paso / 2; y < y0 + H; y += paso) {
    const p: P = [x, y]; if (!dentro(des, p) || aBorde(des, p) < libre || o.no?.(p, Math.hypot(o.w, o.l) / 2) || o.otras?.some(k => dist(p, k.c) < Math.hypot(o.w, o.l) / 2 + Math.hypot(k.w, k.l) / 2 + (o.sep ?? 0))) continue;
    const pend = Math.hypot(...gradiente(m, p)), s = horasSol(lat, n, entreCasas(horizonte(m, lejos, des, p, o.arb), m, p, [...o.otras ?? [], ...o.bul ?? []])).horas, r = 40, alto = altura(m, p) - [0, 45, 90, 135, 180, 225, 270, 315].reduce((t, a) => t + altura(m, [x + r * Math.sin(a * R), y + r * Math.cos(a * R)]), 0) / 8, acc = o.acc ? dist(p, o.acc) : null;
    out.push({ p, pend, sol: s, alto, acc, nota: .4 * lim(1 - pend / .35) + .35 * lim(s / dia) + .15 * lim(.5 + alto / 4) + .1 * (acc === null ? .5 : lim(1 - acc / 200)) });
  }
  return out.sort((a, b) => b.nota - a.nota);
}
/** Los mejores que no quedan uno al lado del otro. */
export const separados = (a: Lugar[], d: number, n = 3) => a.reduce<Lugar[]>((s, x) => s.length < n && s.every(y => dist(x.p, y.p) >= d) ? [...s, x] : s, []);

/* ========== LUZ ADENTRO ========== */
export interface Vano { /** centro de la ventana en ejes de la casa */ x: number; y: number; /** hacia afuera */ n: P; w: number; z: number; h: number }
/** Sol en ejes de la casa: x a la derecha, y hacia atrás. */
export const solCasa = (v: V3, az: number): V3 => { const { f, d } = ejes(az); return [v[0] * d[0] + v[1] * d[1], -(v[0] * f[0] + v[1] * f[1]), v[2]] };
function recorta(q: P[], c: [number, number, number, number]) {
  const [x0, x1, y0, y1] = c; for (const [k, val, sg] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]] as [0 | 1, number, number][]) {
    const o: P[] = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], da = (a[k] - val) * sg, db = (b[k] - val) * sg; if (da >= 0) o.push(a); if (da * db < 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) } }); q = o; if (!q.length) break } return q;
}
/** Mancha de sol en el piso por una ventana, sin nada que la tape. */
export function mancha(v: Vano, s: V3, caja: [number, number, number, number]): P[] {
  if (s[2] <= .02 || s[0] * v.n[0] + s[1] * v.n[1] <= .01) return []; const t: P = [-v.n[1], v.n[0]], q = (k: number, z: number): P => [v.x + t[0] * k * v.w / 2 - s[0] * z / s[2], v.y + t[1] * k * v.w / 2 - s[1] * z / s[2]];
  return recorta([q(-1, v.z), q(1, v.z), q(1, v.z + v.h), q(-1, v.z + v.h)], caja);
}

/** Tabique en ejes de la casa: puntas y alto. */
export interface Muro2 { a: P; b: P; h: number }
/** Lo que puede tapar una ventana desde afuera: aleros, techo de la terraza o partes de la misma casa, en triángulos. */
export function delante(v: Vano, caras: V3[][]): V3[][] { const f = (p: V3) => (p[0] - v.x) * v.n[0] + (p[1] - v.y) * v.n[1]; return caras.filter(c => c.some(p => f(p) > .1) && c.some(p => p[2] > v.z + .02)).flatMap(c => c.slice(2).map((_, i) => [c[0], c[i + 1], c[i + 2]])) }
/** ¿El rayo que sale de `o` hacia `s` choca con el triángulo? */
function choca(o: V3, s: V3, [a, b, c]: V3[]) {
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], h = [s[1] * g[2] - s[2] * g[1], s[2] * g[0] - s[0] * g[2], s[0] * g[1] - s[1] * g[0]], d = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (Math.abs(d) < 1e-9) return false;
  const q = [o[0] - a[0], o[1] - a[1], o[2] - a[2]], u = (q[0] * h[0] + q[1] * h[1] + q[2] * h[2]) / d; if (u < 0 || u > 1) return false; const r = [q[1] * e[2] - q[2] * e[1], q[2] * e[0] - q[0] * e[2], q[0] * e[1] - q[1] * e[0]], w = (s[0] * r[0] + s[1] * r[1] + s[2] * r[2]) / d; return w >= 0 && u + w <= 1 && (g[0] * r[0] + g[1] * r[1] + g[2] * r[2]) / d > 1e-4;
}
const LIBRE = .1, desde = (v: Vano, k: number, z: number): V3 => [v.x - v.n[1] * k * v.w / 2 + v.n[0] * LIBRE, v.y + v.n[0] * k * v.w / 2 + v.n[1] * LIBRE, z];
/** Parte de la ventana que recibe sol directo, de 0 a 1. `t`: lo que da `delante`. */
export function luz(v: Vano, s: V3, t: V3[][], nu = 6, nz = 6) { if (s[2] <= .02 || s[0] * v.n[0] + s[1] * v.n[1] <= .01) return 0; if (!t.length) return 1; let n = 0; for (let i = 0; i < nu; i++) for (let j = 0; j < nz; j++) { const o = desde(v, 2 * (i + .5) / nu - 1, v.z + v.h * (j + .5) / nz); if (!t.some(x => choca(o, s, x))) n++ } return n / nu / nz }
/** Manchas de sol en el piso, descontando lo que tapan los aleros y los tabiques. */
export function manchas(v: Vano, s: V3, caja: [number, number, number, number], t: V3[][] = [], tab: Muro2[] = []): P[][] {
  if (!t.length && !tab.length) { const q = mancha(v, s, caja); return q.length > 2 ? [q] : [] } if (s[2] <= .02 || s[0] * v.n[0] + s[1] * v.n[1] <= .01) return [];
  const N = Math.max(8, Math.min(40, Math.round(v.w / .06))), Z = Math.max(8, Math.min(40, Math.round(v.h / .06))), out: P[][] = [];
  const pasa = (k: number, z: number) => { const o = desde(v, k, z); if (t.some(x => choca(o, s, x))) return false; const x0 = v.x - v.n[1] * k * v.w / 2, y0 = v.y + v.n[0] * k * v.w / 2, dx = -s[0] * z / s[2], dy = -s[1] * z / s[2]; return !tab.some(({ a, b, h }) => { const ex = b[0] - a[0], ey = b[1] - a[1], d = dx * ey - dy * ex; if (Math.abs(d) < 1e-9) return false; const u = ((a[0] - x0) * ey - (a[1] - y0) * ex) / d, w = ((a[0] - x0) * dy - (a[1] - y0) * dx) / d; return u > 0 && u < 1 && w >= 0 && w <= 1 && z * (1 - u) < h }) };
  for (let i = 0; i < N; i++) { const k0 = 2 * i / N - 1, k1 = 2 * (i + 1) / N - 1; let ini = -1; for (let j = 0; j <= Z; j++) { const si = j < Z && pasa((k0 + k1) / 2, v.z + v.h * (j + .5) / Z); if (si && ini < 0) ini = j; if (!si && ini >= 0) { const p = (k: number, j: number): P => { const z = v.z + v.h * j / Z; return [v.x - v.n[1] * k * v.w / 2 - s[0] * z / s[2], v.y + v.n[0] * k * v.w / 2 - s[1] * z / s[2]] }, q = recorta([p(k0, ini), p(k1, ini), p(k1, j), p(k0, j)], caja); if (q.length > 2) out.push(q); ini = -1 } } } return out;
}
/** Luz que llega a las ventanas de un lado, con memoria cada 3° de sol: mismo formato que pide `radiacion`. */
export function sombraLado(vanos: Vano[], caras: V3[][]) {
  const g = new Map<number, { v: Vano; t: V3[][] }[]>(), memo = new Map<string, number>(); for (const v of vanos) { const az = (Math.round(Math.atan2(-v.n[0], -v.n[1]) / R) + 360) % 360; g.set(az, [...g.get(az) ?? [], { v, t: delante(v, caras) }]) }
  return (az: number) => { const l = g.get(az); return l && l.some(x => x.t.length) ? (rel: number, alt: number) => { const a = Math.round(rel / 3) * 3, h = Math.max(1, Math.round(alt / 3) * 3), k = `${az},${a},${h}`; let r = memo.get(k); if (r === undefined) { const c = Math.cos(h * R), s: V3 = [-Math.sin(a * R) * c, -Math.cos(a * R) * c, Math.sin(h * R)], A = l.reduce((x, y) => x + y.v.w * y.v.h, 0); memo.set(k, r = l.reduce((x, y) => x + y.v.w * y.v.h * luz(y.v, s, y.t), 0) / A) } return r } : undefined };
}
export type Luz = ReturnType<typeof sombraLado>;

/* ========== EQUIPOS ========== */
export type Eq = 'acc' | 'emp' | 'pan' | 'gen' | 'eol' | 'tom' | 'tur' | 'poz' | 'fos' | 'hue' | 'inv' | 'gal' | 'com' | 'est' | 'len' | 'cam' | 'toa';
/** Los que la app sabe ubicar sola y medidas de partida de los de la huerta (m). */
export const AUTO: Eq[] = ['pan', 'gen', 'eol', 'fos', 'hue', 'inv', 'gal', 'com', 'est', 'len', 'cam', 'toa'];
export const TAM: Partial<Record<Eq, [number, number]>> = { hue: [10, 8], inv: [3, 4], gal: [3, 9], com: [2, 1], est: [2, 2], len: [4, 1], cam: [12, 8], toa: [1, 1] };
const radio = (q: string, t = TAM) => { const x = t[q as Eq] ?? TAM[q as Eq]; return x ? Math.hypot(...x) / 2 : 0 };
export type Equipos = Partial<Record<Eq, P>>;
export interface Puesta { c: P; az: number; w: number; l: number; alto: number; redonda?: boolean; /** metros a los que se acercó a otra, si se pidió */ cer?: number | null }
/** La electricidad de una casa es un solo sistema: se comparte o se aparta completa. */
export const LUZ: Eq[] = ['emp', 'pan', 'gen', 'eol', 'tom', 'tur'];
export const grupoEq = (k: Eq): string => LUZ.includes(k) ? 'luz' : k;
/** Lo que una casa tiene aparte: qué grupos son solo suyos y dónde están. Lo demás lo toma de los comunes. */
export interface Suyo { suyo: string[]; pro: Equipos }
const claves = (e: Equipos) => Object.keys(e) as Eq[], delG = (e: Equipos, g: string) => claves(e).filter(k => e[k] && grupoEq(k) == g);
/** Equipos que sirven a una casa: los suyos y los comunes que usa. */
export function equiposDe(com: Equipos, u: Suyo): Equipos { const o: Equipos = {}; for (const k of claves(com)) if (com[k] && !u.suyo.includes(grupoEq(k))) o[k] = com[k]; for (const k of claves(u.pro)) if (u.pro[k] && u.suyo.includes(grupoEq(k))) o[k] = u.pro[k]; return o }
/** Deja el grupo `g` solo para la casa `i`. Si nadie más usaba los comunes, pasan a ser suyos; si no, devuelve los que hay que ponerle aparte. */
export function aparta(com: Equipos, us: Suyo[], i: number, g: string): Eq[] {
  const u = us[i]; if (u.suyo.includes(g)) return []; u.suyo.push(g); const ks = delG(com, g); if (us.some((x, j) => j != i && !x.suyo.includes(g))) return ks; for (const k of ks) { u.pro[k] = com[k]; delete com[k] } return [];
}
/** Vuelve a los comunes. Si no hay, los suyos pasan a ser los comunes; si hay, los suyos se quitan. */
export function reune(com: Equipos, us: Suyo[], i: number, g: string) { const u = us[i], hay = delG(com, g).length > 0; u.suyo = u.suyo.filter(x => x != g); for (const k of delG(u.pro, g)) { if (!hay) com[k] = u.pro[k]; delete u.pro[k] } }
/** Después de sacar una casa: quita los comunes que nadie usa, y si queda una sola, todo vuelve a ser común. */
export function ordena(com: Equipos, us: Suyo[]) { for (const k of claves(com)) if (us.every(u => u.suyo.includes(grupoEq(k)))) delete com[k]; if (us.length == 1) for (const g of [...us[0].suyo]) reune(com, us, 0, g) }
/** Suma al horizonte la sombra de la casa, como un cilindro que la contiene. */
export function conCasa(t: Tapa, p: P, k: Puesta, dz = 0): Tapa { const d = dist(p, k.c), r = Math.hypot(k.w, k.l) / 2, az = rumbo(p, k.c), m = Math.asin(lim(r / Math.max(d, r + .01))) / R, h = Math.atan2(k.alto + dz - 1, Math.max(1, d - r)) / R; return a => { const q = Math.abs(((a - az + 540) % 360) - 180); return q < m ? Math.max(t(a), h) : t(a) } }
/** Lo mismo con varias casas a la vez. */
export const conCasas = (t: Tapa, m: Malla, p: P, ks: Puesta[] = []): Tapa => ks.reduce((a, k) => conCasa(a, p, k, altura(m, k.c) - altura(m, p)), t);
const huella = (k: Puesta): P[] => k.redonda ? Array.from({ length: 48 }, (_, i): P => [k.c[0] + k.w / 2 * Math.cos(i / 24 * Math.PI), k.c[1] + k.w / 2 * Math.sin(i / 24 * Math.PI)]) : esquinas(k.c, k.az, k.w, k.l);
/** Metros libres entre dos casas, de muro a muro. Cero si están pareadas; negativo si se montan. */
export function separacion(a: Puesta, b: Puesta) {
  const A = huella(a), B = huella(b), hueco = (q: P[]) => Math.max(...q.map((p, i) => { const r = q[(i + 1) % q.length], g = dist(p, r), v = (x: P) => (x[0] * (r[1] - p[1]) + x[1] * (p[0] - r[0])) / g, x = A.map(v), y = B.map(v); return Math.max(Math.min(...y) - Math.max(...x), Math.min(...x) - Math.max(...y)) })), g = Math.max(hueco(A), hueco(B));
  return g > 1e-6 ? Math.min(...A.map(p => aBorde(B, p)), ...B.map(p => aBorde(A, p))) : g;
}
/** Holgura para dar dos casas por pareadas (m). */
export const PAREO = .05;
/** Centro de una casa de `w` × `l` pegada al costado derecho (1) o izquierdo (-1) de otra, con los frentes alineados. */
export const parea = (o: Puesta, w: number, l: number, lado: 1 | -1): P => { const { f, d } = ejes(o.az), a = lado * (o.w + w) / 2, b = (o.l - l) / 2; return [o.c[0] + d[0] * a + f[0] * b, o.c[1] + d[1] * a + f[1] * b] };
/** Casas pareadas con la `i`, directamente o a través de otra. */
export function pegadas(ks: (Puesta | null)[], i: number): number[] { const v = [i]; for (const a of v) ks.forEach((k, j) => { if (k && ks[a] && !v.includes(j) && Math.abs(separacion(ks[a]!, k)) <= PAREO) v.push(j) }); return v.slice(1) }
/** Dónde queda `k` si acompaña a una casa que pasó de `a` a `b`, como un solo bloque. */
export function sigue(k: { c: P; az: number }, a: { c: P; az: number }, b: { c: P; az: number }): { c: P; az: number } { const g = (b.az - a.az) * R, s = Math.sin(g), c = Math.cos(g), x = k.c[0] - a.c[0], y = k.c[1] - a.c[1]; return { c: [b.c[0] + x * c + y * s, b.c[1] - x * s + y * c], az: (k.az + b.az - a.az + 720) % 360 } }
/** Centro de `k` para quedar a `d` metros de `o`, de muro a muro, sin girarla. Llega por el lado en que está; si `cabe` no lo acepta, por el más cercano a ese. */
export function acerca(k: Puesta, o: Puesta, d: number, cabe: (p: Puesta) => boolean = () => true): P | null {
  const a0 = dist(k.c, o.c) > .01 ? Math.atan2(k.c[1] - o.c[1], k.c[0] - o.c[0]) : 0;
  for (let i = 0; i < 48; i++) {
    const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 7.5 * R, en = (t: number): Puesta => ({ ...k, c: [o.c[0] + t * Math.cos(a), o.c[1] + t * Math.sin(a)] }); let x = 0, y = Math.hypot(k.w, k.l) + Math.hypot(o.w, o.l) + d;
    for (let j = 0; j < 40; j++) { const t = (x + y) / 2; if (separacion(en(t), o) < d) x = t; else y = t }
    if (cabe(en(y))) return en(y).c;
  } return null;
}
/** Sombra de las casas vecinas vista desde el centro de otra, con su planta real: sirve también pareadas. */
export const entreCasas = (t: Tapa, m: Malla, p: P, ks: Puesta[] = []): Tapa => { const v = ks.map(k => ({ q: huella(k), h: k.alto + altura(m, k.c) - altura(m, p) - 1 })); return v.length ? a => v.reduce((x, { q, h }) => { const d = rayo(q, p, a); return isFinite(d) ? Math.max(x, Math.atan2(h, Math.max(1, d)) / R) : x }, t(a)) : t };
export const inclinacion = (lat: number) => Math.min(70, Math.abs(lat) + 15);
export const alSol = (lat: number) => lat < 0 ? 0 : 180;
/** Busca un punto para un equipo. Devuelve null si nada cumple. */
export function ubica(q: Eq, m: Malla, lejos: number[], des: P[], lat: number, k: Puesta, e: Equipos, o: { arb: number; torre: number; tam?: typeof TAM; otras?: Puesta[]; /** otras casas a las que sirve; si falta, todas */ sirve?: Puesta[]; /** equipos que no usa esta casa, para no ponerlo encima */ mas?: [Eq, P][]; bul?: Puesta[]; no?: (p: P, r: number) => boolean }): P | null {
  const r = Math.hypot(k.w, k.l) / 2, z0 = q == 'fos' ? Math.min(...[k, ...o.sirve ?? o.otras ?? []].map(x => altura(m, x.c))) : altura(m, k.c), { f } = ejes(k.az), n = invierno(lat); let mejor: P | null = null, nota = -Infinity; const estorba = [...(Object.entries(e) as [Eq, P][]).filter(([i, x]) => x && i != q), ...o.mas ?? []].filter(([i]) => i != 'acc');
  const rq = radio(q, o.tam), [a, b] = q == 'pan' ? [r + 4, r + 50] : q == 'gen' ? [r + 8, r + 25] : q == 'fos' ? [r + 5, r + 30] : q == 'gal' ? [r + 10 + rq, r + 60] : q == 'com' ? [r + 8, r + 45] : q == 'hue' || q == 'inv' ? [r + 3 + rq, r + 60] : q == 'cam' ? [r + 2 + rq, r + 60] : q == 'toa' ? [r + 8, r + 40] : q == 'est' || q == 'len' ? [r + 1 + rq, r + 20] : [r + o.torre, r + 120];
  for (let d = a; d <= b; d += q == 'eol' ? 8 : 4) for (let az = 0; az < 360; az += 15) {
    const p: P = [k.c[0] + d * Math.sin(az * R), k.c[1] + d * Math.cos(az * R)]; if (!dentro(des, p) || aBorde(des, p) < (q == 'eol' ? o.torre : 3 + (rq > 1.5 ? rq - 1.5 : 0)) || o.no?.(p, rq) || o.otras?.some(x => dist(p, x.c) < Math.hypot(x.w, x.l) / 2 + a - r)) continue;
    if (estorba.some(([i, x]) => dist(p, x) < Math.max(4, rq + radio(i, o.tam) + 1, lejosDe(q, i)))) continue; const dz = altura(m, p) - z0;
    const v = q == 'pan' ? radiacion(lat, n, alSol(lat), inclinacion(lat), conCasas(entreCasas(horizonte(m, lejos, des, p, o.arb), m, p, o.bul), m, p, [k, ...o.otras ?? []])).E * (1 - .004 * d)
      : q == 'gen' ? -((p[0] - k.c[0]) * f[0] + (p[1] - k.c[1]) * f[1]) / d - .02 * d : q == 'fos' ? -Math.abs(dz + .03 * d) - .02 * d - (dz > 0 ? 5 : 0)
      : q == 'hue' || q == 'inv' ? horasSol(lat, 258, conCasas(entreCasas(horizonte(m, lejos, des, p, o.arb), m, p, o.bul), m, p, [k, ...o.otras ?? []])).horas - 25 * Math.hypot(...gradiente(m, p, 6)) - .04 * d : q == 'gal' ? -10 * Math.hypot(...gradiente(m, p, 6)) - .04 * d - (dz > 1 ? 1 : 0) : q == 'com' ? -.03 * d - (e.hue ? .1 * dist(p, e.hue) : 0) : q == 'est' ? .3 * Math.min(dz, 3) - .05 * d : q == 'len' ? -.05 * d : q == 'cam' ? -20 * Math.hypot(...gradiente(m, p, 6)) - .05 * d : q == 'toa' ? -.05 * Math.abs(d - r - 24) - (dz < -1 ? .5 : 0) : dz - .02 * d;
    if (v > nota) { nota = v; mejor = p }
  } return mejor;
}
/** Separaciones mínimas entre ellos (m). */
export function lejosDe(a: Eq, b: Eq) { const j = (x: Eq, y: Eq) => a == x && b == y || a == y && b == x; return j('fos', 'poz') || j('gal', 'poz') || j('com', 'poz') ? 20 : j('fos', 'hue') || j('fos', 'inv') || j('fos', 'cam') ? 5 : j('toa', 'fos') || j('toa', 'gal') || j('toa', 'com') || j('toa', 'gen') ? 10 : j('pan', 'pan') ? 8 : 0 }
export interface Rev { ok: boolean; t: string }
/** `t` y `otras`: nombre de esta casa y las demás del terreno. */
export function revisa(des: P[], m: Malla, k: Puesta, e: Equipos, o: { retiro: number; torre: number; t?: string; otras?: (Puesta & { t: string })[]; sep?: number; /** lo que cada casa tiene aparte, esta primero y después las `otras` */ pro?: Suyo[] }): Rev[] {
  const r: Rev[] = [], pon = (ok: boolean, t: string) => r.push({ ok, t }), n1 = (x: number) => x.toLocaleString('es', { maximumFractionDigits: x < 10 ? 1 : 0 }), L = [{ ...k, t: o.t ?? 'la casa' }, ...o.otras ?? []], may = (t: string) => t[0].toUpperCase() + t.slice(1), dx = (p: P, x: Puesta) => Math.max(0, dist(p, x.c) - Math.hypot(x.w, x.l) / 2), cerca = (p: P) => L.reduce((a, x) => dx(p, x) < dx(p, a) ? x : a), dc = (p: P) => dx(p, cerca(p));
  for (const x of L) { const b = Math.min(...esquinas(x.c, x.az, x.w, x.l).map(p => dentro(des, p) ? aBorde(des, p) : -1)); pon(b >= o.retiro - .05, b < 0 ? `${may(x.t)} se sale del deslinde.` : `${may(x.t)} queda a ${n1(b)} m del deslinde${b < o.retiro - .05 ? `, menos que los ${n1(o.retiro)} m que pediste` : ''}.`) }
  if (L.length > 1) { const sep = o.sep ?? 0, par = L.flatMap((x, i) => L.slice(i + 1).map(y => ({ x, y, s: separacion(x, y), pide: Math.min(sep, x.cer ?? sep, y.cer ?? sep) }))), junta = par.filter(v => Math.abs(v.s) <= PAREO), mal = par.filter(v => v.s < -PAREO || v.s > PAREO && v.s < v.pide - .05); for (const { x, y } of junta) pon(true, `${may(x.t)} y ${y.t} están pareadas.`); for (const { x, y, s, pide } of mal) pon(false, s < 0 ? `${may(x.t)} y ${y.t} se montan una sobre otra.` : `Entre ${x.t} y ${y.t} hay ${n1(s)} m, menos que los ${n1(pide)} m que pediste.`); if (!mal.length && junta.length < par.length && sep > 0) pon(true, `Entre ${junta.length ? 'las demás' : 'las casas'} quedan ${n1(Math.min(sep, ...par.filter(v => v.s > PAREO).map(v => v.s)))} m o más.`) }
  const N: Record<Eq, string> = { acc: 'El acceso', emp: 'El empalme', pan: 'Los paneles', gen: 'El generador', eol: 'La torre de viento', tom: 'La toma de agua', tur: 'La turbina', poz: 'El pozo', fos: 'La fosa', hue: 'La huerta', inv: 'El invernadero', gal: 'El gallinero', com: 'La compostera', est: 'El estanque', len: 'La leñera', cam: 'El campo de tubos', toa: 'La toma de aire' };
  // cada equipo con su nombre y las casas a las que sirve; los de una sola casa llevan el nombre de ella
  type Ins = { p: P; t: string; sirve: typeof L }; const cada = L.map((x, i) => ({ x, u: o.pro?.[i] ?? { suyo: [], pro: {} } })), min = (t: string) => t[0].toLowerCase() + t.slice(1), de = (t: string) => t.replace(/^el /, 'del ').replace(/^la /, 'de la ');
  const hay = (q: Eq): Ins[] => { const g = grupoEq(q), usan = cada.filter(c => !c.u.suyo.includes(g)).map(c => c.x); return [...(e[q] && usan.length ? [{ p: e[q]!, t: N[q], sirve: usan }] : []), ...cada.flatMap(c => c.u.suyo.includes(g) && c.u.pro[q] ? [{ p: c.u.pro[q]!, t: `${N[q]} de ${c.x.t}`, sirve: [c.x] }] : [])] };
  /** Distancias entre todos los de un tipo y todos los de otro: cada una que falla o, si ninguna, la menor. */
  const pares = (a: Eq, b: Eq, pide: number) => { const v = hay(a).flatMap(x => hay(b).map(y => ({ x, y, d: dist(x.p, y.p) }))).sort((x, y) => x.d - y.d), mal = v.filter(z => z.d < pide); return mal.length ? mal : v.slice(0, 1) };
  /** Combinaciones distintas de dos equipos que usa una misma casa. */
  const juntos = (a: Eq, b: Eq) => { const v: { x?: Ins; y?: Ins }[] = []; for (const { x: c } of cada) { const x = hay(a).find(i => i.sirve.includes(c)), y = hay(b).find(i => i.sirve.includes(c)); if ((x || y) && !v.some(w => w.x?.p == x?.p && w.y?.p == y?.p)) v.push({ x, y }) } return v };
  for (const i of ['pan', 'gen', 'eol', 'fos', 'poz', 'hue', 'inv', 'gal', 'com', 'est', 'len', 'cam', 'toa'] as Eq[]) for (const x of hay(i)) if (!dentro(des, x.p)) pon(false, `${x.t} queda${i == 'pan' ? 'n' : ''} fuera del deslinde.`);
  for (const x of hay('gen')) { const d = dc(x.p); pon(d >= 6, `${x.t} queda a ${n1(d)} m de ${cerca(x.p).t}${d < 6 ? '. Déjalo a 6 m o más, por el ruido y el monóxido' : ''}.`) }
  for (const x of hay('eol')) { const d = Math.min(dc(x.p), aBorde(des, x.p)), s = x.t == N.eol ? '' : ` ${de(x.sirve[0].t)}`; pon(d >= o.torre, d >= o.torre ? `Si la torre${s} cae, no alcanza ${L.length > 1 ? 'ninguna casa' : 'la casa'} ni al vecino.` : `La torre${s} mide ${n1(o.torre)} m y tiene solo ${n1(d)} m libres hasta la casa o el deslinde.`) }
  for (const { p, t, sirve } of hay('fos')) { const so = (x: Puesta) => altura(m, x.c) - altura(m, p) - .02 * dx(p, x), x = sirve.reduce((a, y) => so(y) < so(a) ? y : a), bien = so(x) >= 0; pon(bien, bien ? `${t} queda más abajo que ${L.length == 1 ? 'la casa' : sirve.length == L.length ? 'todas las casas' : sirve.length > 1 ? 'las casas que la usan' : t == N.fos ? x.t : 'ella'}: el agua corre sola.` : `${t} queda casi al nivel de ${x.t} o más arriba. Muévela cerro abajo o suma una bomba.`) }
  for (const { x, y, d } of pares('fos', 'poz', 20)) pon(d >= 20, `Entre ${min(x.t)} y ${min(y.t)} hay ${n1(d)} m${d < 20 ? '. El mínimo es 20 m' : ''}.`);
  for (const i of ['gal', 'com'] as Eq[]) for (const { x, y, d } of pares(i, 'poz', 20)) pon(d >= 20, `${x.t} queda a ${n1(d)} m ${de(min(y.t))}${d < 20 ? '. Déjalo a 20 m o más' : ''}.`);
  for (const x of hay('gal')) { const d = dc(x.p); pon(d >= 8, `${x.t} queda a ${n1(d)} m de ${cerca(x.p).t}${d < 8 ? '. A menos de 8 m se sienten el olor y las moscas' : ''}.`) }
  for (const i of ['fos', 'gal', 'com', 'gen'] as Eq[]) for (const { x, y, d } of pares('toa', i, 10)) if (d < 10) pon(false, `${x.t} queda a ${n1(d)} m: muy cerca ${de(min(y.t))}. Sepárala 10 m o más.`);
  for (const i of ['cam', 'hue'] as Eq[]) for (const { x, y, d } of pares(i, 'fos', 5)) if (d < 5) pon(false, `${x.t} queda sobre los drenes ${de(min(y.t))}. Sepáralos 5 m o más.`);
  for (const { x, y } of juntos('est', 'hue')) if (x && y) { const h = altura(m, x.p) - altura(m, y.p); pon(h >= 1, h >= 1 ? `${x.t} queda ${n1(h)} m más arriba que ${min(y.t)}: riega solo.` : `${x.t} queda al nivel de ${min(y.t)} o más abajo. Súbelo sobre una base de 1 m o usa una bomba chica.`) }
  for (const { x, y } of juntos('tom', 'tur')) if (x && y) { const h = altura(m, x.p) - altura(m, y.p); pon(h >= 1, h >= 1 ? `Entre ${min(x.t)} y ${min(y.t)} hay ${n1(h)} m de desnivel según el mapa. Mídelo antes de comprar.` : `${x.t} tiene que quedar más arriba que ${min(y.t)}.`) } else pon(false, 'Para la turbina de agua ubica la toma y la turbina.');
  return r;
}
