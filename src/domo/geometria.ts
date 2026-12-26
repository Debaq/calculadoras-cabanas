/** Geometría geodésica: icosaedro clase I con un vértice arriba, cortado por filas de triángulos. */
export type V3 = [number, number, number];
export interface Nodo { p: V3; nivel: number; base: boolean; grado: number }
export interface Barra { a: number; b: number; l: number; tipo: number; caras: number[]; base: boolean; nivel: number; corta: boolean }
export interface Cara { v: [number, number, number]; area: number; n: V3; c: V3; tipo: number; nivel: number; puerta: boolean }
export interface TipoBarra { id: string; l: number; n: number; ang: number }
export interface TipoCara { id: string; lados: V3; barras: string; area: number; n: number }
export interface Malla {
  R: number; zc: number; H: number; nodos: Nodo[]; barras: Barra[]; caras: Cara[]; base: number[];
  tb: TipoBarra[]; tc: TipoCara[]; area: number; aBase: number; perim: number; vol: number; apotema: number; niveles: number;
}
/** Cortes posibles por frecuencia: filas de triángulos desde la cima. */
export const CORTES: Record<number, [number, string][]> = {
  2: [[3, 'Media esfera']], 3: [[4, 'Bajo (4/9 de esfera)'], [5, 'Alto (5/9 de esfera)']],
  4: [[5, 'Bajo (5/12 de esfera)'], [6, 'Media esfera'], [7, 'Alto (7/12 de esfera)']]
};
export const resta = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const punto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norma = (a: V3) => Math.hypot(...a);
const letra = (i: number) => String.fromCharCode(65 + i);

function esfera(v: number, K: number) {
  const r = 2 / Math.sqrt(5), z = 1 / Math.sqrt(5), an = (g: number, h: number): V3 => [r * Math.cos(g * Math.PI / 180), r * Math.sin(g * Math.PI / 180), h];
  const I: V3[] = [[0, 0, 1], ...[0, 1, 2, 3, 4].map(k => an(72 * k, z)), ...[0, 1, 2, 3, 4].map(k => an(72 * k + 36, -z)), [0, 0, -1]], niv = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3];
  const F: number[][] = [];
  for (let k = 0; k < 5; k++) { const u = 1 + k, u2 = 1 + (k + 1) % 5, w = 6 + k, w2 = 6 + (k + 1) % 5; F.push([0, u, u2], [u, w, u2], [u2, w, w2], [w, 11, w2]) }
  const ps: V3[] = [], nv: number[] = [], id = new Map<string, number>(), tr: [number, number, number][] = [];
  const nodo = (p: V3, n: number) => {
    const m = norma(p), q = p.map(x => x / m) as V3, k = q.map(x => Math.round(x * 1e6) || 0).join();
    if (!id.has(k)) { id.set(k, ps.length); ps.push(q); nv.push(n) } return id.get(k)!;
  };
  for (const [A, B, C] of F) {
    const g = (i: number, j: number) => { const h = v - i - j; return nodo([0, 1, 2].map(x => (I[A][x] * h + I[B][x] * i + I[C][x] * j) / v) as V3, h * niv[A] + i * niv[B] + j * niv[C]) };
    for (let i = 0; i < v; i++)for (let j = 0; j < v - i; j++) { tr.push([g(i, j), g(i + 1, j), g(i, j + 1)]); if (i + j < v - 1) tr.push([g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)]) }
  }
  const T = tr.filter(t => t.every(i => nv[i] <= K)), usa = [...new Set(T.flat())].sort((a, b) => nv[a] - nv[b] || Math.atan2(ps[a][1], ps[a][0]) - Math.atan2(ps[b][1], ps[b][0])), pos = new Map(usa.map((i, k) => [i, k]));
  return { ps: usa.map(i => ps[i]), nv: usa.map(i => nv[i]), T: T.map(t => t.map(i => pos.get(i)!) as [number, number, number]) };
}

/** ¿El segmento p-q pasa por dentro del vano de la puerta (mirando hacia el frente, que es -y)? */
function cruzaVano(p: V3, q: V3, w: number, h: number) {
  let t0 = 0, t1 = 1; const e = .01;
  for (const [a, d, lo, hi] of [[p[0], q[0] - p[0], -w / 2 + e, w / 2 - e], [p[2], q[2] - p[2], -1, h - e], [p[1], q[1] - p[1], -1e9, 0]]) {
    if (Math.abs(d) < 1e-9) { if (a <= lo || a >= hi) return false; continue }
    const x = (lo - a) / d, y = (hi - a) / d; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y));
  }
  return t1 - t0 > 1e-6;
}

/** D: diámetro del círculo que pasa por los nodos de la base; z0: altura del muro de arranque; puerta en metros. */
export function malla(v: number, K: number, D: number, z0: number, pw: number, ph: number): Malla {
  const { ps, nv, T } = esfera(v, K), base = nv.flatMap((n, i) => n == K ? [i] : []);
  // base plana: los nodos de abajo se llevan a una misma altura, sin salir de la esfera
  const zb = base.reduce((s, i) => s + ps[i][2], 0) / base.length, rb = Math.sqrt(1 - zb * zb);
  base.forEach(i => { const a = Math.atan2(ps[i][1], ps[i][0]); ps[i] = [rb * Math.cos(a), rb * Math.sin(a), zb] });
  const R = D / 2 / rb, zc = z0 - zb * R;
  base.sort((a, b) => Math.atan2(ps[a][1], ps[a][0]) - Math.atan2(ps[b][1], ps[b][0]));
  // la puerta va al centro de un lado de la base: se elige el que interrumpe menos barras
  const aris = new Map<string, [number, number]>(); T.forEach(t => [0, 1, 2].forEach(i => { const a = Math.min(t[i], t[(i + 1) % 3]), b = Math.max(t[i], t[(i + 1) % 3]); aris.set(a + '-' + b, [a, b]) }));
  const E = [...aris.values()], enBase = new Set(base);
  let mejor: V3[] = [], cortes = Infinity;
  for (let k = 0; k < v; k++) {
    const m = [0, 1].map(j => ps[base[(k + j) % base.length]]), az = Math.atan2(m[0][1] + m[1][1], m[0][0] + m[1][0]), g = -Math.PI / 2 - az, c = Math.cos(g), s = Math.sin(g);
    const q = ps.map(p => [R * (p[0] * c - p[1] * s), R * (p[0] * s + p[1] * c), R * p[2] + zc] as V3);
    const n = E.filter(([a, b]) => !(enBase.has(a) && enBase.has(b) && z0 > 0 && ph <= z0) && cruzaVano(q[a], q[b], pw, ph)).length;
    if (n < cortes) { cortes = n; mejor = q }
  }
  const P = mejor, nodos: Nodo[] = P.map((p, i) => ({ p, nivel: nv[i], base: nv[i] == K, grado: 0 })), O: V3 = [0, 0, zc];
  const barras: Barra[] = E.map(([a, b]) => { nodos[a].grado++; nodos[b].grado++; return { a, b, l: norma(resta(P[a], P[b])), tipo: 0, caras: [], base: nv[a] == K && nv[b] == K, nivel: Math.max(nv[a], nv[b]), corta: cruzaVano(P[a], P[b], pw, ph) } });
  // tipos de barra: largos que difieren menos de 2 mm son el mismo
  const orden = [...barras].sort((x, y) => x.l - y.l), gr: Barra[][] = [];
  orden.forEach(b => { const u = gr[gr.length - 1]; if (u && b.l - u[0].l < .002) u.push(b); else gr.push([b]) });
  const tb: TipoBarra[] = gr.map((g, i) => { g.forEach(b => b.tipo = i); const l = g.reduce((s, b) => s + b.l, 0) / g.length; return { id: letra(i), l, n: g.length, ang: Math.asin(l / 2 / R) * 180 / Math.PI } });
  const idB = new Map(barras.map((b, i) => [b.a + '-' + b.b, i])), mt = new Map<string, number>(), tc: TipoCara[] = [];
  let vol = 0;
  const caras: Cara[] = T.map((t, k) => {
    let n = cruz(resta(P[t[1]], P[t[0]]), resta(P[t[2]], P[t[0]])); const c = [0, 1, 2].map(x => (P[t[0]][x] + P[t[1]][x] + P[t[2]][x]) / 3) as V3;
    if (punto(n, resta(c, O)) < 0) { t = [t[0], t[2], t[1]]; n = n.map(x => -x) as V3 }
    const ar = norma(n) / 2; vol += ar * n[2] / norma(n) * (c[2] - z0);
    const bs = [0, 1, 2].map(i => { const a = Math.min(t[i], t[(i + 1) % 3]), b = Math.max(t[i], t[(i + 1) % 3]), j = idB.get(a + '-' + b)!; barras[j].caras.push(k); return barras[j].tipo }).sort((x, y) => x - y);
    const key = bs.join(); if (!mt.has(key)) { mt.set(key, tc.length); tc.push({ id: '', lados: bs.map(b => tb[b].l) as V3, barras: bs.map(b => tb[b].id).join(''), area: ar, n: 0 }) }
    const tipo = mt.get(key)!; tc[tipo].n++;
    return { v: t, area: ar, n: n.map(x => x / ar / 2) as V3, c, tipo, nivel: Math.max(...t.map(i => nv[i])), puerta: t.some((_, i) => cruzaVano(P[t[i]], P[t[(i + 1) % 3]], pw, ph)) };
  });
  tc.forEach((t, i) => t.id = 'T' + (i + 1));
  base.sort((a, b) => Math.atan2(P[a][1], P[a][0]) - Math.atan2(P[b][1], P[b][0]));
  const lado = base.map((i, k) => [P[i], P[base[(k + 1) % base.length]]]);
  const aBase = lado.reduce((s, [p, q]) => s + (p[0] * q[1] - p[1] * q[0]) / 2, 0), perim = lado.reduce((s, [p, q]) => s + norma(resta(p, q)), 0);
  const frente = lado.reduce((m, [p, q]) => Math.min(m, (p[1] + q[1]) / 2), 0);
  return { R, zc, H: Math.max(...P.map(p => p[2])), nodos, barras, caras, base, tb, tc, area: caras.reduce((s, c) => s + c.area, 0), aBase, perim, vol, apotema: -frente, niveles: K };
}
/** Corte horizontal de la malla a la altura z: segmentos y área que encierran. */
export function seccion(m: Malla, z: number) {
  const seg: [V3, V3][] = []; let area = 0;
  for (const c of m.caras) {
    const q: V3[] = [];
    for (let i = 0; i < 3; i++) { const a = m.nodos[c.v[i]].p, b = m.nodos[c.v[(i + 1) % 3]].p; if ((a[2] > z) != (b[2] > z)) { const t = (z - a[2]) / (b[2] - a[2]); q.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), z]) } }
    if (q.length == 2) { seg.push([q[0], q[1]]); area += Math.abs(q[0][0] * q[1][1] - q[0][1] * q[1][0]) / 2 }
  }
  return { seg, area };
}
