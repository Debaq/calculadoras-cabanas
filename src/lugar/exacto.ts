/** Medidas exactas del terreno: metros por grado, UTM, lectura de coordenadas y rumbos, y puntos por medidas. Sin DOM. */
import type { P } from './calculo';
const R = Math.PI / 180, A = 6378137, F = 1 / 298.257223563, N = F / (2 - F), K0 = .9996, B = A / (1 + N) * (1 + N ** 2 / 4 + N ** 4 / 64);
const AL = [N / 2 - 2 / 3 * N ** 2 + 5 / 16 * N ** 3, 13 / 48 * N ** 2 - 3 / 5 * N ** 3, 61 / 240 * N ** 3], BE = [N / 2 - 2 / 3 * N ** 2 + 37 / 96 * N ** 3, N ** 2 / 48 + N ** 3 / 15, 17 / 480 * N ** 3], DE = [2 * N - 2 / 3 * N ** 2 - 2 * N ** 3, 7 / 3 * N ** 2 - 8 / 5 * N ** 3, 56 / 15 * N ** 3];
/** Metros por grado de longitud y de latitud en el elipsoide WGS84. */
export const escala = (lat: number): P => { const c = (k: number) => Math.cos(k * lat * R); return [111412.84 * c(1) - 93.5 * c(3) + .118 * c(5), 111132.92 - 559.82 * c(2) + 1.175 * c(4) - .0023 * c(6)] };
export interface Utm { e: number; n: number; h: number; sur: boolean }
export const husoDe = (lon: number) => Math.min(60, Math.max(1, Math.floor((lon + 180) / 6) + 1));
export function aUtm(lat: number, lon: number, h = husoDe(lon)): Utm {
  const s = Math.sin(lat * R), k = 2 * Math.sqrt(N) / (1 + N), t = Math.sinh(Math.atanh(s) - k * Math.atanh(k * s)), dl = (lon - (h * 6 - 183)) * R, x = Math.atan2(t, Math.cos(dl)), y = Math.atanh(Math.sin(dl) / Math.sqrt(1 + t * t));
  return { e: 5e5 + K0 * B * (y + AL.reduce((q, a, j) => q + a * Math.cos(2 * (j + 1) * x) * Math.sinh(2 * (j + 1) * y), 0)), n: (lat < 0 ? 1e7 : 0) + K0 * B * (x + AL.reduce((q, a, j) => q + a * Math.sin(2 * (j + 1) * x) * Math.cosh(2 * (j + 1) * y), 0)), h, sur: lat < 0 };
}
export function deUtm({ e, n, h, sur }: Utm): [number, number] {
  const x = (n - (sur ? 1e7 : 0)) / K0 / B, y = (e - 5e5) / K0 / B, a = x - BE.reduce((q, b, j) => q + b * Math.sin(2 * (j + 1) * x) * Math.cosh(2 * (j + 1) * y), 0), b = y - BE.reduce((q, b, j) => q + b * Math.cos(2 * (j + 1) * x) * Math.sinh(2 * (j + 1) * y), 0), c = Math.asin(Math.sin(a) / Math.cosh(b));
  return [(c + DE.reduce((q, d, j) => q + d * Math.sin(2 * (j + 1) * c), 0)) / R, h * 6 - 183 + Math.atan2(Math.sinh(b), Math.cos(a)) / R];
}
/** Grados que hay que sumar a un rumbo geográfico para tener el del plano UTM. */
export function convergencia(lat: number, lon: number) { const h = husoDe(lon), a = aUtm(lat, lon, h), b = aUtm(lat + 1e-3, lon, h); return Math.atan2(b.e - a.e, b.n - a.n) / R }

/** Número como se escribe en un plano: «5.650.123,45», «5650123.45» o «35,2». */
export function numero(t: string): number {
  let s = t.trim().replace(/[.,]+$/, ''); const p = s.lastIndexOf('.'), c = s.lastIndexOf(','), dec = p >= 0 && c >= 0 ? (p > c ? '.' : ',') : (s.match(/[.,]/g) ?? []).length == 1 ? s[Math.max(p, c)] : '';
  s = s.replace(/[.,]/g, x => x == dec ? 'd' : '').replace('d', '.'); return /^-?\d+(\.\d+)?$/.test(s) ? +s : NaN;
}
const GMS = String.raw`(\d+(?:[.,]\d+)?)\s*[°º]\s*(?:(\d+(?:[.,]\d+)?)\s*['′’]\s*)?(?:(\d+(?:[.,]\d+)?)\s*(?:"|″|”|'')\s*)?`, gms = (m: (string | undefined)[], i: number) => numero(m[i]!) + (m[i + 1] ? numero(m[i + 1]!) / 60 : 0) + (m[i + 2] ? numero(m[i + 2]!) / 3600 : 0);
/** Rumbo en grados desde el norte: «87,5», «87°30'» o por cuadrante, «N 45°30' E». */
export function rumboDe(t: string): number | null {
  const s = t.trim().toUpperCase(), q = s.match(/^([NS])\s*(.+?)\s*([EOW])$/), g = (q ? q[2] : s).trim(), m = g.match(new RegExp(`^${GMS}$`)), v = m ? gms(m, 1) : numero(g); if (!isFinite(v)) return null;
  if (q) { if (v < 0 || v > 90) return null; const e = q[3] == 'E'; return q[1] == 'N' ? (e ? v : (360 - v) % 360) : e ? 180 - v : 180 + v } return v < -360 || v > 720 ? null : ((v % 360) + 360) % 360;
}
const esE = (x: number) => x >= 1e5 && x < 9e5, esN = (x: number) => x >= 1e6 && x < 1e7;
/** Una línea con un punto, en grados o UTM sur. Acepta número o nombre delante y altura detrás. */
export function punto(l: string, h: number, sur = true): [number, number] | null {
  const d = [...l.toUpperCase().matchAll(new RegExp(`(-?)${GMS}([NSEWO])?`, 'g'))]; if (d.length == 2) { const v = d.map(m => gms(m, 2) * (m[1] || /[SWO]/.test(m[5] ?? '') ? -1 : 1)), al = /[EWO]/.test(d[0][5] ?? ''), r: [number, number] = al ? [v[1], v[0]] : [v[0], v[1]]; return Math.abs(r[0]) <= 66 && Math.abs(r[1]) <= 180 ? r : null }
  const t = l.replace(/,(?=\s*-?\d+\.\d)/g, ' ').replace(/(\d{6}),(?=\d{7}\b)|(\d{7}),(?=\d{6}\b)/g, '$1$2 ').match(/(?<![\p{L}\d_])-?\d[\d.,]*/gu) ?? [], v = t.map(numero);
  for (let i = 0; i + 1 < v.length; i++) { let [a, b] = [v[i], v[i + 1]]; if (esN(b) && /^\d{3}\.\d{3}$/.test(t[i])) a *= 1e3; if (esN(a) && /^\d{3}\.\d{3}[.,]?$/.test(t[i + 1])) b *= 1e3; if (esE(a) && esN(b)) return deUtm({ e: a, n: b, h, sur }); if (esN(a) && esE(b)) return deUtm({ e: b, n: a, h, sur }) }
  for (let i = 0; i + 1 < v.length; i++) if (/[.,]\d/.test(t[i]) && /[.,]\d/.test(t[i + 1])) { const [a, b] = [v[i], v[i + 1]]; if (Math.abs(a) <= 66 && Math.abs(b) <= 180) return [a, b]; if (Math.abs(b) <= 66 && Math.abs(a) <= 180) return [b, a] } return null;
}
/** Lista pegada de un plano o planilla, o el contenido de un KML. `malas`: líneas con números que no son un punto. */
export function lista(t: string, h: number, sur = true): { p: [number, number][]; malas: string[] } {
  let p: [number, number][] = []; const malas: string[] = []; if (/<coordinates>/i.test(t)) { for (const m of t.matchAll(/<coordinates>([^<]*)</gi)) { const q = m[1].trim().split(/\s+/).map(x => x.split(',').map(Number)).filter(x => x.length > 1 && isFinite(x[0]) && isFinite(x[1]) && Math.abs(x[1]) <= 66 && Math.abs(x[0]) <= 180).map(([o, a]): [number, number] => [a, o]); if (q.length > p.length) p = q } }
  else for (const l of t.split(/[\n;]+/)) { if (!/\d/.test(l)) continue; const q = punto(l, h, sur); if (q) p.push(q); else malas.push(l.trim().slice(0, 40)) }
  const a = p[0], z = p[p.length - 1]; if (p.length > 3 && Math.abs(a[0] - z[0]) < 1e-7 && Math.abs(a[1] - z[1]) < 1e-7) p.pop(); return { p, malas };
}

/** Punto a `l` metros de otro, con rumbo geográfico. */
export const polar = ([x, y]: P, l: number, r: number): P => [x + l * Math.sin(r * R), y + l * Math.cos(r * R)];
/** Punto a `da` metros de `a` y `db` de `b`; `izq`: a la izquierda mirando de `a` a `b`. */
export function dosMedidas(a: P, da: number, b: P, db: number, izq: boolean): P | null { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); if (d < .01) return null; const t = (da * da - db * db + d * d) / 2 / d, q = da * da - t * t; if (q < -1e-6) return null; const h = Math.sqrt(Math.max(0, q)) * (izq ? 1 : -1); return [a[0] + (dx * t - dy * h) / d, a[1] + (dy * t + dx * h) / d] }
/** Punto del lado más cercano a `p`. */
export function pie(a: P, b: P, p: P): P { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return [a[0] + dx * t, a[1] + dy * t] }
/** Cambia largo o rumbo del lado `i` y corre las esquinas que siguen, para no alterar sus lados. */
export function cambiaLado(d: P[], i: number, l: number, r: number): P[] { const q = polar(d[i], l, r), dx = q[0] - d[i + 1][0], dy = q[1] - d[i + 1][1]; return d.map((p, j) => j > i ? [p[0] + dx, p[1] + dy] : p) }
/** Ángulo interior en la esquina `i`. */
export function angulo(d: P[], i: number) { const n = d.length, g = d.reduce((s, a, j) => { const b = d[(j + 1) % n]; return s + a[0] * b[1] - b[0] * a[1] }, 0) > 0, p = d[i], a = d[(i + n - 1) % n], b = d[(i + 1) % n], v = (Math.atan2(a[1] - p[1], a[0] - p[0]) - Math.atan2(b[1] - p[1], b[0] - p[0])) / R; return (((g ? v : -v) % 360) + 360) % 360 }
/** Dos lados que no son vecinos se cruzan. */
export function cruza(d: P[]) { const n = d.length, o = (a: P, b: P, c: P) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (!i && j == n - 1) continue; const a = d[i], b = d[i + 1], c = d[j], e = d[(j + 1) % n]; if (o(a, b, c) * o(a, b, e) < 0 && o(c, e, a) * o(c, e, b) < 0) return true } return false }
/** Distancia de la casa a la línea de un lado, positiva hacia adentro, y hacia dónde crece. `pts`: su contorno. */
export function alLado(d: P[], i: number, pts: P[]): { m: number; n: P } { const a = d[i], b = d[(i + 1) % d.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = d.reduce((q, p, j) => { const x = d[(j + 1) % d.length]; return q + p[0] * x[1] - x[0] * p[1] }, 0) > 0 ? 1 : -1, n: P = [-(b[1] - a[1]) / l * s, (b[0] - a[0]) / l * s]; return { m: Math.min(...pts.map(p => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1])), n } }
/** Cuánto correr la casa para que quede a esas distancias de uno o dos lados. Nulo si los lados son casi paralelos. */
export function corre(d: P[], pts: P[], v: { i: number; m: number }[]): P | null {
  const [a, b] = v.map(x => { const q = alLado(d, x.i, pts); return { n: q.n, k: x.m - q.m } }); if (!b) return [a.n[0] * a.k, a.n[1] * a.k]; const t = a.n[0] * b.n[1] - a.n[1] * b.n[0]; return Math.abs(t) < .17 ? null : [(a.k * b.n[1] - b.k * a.n[1]) / t, (a.n[0] * b.k - b.n[0] * a.k) / t];
}

/** Punto de una cota. `a` lo ata a algo que se puede mover: `d0` esquina, `l0` lado, `c0` casa, `c0:1` esquina de casa, `e-1:fos` equipo. */
export interface Pc { a: string; p: P }
export type Cota = [Pc, Pc];
/** Dónde está cada punta hoy. Lo que ya no existe queda donde estaba; contra un lado se mide a escuadra. */
export function puntas([a, b]: Cota, d: P[], busca: (a: string) => P | null): [P, P] {
  const f = (x: Pc) => x.a && x.a[0] != 'l' ? busca(x.a) ?? x.p : x.p, g = (x: Pc, o: Pc) => { const i = +x.a.slice(1); return x.a[0] == 'l' && o.a[0] != 'l' && d[i] ? pie(d[i], d[(i + 1) % d.length], f(o)) : f(x) }; return [g(a, b), g(b, a)];
}
/** Renumera lo atado al poner (`mas` = 1) o quitar (`mas` = -1) la esquina o casa `i`. */
export function renumera(c: Cota[], t: 'd' | 'c' | 'k' | 'h', i: number, mas: 1 | -1): Cota[] {
  return c.map(k => k.map(x => { const m = x.a.match(/^([dlcekh])(-?\d+)(.*)$/); if (!m || !({ d: 'dl', c: 'ce', k: 'k', h: 'h' }[t]).includes(m[1]) || +m[2] < 0) return x; const j = +m[2]; if (mas < 0 && (j == i || m[1] == 'l' && j == i - 1)) return { a: '', p: x.p }; return j >= i ? { a: `${m[1]}${j + mas}${m[3]}`, p: x.p } : x }) as Cota);
}
