/** Lo que ya está en el terreno: cauces, rocas, árboles y cascadas; y las alturas que midió la persona. Sin DOM. */
import { Eq, Malla, P, Puesta, aBorde, altura, dentro, dist, esquinas, rumbo } from './calculo';
import { pie } from './exacto';
export type Tipo = 'agua' | 'roca' | 'arbol' | 'caida';
/** `an`: ancho de la roca o la caída, o copa del árbol. `la`: largo de la roca, hacia el rumbo `az`. `al`: alto. El cauce lleva un ancho por punto en `w`. */
export interface Cosa { t: Tipo; n: string; p: P[]; w: number[]; an: number; la: number; al: number; az: number }
/** Punto con altura medida, en metros sobre el primero de la lista. */
export interface Nivel { p: P; z: number }
export const TIPO: Record<Tipo, string> = { agua: 'Cauce', roca: 'Roca', arbol: 'Árbol', caida: 'Cascada' };
export const PARTE: Record<Tipo, Pick<Cosa, 'an' | 'la' | 'al'>> = { agua: { an: 2, la: 0, al: 0 }, roca: { an: 3, la: 6, al: 3 }, arbol: { an: 8, la: 0, al: 20 }, caida: { an: 2, la: 0, al: 5 } };
export const MAXK = 60, MAXP = 300, MAXN = 60;
const R = Math.PI / 180, nu = (v: unknown, a: number, b: number, d: number) => typeof v == 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, pto = (v: any): v is P => Array.isArray(v) && v.length == 2 && v.every(x => typeof x == 'number' && isFinite(x));
export const sanaCosas = (g: any): Cosa[] => !Array.isArray(g) ? [] : g.slice(0, MAXK).flatMap((x: any): Cosa[] => {
  const t = x?.t as Tipo; if (typeof t != 'string' || !Object.hasOwn(TIPO, t)) return []; const p: P[] = Array.isArray(x.p) ? x.p.filter(pto).slice(0, t == 'agua' ? MAXP : 1) : [], d = PARTE[t]; if (t != 'agua' && !p.length) return [];
  return [{ t, n: String(x.n ?? TIPO[t]).slice(0, 40), p, w: t == 'agua' ? p.map((_, i) => nu(x.w?.[i], .1, 200, d.an)) : [], an: nu(x.an, .1, 200, d.an), la: nu(x.la, 0, 200, d.la), al: nu(x.al, 0, 120, d.al), az: nu(x.az, 0, 360, 0) }];
});
export const sanaNiv = (g: any): Nivel[] => { const l = Array.isArray(g) ? g.filter((x: any) => pto(x?.p)).slice(0, MAXN).map((x: any) => ({ p: x.p, z: nu(x.z, -500, 500, 0) })) : [], z = l[0]?.z ?? 0; return l.map(x => ({ p: x.p, z: x.z - z })) };
export const nuevo = (t: Tipo, l: Cosa[]): string => { let i = 1; while (l.some(x => x.n == `${TIPO[t]} ${i}`)) i++; return `${TIPO[t]} ${i}` };

/* ========== FORMA Y DISTANCIAS ========== */
export const largo = (p: P[]) => p.slice(1).reduce((s, x, i) => s + dist(p[i], x), 0);
/** Contorno del cauce con su ancho en cada punto. */
export function banda(p: P[], w: number[]): P[] {
  if (p.length < 2) return []; const a: P[] = [], b: P[] = []; p.forEach((q, i) => {
    const u = i ? rumbo(p[i - 1], q) : rumbo(q, p[1]), v = i < p.length - 1 ? rumbo(q, p[i + 1]) : u, g = ((v - u + 540) % 360) - 180, m = (u + g / 2 + 90) * R, k = w[i] / 2 / Math.max(.5, Math.cos(g / 2 * R)); a.push([q[0] + Math.sin(m) * k, q[1] + Math.cos(m) * k]); b.push([q[0] - Math.sin(m) * k, q[1] - Math.cos(m) * k]);
  }); return [...a, ...b.reverse()];
}
/** Metros hasta la orilla. Negativo dentro del agua. */
export function aOrilla(c: Cosa, q: P): number {
  if (c.p.length < 2) return c.p.length ? dist(c.p[0], q) - c.w[0] / 2 : Infinity;
  return Math.min(...c.p.slice(1).map((b, i) => { const a = c.p[i], f = pie(a, b, q), l = dist(a, b), t = l ? dist(a, f) / l : 0; return dist(f, q) - (c.w[i] * (1 - t) + c.w[i + 1] * t) / 2 }));
}
export const planta = (c: Cosa): P[] => c.t == 'roca' ? esquinas(c.p[0], c.az, c.an, c.la) : c.t == 'arbol' ? Array.from({ length: 24 }, (_, i): P => [c.p[0][0] + c.an / 2 * Math.cos(i * 15 * R), c.p[0][1] + c.an / 2 * Math.sin(i * 15 * R)]) : c.t == 'agua' ? banda(c.p, c.w) : [];
/** Metros de un punto a la cosa; negativo si está encima. Al árbol se mide desde el borde de su copa. */
export function aCosa(c: Cosa, q: P): number { if (c.t == 'agua') return aOrilla(c, q); if (c.t != 'roca') return dist(c.p[0], q) - c.an / 2; const e = planta(c), d = aBorde(e, q); return dentro(e, q) ? -d : d }
/** Lo que no deja poner algo de radio `r` en `q`: `ag` metros al agua y 1 m a rocas y copas. */
export const estorba = (l: Cosa[], q: P, r: number, ag: number) => l.some(c => aCosa(c, q) < r + (c.t == 'agua' || c.t == 'caida' ? ag : 1));
/** Rocas y árboles como cuerpos que dan sombra. */
export const bultos = (l: Cosa[]): Puesta[] => l.filter(c => (c.t == 'roca' || c.t == 'arbol') && c.al > 0).map(c => ({ c: c.p[0], az: c.az, w: c.an, l: c.t == 'arbol' ? c.an : c.la, alto: c.al, redonda: c.t == 'arbol' }));
/** Quita los puntos que se apartan menos de `e` metros de la línea. Devuelve cuáles quedan. */
export function simplifica(p: P[], e: number): number[] {
  const va = (a: number, b: number): number[] => { let m = 0, k = -1; for (let i = a + 1; i < b; i++) { const d = dist(p[i], pie(p[a], p[b], p[i])); if (d > m) { m = d; k = i } } return m > e ? [...va(a, k), ...va(k, b).slice(1)] : [a, b] }; return p.length < 3 ? p.map((_, i) => i) : va(0, p.length - 1);
}
/** Lecturas del GPS al caminar: deja las buenas y promedia de a varias, para que no quede en zigzag. */
export function camina(l: [P, number][], error = 15, cada = 4): P[] {
  const b = l.filter(x => x[1] <= error), o: P[] = []; let g: [P, number][] = []; const cierra = () => { if (!g.length) return; const w = g.map(x => 1 / Math.max(1, x[1]) ** 2), t = w.reduce((a, c) => a + c); o.push([g.reduce((s, x, i) => s + x[0][0] * w[i], 0) / t, g.reduce((s, x, i) => s + x[0][1] * w[i], 0) / t]); g = [] };
  for (const x of b) { if (g.length && dist(g[0][0], x[0]) > cada) cierra(); g.push(x) } cierra(); return simplifica(o, 1.5).map(i => o[i]);
}

/* ========== ALTURAS CON EL CELULAR ========== */
/** Ángulo sobre el horizonte hacia donde apunta el celular: su cámara o su canto largo. `beta` y `gamma` del sensor, en grados. */
export const mira = (beta: number, gamma: number, camara: boolean) => Math.asin(Math.min(1, Math.max(-1, camara ? -Math.cos(beta * R) * Math.cos(gamma * R) : Math.sin(beta * R)))) / R;
/** Alto entre dos miradas desde `d` metros, y cuánto cambia si cada ángulo falla 1°. */
export function altoDe(d: number, arriba: number, base = 0, dos = true): { h: number; e: number } { const s = (a: number) => d * R / Math.cos(a * R) ** 2; return { h: d * (Math.tan(arriba * R) - Math.tan(base * R)), e: Math.hypot(s(arriba), dos ? s(base) : 0) } }
/** Con una vara parada al lado: el alto y su sombra están en la misma proporción. */
export const porSombra = (sombra: number, vara: number, sVara: number) => sombra * vara / sVara;
/** Lleva el relieve del mapa a las alturas medidas. Cada una corrige su alrededor y deja de pesar a los 40 m. */
export function corrige(m: Malla, l: Nivel[], alcance = 40): Malla {
  if (l.length < 2) return m; const z = [...m.z], q: Malla = { ...m, z }, z0 = altura(m, l[0].p);
  for (let v = 0; v < 25; v++) {
    const r = l.map(x => z0 + x.z - altura(q, x.p)); if (Math.max(...r.map(Math.abs)) < .01) break; const s = [...z];
    for (let j = 0; j < m.n; j++) for (let i = 0; i < m.n; i++) { const p: P = [m.x0 + i * m.paso, m.y0 + j * m.paso]; let a = 0, b = 0, c = 0; l.forEach((x, k) => { const d = dist(p, x.p), g = d >= alcance ? 0 : (1 - (d / alcance) ** 2) ** 2, w = g / (d * d + .25); a += w * r[k]; b += w; c = Math.max(c, g) }); if (b) s[j * m.n + i] = z[j * m.n + i] + a / b * c } for (let i = 0; i < z.length; i++) z[i] = s[i];
  } for (let i = 0; i < z.length; i++) z[i] = +z[i].toFixed(2); return q;
}

/* ========== AVISOS ========== */
const n1 = (x: number) => x.toLocaleString('es', { maximumFractionDigits: x < 10 ? 1 : 0 }), may = (t: string) => t[0].toUpperCase() + t.slice(1), al = (t: string) => t.replace(/^/, 'a ');
/** Metros libres entre una casa y una cosa. */
export function libre(k: Puesta, c: Cosa): number {
  const e = k.redonda ? Array.from({ length: 24 }, (_, i): P => [k.c[0] + k.w / 2 * Math.cos(i * 15 * R), k.c[1] + k.w / 2 * Math.sin(i * 15 * R)]) : esquinas(k.c, k.az, k.w, k.l), b = e.flatMap((a, i) => { const s = e[(i + 1) % e.length], n = Math.max(1, Math.ceil(dist(a, s))); return Array.from({ length: n }, (_, j): P => [a[0] + (s[0] - a[0]) * j / n, a[1] + (s[1] - a[1]) * j / n]) });
  const d = Math.min(aCosa(c, k.c), ...b.map(q => aCosa(c, q))); return d > 0 && planta(c).some(q => dentro(e, q)) || d > 0 && c.t == 'agua' && c.p.some(q => dentro(e, q)) ? -.1 : d;
}
/** `casas`: con su nombre, como «la casa». `ag`: distancia al agua que se pidió. */
export function revisaCosas(l: Cosa[], m: Malla, casas: (Puesta & { t: string })[], eqs: { k: Eq; p: P; n: string }[], ag: number): { ok: boolean; t: string }[] {
  const r: { ok: boolean; t: string }[] = [], pon = (ok: boolean, t: string) => r.push({ ok, t }), agua = l.filter(c => c.t == 'agua' && c.p.length > 1);
  for (const k of casas) for (const c of l) {
    if (c.t == 'agua' && c.p.length < 2) continue; const d = libre(k, c), T = may(k.t); if (d < 0 && c.t != 'arbol') { pon(false, `${T} queda encima de ${c.n}.`); continue }
    if (c.t == 'agua') { const q = c.p.slice(1).map((b, i) => pie(c.p[i], b, k.c)).reduce((a, b) => dist(a, k.c) <= dist(b, k.c) ? a : b), h = altura(m, k.c) - altura(m, q); if (d < ag - .05) pon(false, `${T} queda a ${n1(d)} m de ${c.n}, menos que los ${n1(ag)} m que pediste.`); if (d < 40) pon(h >= 1.5, h >= 1.5 ? `${T} queda ${n1(h)} m más arriba que ${c.n}.` : `${T} queda casi al nivel de ${c.n}. Averigua hasta dónde sube el agua en una crecida.`) }
    if (c.t == 'arbol') { const s = dist(k.c, c.p[0]) - Math.hypot(k.w, k.l) / 2; if (s < c.al) pon(false, `Si cae, ${c.n} alcanza ${al(k.t)}: mide ${n1(c.al)} m y está a ${n1(Math.max(0, s))} m. Hazlo revisar.`) }
    if (c.t == 'roca' && d < 1) pon(false, `Entre ${k.t} y ${c.n} hay ${n1(d)} m. Deja al menos 1 m para trabajar y que corra el agua.`);
  }
  for (const e of eqs) {
    const c = agua.map(c => ({ c, d: aOrilla(c, e.p) })).sort((a, b) => a.d - b.d)[0]; if (c && e.k == 'fos') pon(c.d >= 20, `${may(e.n)} queda a ${n1(Math.max(0, c.d))} m de ${c.c.n}${c.d < 20 ? '. Déjala a 20 m o más, igual que del pozo' : ''}.`); if (c && (e.k == 'gal' || e.k == 'com') && c.d < 20) pon(false, `${may(e.n)} queda a ${n1(Math.max(0, c.d))} m de ${c.c.n}. Aléjalo a 20 m o más.`);
    if (c && e.k == 'tom' && c.d > 3) pon(false, `${may(e.n)} queda a ${n1(c.d)} m de ${c.c.n}. Ponla en el cauce.`); const x = l.find(x => x.t == 'roca' && aCosa(x, e.p) < 0); if (x && e.k != 'acc') pon(false, `${may(e.n)} queda encima de ${x.n}.`);
  } return r;
}
/** Watts que daría una caída por cada 10 L/s, con la mitad de la energía aprovechada. */
export const fuerza = (h: number) => 9.81 * 10 * h * .5;
/** Rumbo del cauce junto a un punto, para atravesar la cascada. */
export function rumboAgua(l: Cosa[], q: P): number | null { let r: number | null = null, m = 15; for (const c of l) if (c.t == 'agua') c.p.slice(1).forEach((b, i) => { const d = dist(pie(c.p[i], b, q), q); if (d < m) { m = d; r = rumbo(c.p[i], b) } }); return r }
