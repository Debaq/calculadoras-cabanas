import { f } from '../comun/util';
import { Cara, Cota3, V3, pinta } from '../comun/tres';
import { BARANDA, ESP, Estado, Lado, Modelo, completa, esA, modelo } from './modelo';
import { caras } from '../comun/muebles';
import { ZOC } from '../comun/natural';
import { TUBO, calorEn, tubos } from '../comun/calor3d';
import { letra, muebles } from './muebles';
import { ejesY, radio } from './planos';
type RGB = [number, number, number];
/** `terminada`, `estructura`, `dentro` o el número de la etapa de la guía. */
export type Modo = 'terminada' | 'estructura' | 'dentro' | number;
export const camara = { yaw: -.6, pitch: .3 };
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], menos = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], uni = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] };
const MAD: RGB = [226, 190, 124], OSC: RGB = [186, 144, 82], ACE: RGB = [168, 180, 196], CON: RGB = [178, 182, 194], VID: RGB = [128, 182, 208], PTA: RGB = [150, 98, 56];
const TECHO: Record<string, RGB> = { metal: [98, 110, 122], teja: [112, 106, 112], madera: [178, 134, 84], paja: [200, 172, 108], vivo: [122, 150, 84] }, GRUE: Record<string, [RGB, RGB, number]> = { fardo: [[216, 190, 136], [196, 166, 108], 0], adobe: [[196, 146, 102], [170, 120, 78], .23], tapial: [[204, 160, 116], [178, 132, 88], .3], piedra: [[176, 172, 166], [140, 136, 130], .35] }, EXTE: Record<string, RGB> = { madera: [214, 170, 112], metal: [150, 170, 178], fibro: [206, 210, 206], colihue: [204, 178, 104] }, INTE: Record<string, RGB> = { tabla: [240, 232, 216], quila: [212, 188, 118], barro: [204, 164, 118] }, TABI: Record<string, RGB> = { ...INTE, tabla: [228, 216, 196] };

export function escena(S: Estado, M: Modelo, modo: Modo): Cara[] {
  const eN = M.nat?.e ?? 0, ext = M.nat ? 'madera' : S.ext;
  const out: Cara[] = [], num = typeof modo == 'number', et = num ? modo as number : 99, dentro = modo == 'dentro', fin = modo == 'terminada', { W, L, T, em, zt } = M, w = W / 2;
  const cara = (p: V3[], col: RGB, ni: number, hacia: V3, x: object = {}) => { let n = uni(cruz(menos(p[1], p[0]), menos(p[2], p[0]))); if (n[0] * hacia[0] + n[1] * hacia[1] + n[2] * hacia[2] < 0) { p = [...p].reverse(); n = [-n[0], -n[1], -n[2]] } out.push({ p, col, n, ni, ...x }) };
  const caja = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, col: RGB, ni: number, x = {}) => { const P = (a: number, b: number, c: number): V3 => [a ? x1 : x0, b ? y1 : y0, c ? z1 : z0]; for (const [i, d] of [[0, 1], [0, 0], [1, 1], [1, 0], [2, 1], [2, 0]]) { const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => { const v = [a, b]; v.splice(i, 0, d); return P(v[0], v[1], v[2]) }), n: V3 = [0, 0, 0]; n[i] = d ? 1 : -1; cara(q, col, ni, n, x) } };
  const palo = (p: Modelo['palos'][0], ni: number, x = {}) => {
    const d = uni(menos(p.p1, p.p0)), k = d[0] * p.up[0] + d[1] * p.up[1] + d[2] * p.up[2], u = uni([p.up[0] - d[0] * k, p.up[1] - d[1] * k, p.up[2] - d[2] * k]), v = cruz(d, u), a = (p.s == 'TR' ? M.hil : M.alto(p.s)) / 2, b = (p.an ?? M.b) * p.n / 2, col: RGB = esA(p.s) ? ACE : /doble|triple|maestra/.test(p.nom) ? OSC : MAD;
    const q = (o: V3, s: number, t: number): V3 => [o[0] + u[0] * a * s + v[0] * b * t, o[1] + u[1] * a * s + v[1] * b * t, o[2] + u[2] * a * s + v[2] * b * t], neg = (z: V3): V3 => [-z[0], -z[1], -z[2]];
    for (const s of [-1, 1]) { cara([q(p.p0, s, -1), q(p.p0, s, 1), q(p.p1, s, 1), q(p.p1, s, -1)], col, ni, s > 0 ? u : neg(u), x); cara([q(p.p0, -1, s), q(p.p0, 1, s), q(p.p1, 1, s), q(p.p1, -1, s)], col, ni, s > 0 ? v : neg(v), x) } cara([q(p.p0, -1, -1), q(p.p0, 1, -1), q(p.p0, 1, 1), q(p.p0, -1, 1)], col, ni, neg(d), x); cara([q(p.p1, -1, -1), q(p.p1, 1, -1), q(p.p1, 1, 1), q(p.p1, -1, 1)], col, ni, d, x);
  };
  /** Tronco redondo: ocho caras a lo largo y sus dos cortes. */
  const rollo = (p: Modelo['palos'][0], ni: number, x = {}) => {
    const r = S.dTro / 2, ho = Math.abs(p.p1[0] - p.p0[0]) > Math.abs(p.p1[1] - p.p0[1]), N = 8, P = (o: V3, i: number): V3 => { const g = (i + .5) / N * 2 * Math.PI, u = r * Math.cos(g), v = Math.max(-M.hil / 2, r * Math.sin(g)); return ho ? [o[0], o[1] + u, o[2] + v] : [o[0] + u, o[1], o[2] + v] };
    for (let i = 0; i < N; i++) { const g = (i + 1) / N * 2 * Math.PI, u = Math.cos(g), v = Math.sin(g); cara([P(p.p0, i), P(p.p0, i + 1), P(p.p1, i + 1), P(p.p1, i)], [206, 160, 98], ni, ho ? [0, u, v] : [u, 0, v], { fino: true, ...x }) }
    for (const [o, s] of [[p.p0, -1], [p.p1, 1]] as [V3, number][]) cara(Array.from({ length: N }, (_, i) => P(o, i)), [238, 212, 164], ni + .02, ho ? [s, 0, 0] : [0, s, 0], x);
  }, tronco = (p: Modelo['palos'][0], ni: number, x = {}) => M.redondo ? rollo(p, ni, x) : palo(p, ni, x);
  /* bajo el piso */
  const zb = -ESP - M.hj;
  if (M.rue) {
    const g: RGB = [84, 90, 106], r = radio(M); ejesY(S).forEach(y => { for (const s of [-1, 1]) { const x0 = s * (w - .24), x1 = s * (w - .02), P = (i: number, x: number): V3 => [x, y + r * Math.cos(i / 9 * Math.PI), -zt + r + r * Math.sin(i / 9 * Math.PI)]; for (let i = 0; i < 18; i++) cara([P(i, x0), P(i + 1, x0), P(i + 1, x1), P(i, x1)], [58, 62, 78], 0, [0, Math.cos((i + .5) / 9 * Math.PI), Math.sin((i + .5) / 9 * Math.PI)]); cara(Array.from({ length: 18 }, (_, i) => P(i, x1)), [70, 74, 90], .05, [s, 0, 0]); cara(Array.from({ length: 10 }, (_, i): V3 => [x1 + s * .005, y + .16 * Math.cos(i / 5 * Math.PI), -zt + r + .16 * Math.sin(i / 5 * Math.PI)]), [200, 204, 214], .06, [s, 0, 0]) } });
    caja(-w, w, 0, L, zb - .14, zb, g, .1); for (const s of [-1, 1]) out.push({ a: [s * (w - .3), 0, zb - .08], b: [0, -S.lanza, zb - .1], col: g, w: .09, ni: .1 }); out.push({ a: [0, -S.lanza + .12, zb - .08], b: [0, -S.lanza + .12, -zt], col: g, w: .05, ni: .1 });
  } else if (M.arb) {
    if (M.Pz) { const d = Math.max(.07, M.Pz.d / 2), c: RGB = S.tipoPil == 'madera' ? [158, 124, 78] : CON; M.xj.forEach(x => M.yPos.forEach(y => caja(x - d, x + d, y - d, y + d, -M.fondo(x, y), zb - M.hMa, c, 0))) }
    const TR: RGB = [122, 92, 66], top = M.H + 1.1, N = 12; M.arboles.forEach(t => { const zt = M.fondo(t.x, t.y), P = (i: number, z: number): V3 => { const r = t.r * (z > 0 ? 1 - .3 * z / top : 1 + .25 * Math.max(0, -z / zt - .8)); return [t.x + r * Math.cos(i / N * 2 * Math.PI), t.y + r * Math.sin(i / N * 2 * Math.PI), z] }; for (const [a, z, ni] of [[-zt, -zt * .8, 0], [-zt * .8, 0, 0], [0, top, 3.5]]) for (let i = 0; i < N; i++) { const m = (i + .5) / N * 2 * Math.PI; cara([P(i, a), P(i + 1, a), P(i + 1, z), P(i, z)], TR, ni, [Math.cos(m), Math.sin(m), 0], { fino: true, ...(ni ? { fuera: t.f } : {}) }) }
      for (let i = 0; i < 5; i++) { const g = i * 2.5 + 1, k = .5 + .12 * i; out.push({ a: [t.x, t.y, top - .15 * i], b: [t.x + k * Math.cos(g), t.y + k * Math.sin(g), top + .45 - .08 * i], col: TR, w: .07, ni: 3.6, fuera: t.f }) } });
  } else if (M.losa) caja(-w - eN, w + eN, -Math.max(T, eN), L + eN, -zt, 0, CON, .2);
  else if (M.Pz) { const d = Math.max(.07, M.Pz.d / 2), c: RGB = S.tipoPil == 'madera' ? [158, 124, 78] : CON; M.hPils.forEach(({ x, y }) => caja(x - d, x + d, y - d, y + d, M.desn ? -M.fondo(x, y) : -zt, zb - M.hMa, c, 0));
    if ((M.pal || M.desn) && S.arr == 'si') { const x0 = M.xj[0], x1 = M.xj[M.xj.length - 1], y0 = M.yp[0], y1 = M.yp[M.yp.length - 1], cruz1 = (a: number[], q: number[]) => { const t = zb - M.hMa - .08, z = (p: number[]) => -M.fondo(p[0], p[1]) + .1; out.push({ a: [a[0], a[1], t], b: [q[0], q[1], z(q)], col: [96, 104, 122], w: .02, ni: .05 }, { a: [q[0], q[1], t], b: [a[0], a[1], z(a)], col: [96, 104, 122], w: .02, ni: .05 }) }; for (const x of [x0, x1]) M.yp.slice(1).forEach((y, i) => cruz1([x, M.yp[i]], [x, y])); for (const y of [y0, y1]) M.xj.slice(1).forEach((x, i) => cruz1([M.xj[i], y], [x, y])) }
    if (M.pal && S.agua > 0) { const e = .35, X = M.xa + e, Y0 = -T - (M.acc?.run ?? 0) - e, Y1 = L + S.af + e, zw = -M.zD + S.agua, q: V3[] = [[-X, Y0, zw], [X, Y0, zw], [X, Y1, zw], [-X, Y1, zw]], hon = (p: V3) => M.fondo(p[0], p[1]) + zw, r: V3[] = []; q.forEach((p, i) => { const n = q[(i + 1) % 4], a = hon(p), b = hon(n); if (a > 0) r.push(p); if (a * b < 0) { const k = a / (a - b); r.push([p[0] + (n[0] - p[0]) * k, p[1] + (n[1] - p[1]) * k, zw]) } }); if (r.length > 2) cara(r, [150, 196, 216], -1, [0, 0, 1], { fino: true }) } }
  /* piso */
  M.palos.forEach(p => { if (p.et == 2 && et >= 2) palo(p, /Riostra|Trave/.test(p.nom) ? .2 : .3); if (p.et == 10 && et >= 10) palo(p, .7, { fuera: [0, -1] }); if (p.et == 3 && et == 3) palo(p, .5) });
  if (!M.losa && et > 3) { caja(-w, w, 0, L, zb, 0, dentro ? [222, 196, 150] : MAD, .6); if (T) { caja(-w, w, -T, 0, zb, 0, [196, 154, 100], .6); for (let y = -T + .15; y < 0; y += .15) out.push({ a: [-w, y, 0], b: [w, y, 0], col: [160, 122, 76], w: .008, ni: .61 }) } }
  if (M.acc && T && et >= 10) { const col: RGB = S.rbar == 'quila' ? [196, 168, 92] : [150, 112, 70], q = M.acc!, y = -T + .04, xs = [-w + .04, q.x - q.a / 2 - .03, q.x + q.a / 2 + .03, w - .04], ln = (a: V3, b: V3, g: number, f: [number, number]) => out.push({ a, b, col, w: g, ni: 3.4, fuera: f });
    for (const [a, b] of [[xs[0], xs[1]], [xs[2], xs[3]]]) if (b - a > .05) { ln([a, y, BARANDA], [b, y, BARANDA], .05, [0, -1]); for (let x = a; x <= b + .01; x += .12) ln([x, y, 0], [x, y, BARANDA], .018, [0, -1]) }
    for (const s of [-1, 1]) { const x = s * (w - .04); ln([x, y, BARANDA], [x, 0, BARANDA], .05, [s, 0]); for (let v = y; v < -.05; v += .12) ln([x, v, 0], [x, v, BARANDA], .018, [s, 0]) } }
  /* muros */
  const lat = (c: Lado) => c == 'I' || c == 'D', nor: Record<Lado, V3> = { F: [0, -1, 0], P: [0, 1, 0], I: [-1, 0, 0], D: [1, 0, 0] }, pt = (c: Lado, u: number, z: number, e = 0): V3 => c == 'F' ? [u - w, -e - (M.amp ? em : 0), z] : c == 'P' ? [u - w, L + e, z] : c == 'I' ? [-w - e, u, z] : [w + e, u, z];
  const forro = fin || num && et >= 8, tec = fin || num && et >= 7;
  const vano = (v: Estado['vanos'][0], e: number, ni: number, n: V3) => { const r = (d: number, col: RGB, k: number) => cara([pt(v.c, v.x - v.w / 2 - d, v.z - (v.t == 'puerta' ? 0 : d), e), pt(v.c, v.x + v.w / 2 + d, v.z - (v.t == 'puerta' ? 0 : d), e), pt(v.c, v.x + v.w / 2 + d, v.z + v.h + d, e), pt(v.c, v.x - v.w / 2 - d, v.z + v.h + d, e)], col, ni + k, n, { fino: true }); r(.06, [244, 238, 226], 0); r(0, v.t == 'puerta' ? PTA : VID, .01); if (v.t == 'puerta' && v.w >= 1.4) r(-.1, VID, .02) };
  /** Muro grueso: cara de afuera partida alrededor de cada abertura, con el fondo de los vanos a la vista. */
  const grueso = () => { const N = M.nat!, [col, ray, dz] = GRUE[N.k]; for (const c of ['F', 'P', 'I', 'D'] as Lado[]) {
    const l = M.muros[c].lar, n = nor[c], vs = S.vanos.filter(v => v.c == c && v.z < N.h).map(v => ({ a: v.x - v.w / 2, b: v.x + v.w / 2, z: v.z, h: Math.min(N.h, v.z + v.h) })), orden = (x: number[]) => [...new Set(x.map(q => +q.toFixed(4)))].sort((a, b) => a - b);
    const us = orden([-eN, l + eN, ...vs.flatMap(v => [v.a, v.b])]), zs = orden([0, ZOC, N.h, ...vs.flatMap(v => [v.z, v.h])]), q4 = (a: number, b: number, z: number, h: number, e: number) => [pt(c, a, z, e), pt(c, b, z, e), pt(c, b, h, e), pt(c, a, h, e)];
    const libre = (u: number, z: number) => !vs.some(v => u > v.a && u < v.b && z > v.z && z < v.h), du = pt(c, 1, 0), d0 = pt(c, 0, 0), t: V3 = [du[0] - d0[0], du[1] - d0[1], 0], nt: V3 = [-t[0], -t[1], 0];
    const lado = { fuera: [n[0], n[1]] }; // los vanos de un muro que mira hacia atrás no se ven
    for (const v of vs) { cara([pt(c, v.a, v.z), pt(c, v.b, v.z), pt(c, v.b, v.z, eN), pt(c, v.a, v.z, eN)], col, 2.08, [0, 0, 1], lado); cara([pt(c, v.a, v.h), pt(c, v.b, v.h), pt(c, v.b, v.h, eN), pt(c, v.a, v.h, eN)], col, 2.08, [0, 0, -1], lado); cara([pt(c, v.a, v.z), pt(c, v.a, v.h), pt(c, v.a, v.h, eN), pt(c, v.a, v.z, eN)], col, 2.08, t, lado); cara([pt(c, v.b, v.z), pt(c, v.b, v.h), pt(c, v.b, v.h, eN), pt(c, v.b, v.z, eN)], col, 2.08, nt, lado) }
    for (let j = 1; j < zs.length; j++) { let a: number | null = null; for (let i = 1; i <= us.length; i++) { const ok = i < us.length && libre((us[i - 1] + us[i]) / 2, (zs[j - 1] + zs[j]) / 2); if (ok) a ??= us[i - 1]; else if (a !== null) { const b = us[i - 1]; cara(q4(a, b, zs[j - 1], zs[j], eN), zs[j] <= ZOC + 1e-6 ? CON : col, 2.1, n, { fino: true }); if (dz) for (let z = ZOC + dz; z < N.h - .05; z += dz) if (z > zs[j - 1] && z < zs[j]) cara(q4(a, b, z, z + .014, eN + .002), ray, 2.12, n, { fino: true }); a = null } } }
    cara([pt(c, -eN, N.h), pt(c, l + eN, N.h), pt(c, l + eN, N.h, eN), pt(c, -eN, N.h, eN)], col, 2.07, [0, 0, 1], lado);
  } };
  if (M.troncos) { if (fin || modo == 'estructura' || num && et >= 4) M.palos.filter(p => p.s == 'TR').forEach(p => tronco(p, 2, { fuera: [nor[p.m!][0], nor[p.m!][1]] })) }
  if (forro && M.troncos) { for (const c of ['F', 'P'] as Lado[]) cara([pt(c, 0, S.hm), pt(c, W / 2, M.muros[c].alt(W / 2)), pt(c, W, S.hm)], EXTE[S.ext], 2.05, nor[c]); S.vanos.forEach(v => vano(v, .02, 2.1, nor[v.c])) }
  else if (forro) for (const c of ['F', 'P', 'I', 'D'] as Lado[]) { const l = M.muros[c].lar, u = lat(c) || !M.dos ? [0, l] : [0, l / 2, l], a = M.muros[c].alt; cara([pt(c, 0, M.losa ? 0 : zb), ...u.map(x => pt(c, x, a(x))), pt(c, l, M.losa ? 0 : zb)], EXTE[ext], 2, nor[c]); if (ext == 'madera') for (let z = .3; z < a(0); z += .3) { const q = lat(c) || M.dos ? l : Math.min(l, (a(0) - z - .012) / M.tan); if (q > 0) cara([pt(c, 0, z, .002), pt(c, q, z, .002), pt(c, q, z + .012, .002), pt(c, 0, z + .012, .002)], [186, 142, 88], 2.05, nor[c], { fino: true }); } if (S.ext == 'colihue') for (let q = .15; q < l; q += .15) cara([pt(c, q, 0, .002), pt(c, q + .015, 0, .002), pt(c, q + .015, a(q), .002), pt(c, q, a(q), .002)], [158, 130, 66], 2.05, nor[c], { fino: true }); S.vanos.filter(v => v.c == c).forEach(v => vano(v, .01, M.nat ? 2.06 : 2.1, nor[c])) }
  if (forro && M.nat) grueso();
  if (dentro) { // se ven solo las caras interiores que miran a la cámara
    for (const c of ['F', 'P', 'I', 'D'] as Lado[]) { const l = M.muros[c].lar, a = M.muros[c].alt, i0 = lat(c) && M.amp ? 0 : em, u = lat(c) || !M.dos ? [i0, l - em] : [em, l / 2, l - em], n: V3 = [-nor[c][0], -nor[c][1], 0]; cara([pt(c, i0, 0, -em), ...u.map(x => pt(c, x, a(x), -em)), pt(c, l - em, 0, -em)], INTE[S.int], .8, n); if (S.int == 'quila') { const h = Math.min(a(em), a(l - em)); for (let z = .15; z < h; z += .15) cara([pt(c, em, z, -em - .002), pt(c, l - em, z, -em - .002), pt(c, l - em, z + .012, -em - .002), pt(c, em, z + .012, -em - .002)], [164, 136, 70], .81, n, { fino: true }) } S.vanos.filter(v => v.c == c).forEach(v => vano(v, -em + .01, .9, n)) }
    M.tab.forEach(t => { const e = .045, hz = M.hTab; t.x0 == t.x1 ? caja(t.x0 - e, t.x0 + e, t.y0, t.y1, 0, hz, TABI[S.rtab], 2) : caja(t.x0, t.x1, t.y0 - e, t.y0 + e, 0, hz, TABI[S.rtab], 2); if (t.p !== undefined) for (const s of [-1, 1]) { const k = s * (e + .01), q = (d: number, z: number): V3 => t.x0 == t.x1 ? [t.x0 + k, t.p! + d, z] : [t.p! + d, t.y0 + k, z]; cara([q(-.4, 0), q(.4, 0), q(.4, 2), q(-.4, 2)], PTA, 2, t.x0 == t.x1 ? [s, 0, 0] : [0, s, 0], { enc: .5 }) } });
  }
  if (dentro) { const s = calorEn(letra(M)).losa; if (s) tubos({ x0: -w + em, x1: w - em, y0: em, y1: L - em }, s, .01).forEach(t => out.push({ ...t, col: TUBO, w: .02, ni: .62 })) }
  if (dentro) caras(muebles(S, M)).forEach(q => cara(q.p, q.col, q.p[0][2] >= S.hl && M.La ? 2.3 : 2, q.n, { fino: true }));
  const abierto = modo == 'estructura' || num;
  M.palos.forEach(p => {
    if (p.et == 4 && et >= 4 && abierto && !forro && p.s != 'TR') palo(p, 2, M.troncos && p.m ? { fuera: [nor[p.m][0], nor[p.m][1]] } : {}); if (p.et == 5 && et >= 5) { if (abierto && !forro) palo(p, /cumbrera/.test(p.nom) && !/Pilar/.test(p.nom) ? 2.6 : 2); else if (dentro && /altillo/.test(p.nom)) palo(p, 2.1) }
    if (p.et == 6 && et >= 6 && abierto && !tec) palo(p, /Tirante/.test(p.nom) ? 2.5 : 3); if (p.et == 9 && dentro && /escalera|Peldaño/.test(p.nom)) palo(p, 2.1);
  });
  if (M.La && (dentro || abierto && !forro && et >= 5)) caja(-w + em, w - em, Math.max(M.yAlt, em), L - em, S.hl - ESP, S.hl, [204, 164, 104], 2.2);
  if (tec) { // faldones con su canto
    const y0 = M.y0T, y1 = L + S.af, col = TECHO[S.cub], zi = (x: number) => M.bajo(x), zs = (x: number) => M.alTecho(x) + (S.cub == 'vivo' ? .17 : .05), fa: [number, number][] = M.dos ? [[0, M.xa], [0, -M.xa]] : [[-M.xa, M.xa]], canto: RGB = [214, 200, 176];
    fa.forEach(([p, q]) => { const s = Math.sign(q); cara([[p, y0, zs(p)], [q, y0, zs(q)], [q, y1, zs(q)], [p, y1, zs(p)]], col, 3, [0, 0, 1]); cara([[p, y0, zi(p)], [q, y0, zi(q)], [q, y1, zi(q)], [p, y1, zi(p)]], canto, 1.9, [0, 0, -1]); cara([[q, y0, zi(q)], [q, y1, zi(q)], [q, y1, zs(q)], [q, y0, zs(q)]], canto, 3, [s, 0, 0]); if (!M.dos) cara([[p, y0, zi(p)], [p, y1, zi(p)], [p, y1, zs(p)], [p, y0, zs(p)]], canto, 3, [-s, 0, 0]); for (const [y, n] of [[y0, -1], [y1, 1]]) cara([[p, y, zi(p)], [q, y, zi(q)], [q, y, zs(q)], [p, y, zs(p)]], canto, 3.1, [0, n, 0]) });
    if (S.cub == 'metal') for (let y = y0 + .45; y < y1; y += .45) fa.forEach(([p, q]) => { const n: V3 = M.dos ? [Math.sign(q) * M.tan, 0, 1] : [M.tan, 0, 1]; cara([[p, y, zs(p) + .01], [q, y, zs(q) + .01], [q, y + .02, zs(q) + .01], [p, y + .02, zs(p) + .01]], [72, 82, 94], 3.05, n) });
  }
  if (M.amp) { // la casa que ya está, apagada
    const A = completa(S.ant!), gris = (c: number[]) => c.map(v => Math.round(v * .4 + 205 * .6)), y = (p: V3): V3 => [p[0], p[1] - A.L, p[2]];
    if (fin) escena(A, modelo(A, true), 'terminada').forEach(c => out.push({ ...c, col: gris(c.col), ant: (c.ant ?? 0) + 1, ...('p' in c ? { p: c.p.map(y) } : { a: y(c.a), b: y(c.b) }) } as Cara));
    else { const n = out.length, z = M.losa ? -zt : zb, u = M.dos ? [0, W / 2, W] : [0, W], p: V3[] = [pt('F', 0, z), ...u.map(x => pt('F', x, M.muros.F.alt(x))), pt('F', W, z)]; caja(-w, w, -1, 0, z, 0, [214, 217, 226], .1); p.forEach((q, i) => out.push({ a: q, b: p[(i + 1) % p.length], col: [128, 134, 156], w: .02, ni: .2, corta: true })); for (const c of out.slice(n)) c.ant = 1 }
  }
  return out;
}
/** Encuadre. Las cotas se ponen en las caras que se ven. */
export function dibuja(cv: HTMLCanvasElement, S: Estado, M: Modelo, caras: Cara[], conCotas: boolean) {
  const { W, L, T, zt, H, xa } = M, sx = Math.sin(camara.yaw) < 0 ? 1 : -1, fr = Math.cos(camara.yaw) > 0 && !M.amp, y0 = fr ? -T : L, sf = fr ? -1 : 1, lz = M.rue ? S.lanza : M.acc ? T + M.acc.run : 0, yAnt = M.amp ? Math.min(0, ...caras.filter(c => c.ant).flatMap(c => ('p' in c ? c.p : [c.a, c.b]).map(p => p[1]))) : 0, ya = Math.min(yAnt, -Math.max(T, lz, M.amp ? 0 : S.af)), yb = M.arb ? Math.max(L + S.af, M.yFin + .3) : L + S.af, w = W / 2, d = .55 + S.al, k = fr ? Math.max(.55, lz - (M.arb ? T : 0) + .2) : .55 + S.af;
  const zv = M.desn ? M.fondo(-sx * w, fr ? 0 : L) : zt, cot: Cota3[] = conCotas ? [
    { a: [-w, y0 + sf * k, -zt], b: [w, y0 + sf * k, -zt], t: f(W), ref: [[[-w, y0, -zt], [-w, y0 + sf * k, -zt]], [[w, y0, -zt], [w, y0 + sf * k, -zt]]] }, { a: [sx * (w + d), 0, -zt], b: [sx * (w + d), L, -zt], t: f(L), ref: [[[sx * w, 0, -zt], [sx * (w + d), 0, -zt]], [[sx * w, L, -zt], [sx * (w + d), L, -zt]]] },
    { a: [-sx * (xa + .35), fr ? 0 : L, M.losa ? 0 : -zv], b: [-sx * (xa + .35), fr ? 0 : L, H], t: f(H + (M.losa ? 0 : zv)), ref: [[[0, fr ? 0 : L, H], [-sx * (xa + .35), fr ? 0 : L, H]]] }] : [];
  const e = .35, sombra = ([[-xa - e, ya - e], [xa + e, ya - e], [xa + e, yb + e], [-xa - e, yb + e]] as [number, number][]).map(([x, y]): V3 => [x, y, M.desn && !M.losa ? -M.fondo(x, y) : -zt]);
  const D = Math.hypot(yb - ya, W, H) * 2.4, capa = (ya + yb) / 2 - D * Math.cos(camara.yaw) * Math.cos(camara.pitch) < 0 ? 10 : -10; // el muro común separa las dos partes: la del lado de la cámara se pinta después
  pinta(cv, M.amp ? caras.map(c => c.ant ? { ...c, ni: c.ni + capa * c.ant } : c) : caras, camara, { cen: [0, (ya + yb) / 2, (H - zt) / 2], D, pts: [...sombra, [-xa, M.amp ? ya : -S.af, H], [xa, M.amp ? ya : -S.af, H], [-xa, yb, H], [xa, yb, H], ...M.arboles.map((t): V3 => [t.x, t.y, H + 1.6])], sombra, piso: '#d3d6e2', cot, margen: conCotas ? [26, 14] : [10, 12], luz: [.76, .3], borde: 'rgba(37,41,74,.34)', bordeFino: 'rgba(37,41,74,.22)', grueso: .7 });
}
