/** Láminas de la cabaña rectangular y la tiny house. En planta el frente queda abajo; las fachadas se ven desde afuera. */
import { f, fp } from '../comun/util';
import { C, Hoja, hoja } from '../comun/hoja';
import type { Lamina } from '../comun/app';
import { caja } from '../comun/muebles';
import { CORTO } from '../comun/calor3d';
import { ZOC } from '../comun/natural';
import { muebles } from './muebles';
import { APOYO, BARANDA, HOLGURA, DIST, ESP, Estado, LADO, Lado, Modelo, NOM, Palo, RUTA, VTRO, esA, muroCom } from './modelo';
type P2 = [number, number];
/** Muro grueso: relleno, línea y alto de hilada (m). */
const GRU: Record<string, [string, string, number]> = { fardo: ['#dcc690', '#b89a55', 0], adobe: ['#c99a6e', '#a6764b', .23], tapial: ['#cfa67c', '#b18457', .3], piedra: ['#bdbab4', '#8f8c86', .35] };
const SUB = '#54597a', MUR = '#e6d3ae', TEC = '#b9b4b0', GRIS = '#d9dbe3';
/** Radio de rueda que cabe bajo el piso. */
export const radio = (M: Modelo) => Math.max(.2, Math.min(.34, (M.zt - ESP - M.hj - .02) / 2));
const persona = (g: Hoja, x: number, y: number) => { const c = '#a9aec4'; g.ci(x, y - 1.58, .115, c, null); g.pl([[x - .2, y - 1.4], [x + .2, y - 1.4], [x + .15, y - .8], [x + .12, y], [x + .02, y], [x, y - .7], [x - .02, y], [x - .12, y], [x - .15, y - .8]], c, null) };
const suelo = (g: Hoja, a: number, b: number, z: (u: number) => number) => { g.ln(a, z(a), b, z(b), C.t, 1.4); for (let x = a; x < b; x += .35) g.ln(x, z(x) + .12, Math.min(b, x + .12), z(Math.min(b, x + .12)), C.g, .6) };
/** Terreno bajo la casa en el lado `c`, según la posición horizontal del dibujo. */
const piso0 = (M: Modelo, c: Lado) => (u: number) => !M.desn ? M.zt : c == 'D' ? M.fondo(M.W / 2, u) : c == 'I' ? M.fondo(-M.W / 2, -u) : c == 'F' ? M.fondo(u, -M.T) : M.fondo(-u, M.L);
/** Línea del agua en el dibujo, donde el terreno queda más bajo. */
const agua = (g: Hoja, S: Estado, M: Modelo, c: Lado, a: number, b: number) => { if (!M.pal || !(S.agua > 0)) return; const zw = M.zD - S.agua, z = piso0(M, c), us = Array.from({ length: 81 }, (_, i) => a + (b - a) * i / 80).filter(u => z(u) > zw); if (us.length < 2) return; const p = us[0], q = us[us.length - 1]; g.pl([[p, zw], [q, zw], [q, z(q)], [p, z(p)]], '#d3e7f1', null); g.ln(p, zw, q, zw, '#3b7fa3', 1.6); if (S.ola > 0) g.ln(p, zw - .7 * Math.min(S.ola, .78 * S.agua), q, zw - .7 * Math.min(S.ola, .78 * S.agua), '#3b7fa3', .8, [5, 4]) };
export const ejesY = (S: Estado) => Array.from({ length: S.ejes }, (_, i) => S.posEje + (i - (S.ejes - 1) / 2) * .8);
const horiz: Record<Lado, (x: number, y: number) => number> = { F: x => x, P: x => -x, D: (_, y) => y, I: (_, y) => -y };
const deMuro = (S: Estado, c: Lado, u: number) => c == 'F' ? u - S.W / 2 : c == 'P' ? S.W / 2 - u : c == 'D' ? u : -u;
const lat = (c: Lado) => c == 'I' || c == 'D';

function planta(S: Estado, M: Modelo, cw: number) {
  const { W, L, T, em } = M, w = W / 2, eN = M.nat?.e ?? 0, T1 = M.amp ? em : Math.max(T, eN, ...(M.bod ? S.vanos.filter(v => v.c == 'F' && v.t == 'puerta' && v.w >= 1.2).map(v => v.w / 2) : [])), dib = Math.min(cw, 460), g = hoja(-w - eN, w + eN, -L - eN, T1, { l: 5, r: 3, t: 4, b: T || M.rue ? 5 : 6 }, dib, S.cotasPl), Y = (y: number) => -y;
  if (T) { g.rc(-w, 0, W, T, '#f2e9d6', C.g, .8); for (let y = .15; y < T; y += .15) g.ln(-w, y, w, y, '#e0d2b4', .6); g.tx(0, T / 2, `Terraza ${f(W * T, 1)} m²`, { c: SUB }) }
  if (M.nat) { g.rc(-w - eN, -L - eN, W + 2 * eN, L + 2 * eN, GRU[M.nat.k][0], C.t, 1); S.vanos.forEach(v => { const v0 = v.x - v.w / 2; lat(v.c) ? g.rc(v.c == 'I' ? -w - eN : w, Y(v0 + v.w), eN, v.w, '#fff', C.t, .7) : g.rc(v0 - w, v.c == 'F' ? 0 : -L - eN, v.w, eN, '#fff', C.t, .7) }) }
  g.rc(-w, -L, W, L, C.t, C.t, 1); g.rc(-w + em, -L + em, W - 2 * em, L - (M.amp ? 1 : 2) * em, '#fff', null); if (M.amp) g.rc(-w, 0, W, em, '#b9bdcf', C.t, 1);
  if (M.La) { const y0 = Math.max(M.yAlt, em); g.rc(-w + em, -L + em, M.Wi, L - em - y0, '#f1f3f8', C.g, 1, [6, 4]); g.tx(-w + em, -y0, `Altillo arriba ${f(M.aAlt, 1)} m²`, { a: 'start', c: SUB, s: .85, dy: 1 }) }
  if (M.arb) M.arboles.forEach(t => { if (Math.abs(t.x) < w && t.y < 0) { g.ci(t.x, -t.y, M.hue, '#fff', C.g, .8, [3, 3]); g.ci(t.x, -t.y, t.r, '#a98b6d', C.t, 1.2) } });
  muebles(S, M).filter(m => !m.z).forEach(m => { const q = caja(m); g.rc(q.x0, Y(q.y1), q.x1 - q.x0, q.y1 - q.y0, '#f7f8fb', '#b9bdcf', .8); if (m.s) g.tx((q.x0 + q.x1) / 2, Y((q.y0 + q.y1) / 2), CORTO[m.s], { s: .75, c: '#8a4a2c' }) });
  M.tab.forEach(t => { const ve = t.x0 == t.x1, e = .045; if (ve) g.rc(t.x0 - e, Y(t.y1), 2 * e, t.y1 - t.y0, C.t, null); else g.rc(t.x0, Y(t.y0) - e, t.x1 - t.x0, 2 * e, C.t, null); if (t.p === undefined) return;
    if (ve) { g.rc(t.x0 - e, Y(t.p) - .4, 2 * e, .8, '#fff', '#fff', 1); g.ln(t.x0, Y(t.p) - .4, t.x0 - .8, Y(t.p) - .4, C.t, 1.3) } else { g.rc(t.p - .4, Y(t.y0) - e, .8, 2 * e, '#fff', '#fff', 1); g.ln(t.p - .4, Y(t.y0), t.p - .4, Y(t.y0) - .8, C.t, 1.3) } });
  S.vanos.forEach(v => {
    const v0 = v.x - v.w / 2, x = v.c == 'I' ? -w : w - em, p = lat(v.c) ? [x, Y(v0 + v.w), em, v.w] : [v0 - w, v.c == 'F' ? M.amp ? 0 : -em : -L, v.w, em]; g.rc(p[0], p[1], p[2], p[3], '#fff', C.t, .8);
    if (v.t == 'ventana') { if (lat(v.c)) g.ln(x + em / 2, p[1], x + em / 2, p[1] + p[3], '#3b7fa3', 2); else g.ln(p[0], p[1] + em / 2, p[0] + p[2], p[1] + em / 2, '#3b7fa3', 2) }
    else if (M.bod && v.w >= 1.2) { // dos hojas que abren hacia afuera
      const o = (u: number, n: number): [number, number] => v.c == 'F' ? [u - w, n] : v.c == 'P' ? [u - w, -L - n] : v.c == 'I' ? [-w - n, -u] : [w + n, -u], h = v.w / 2; for (const [u, s] of [[v0, 1], [v0 + v.w, -1]]) { const a = o(u, 0), b = o(u, h), q = o(u + s * h, h), z = o(u + s * h, 0); g.ln(a[0], a[1], b[0], b[1], C.t, 1.6); g.pa(`M${b[0]} ${b[1]}Q${q[0]} ${q[1]} ${z[0]} ${z[1]}`, 'none', C.g, .7, [3, 3]) }
    } else { const s = v.c == 'I' || v.c == 'P' ? 1 : -1; if (lat(v.c)) { const xi = v.c == 'I' ? -w + em : w - em; g.ln(xi, p[1], xi + s * v.w, p[1], C.t, 1.6); g.pa(`M${xi + s * v.w} ${p[1]}Q${xi + s * v.w} ${p[1] + v.w} ${xi} ${p[1] + v.w}`, 'none', C.g, .7, [3, 3]) } else { const yi = v.c == 'F' ? M.amp ? 0 : -em : -L + em; g.ln(p[0], yi, p[0], yi + s * v.w, C.t, 1.6); g.pa(`M${p[0]} ${yi + s * v.w}Q${p[0] + v.w} ${yi + s * v.w} ${p[0] + v.w} ${yi}`, 'none', C.g, .7, [3, 3]) } }
  });
  if (M.esc) { const e = M.esc, y1 = M.yAlt, y0 = y1 - e.run; g.rc(e.x - .28, -y1, .56, e.run, '#f3e3c2', C.t, .8); for (let i = 1; i <= e.n; i++) g.ln(e.x - .28, -(y0 + e.run * i / (e.n + 1)), e.x + .28, -(y0 + e.run * i / (e.n + 1)), C.t, .7) }
  const d = S.dist, y1 = M.y1, m = (y1 + L - em) / 2, t = (x: number, y: number, s: string) => g.tx(x, -y, s, { b: 1 }), xi = -w + em;
  t(0, d == 'dorm2' ? (y1 - 1.9) * .6 : (d == 'libre' ? L / 2 : y1 / 2), M.bod ? 'Bodega' : M.arb ? 'Interior' : M.amp ? 'Ampliación' : M.rue || L < 5 ? 'Estar y cocina' : 'Estar, comedor y cocina');
  if (d == 'bano') t(0, m, 'Baño'); if (d == 'dorm') { t(xi + S.wb / 2, m, 'Baño'); t((xi + S.wb + w - em) / 2, m, 'Dormitorio') } if (d == 'dorm2') { t(-w / 2, m, 'Dormitorio'); t(w / 2, m, 'Dormitorio'); t(w - em - S.wb / 2, y1 - .95, 'Baño') }
  g.dh(-w, w, -L - eN, -1); g.dv(-L, 0, -w - eN, -1.6); if (T) g.dv(0, T, -w - eN, -1.6); if (eN) g.dh(w, w + eN, -L - eN, -1);
  const co = (c: Lado) => S.vanos.filter(v => v.c == c && v.z < 2).flatMap(v => [v.x - v.w / 2, v.x + v.w / 2]).concat([0, lat(c) ? L : W]).sort((a, b) => a - b).filter((x, i, a) => !i || x - a[i - 1] > .01);
  if (S.cotasPl) { const F = co('F'), D = co('D'), I = co('I'); F.slice(1).forEach((x, i) => x - F[i] > .28 && g.dh(F[i] - w, x - w, T1, .7)); D.slice(1).forEach((y, i) => y - D[i] > .28 && g.dv(-y, -D[i], w + eN, 1.1)); I.slice(1).forEach((y, i) => y - I[i] > .28 && g.dv(-y, -I[i], -w - eN, -.45)) }
  g.tx(0, T1, M.amp ? 'Casa que ya está' : 'Frente', { dy: 3, c: SUB }); return g.fin();
}
/** Todo lo que está bajo el piso, visto desde el lado `c`. */
function bajoPiso(g: Hoja, S: Estado, M: Modelo, c: Lado, a: number, b: number) {
  const X = horiz[c], z = M.zt, eN = M.nat?.e ?? 0, e0 = lat(c) ? [X(0, -Math.max(M.T, eN)), X(0, M.L + eN)] : [-M.W / 2 - eN, M.W / 2 + eN], x0 = Math.min(...e0), x1 = Math.max(...e0);
  if (!M.losa || M.desn < .01) { agua(g, S, M, c, a, b); suelo(g, a, b, piso0(M, c)) } else suelo(g, a, b, () => z);
  if (M.rue) {
    const zc = ESP + M.hj, rr = radio(M); g.rc(x0, zc, x1 - x0, .14, '#5b6172', C.t, .8); if (lat(c)) { const s = Math.sign(X(0, -1)), l = S.lanza; g.pl([[0, zc], [s * l, zc + .06], [s * l, zc + .14], [0, zc + .14]], '#5b6172', C.t, .8); g.ln(s * (l - .15), zc + .1, s * (l - .15), z, C.t, 1.6); ejesY(S).forEach(y => { g.ci(X(0, y), z - rr, rr, '#3a3f52', C.t, 1); g.ci(X(0, y), z - rr, .17, '#c9ccd8', C.t, .8) }) } else for (const s of [-1, 1]) g.rc(s * (M.W / 2 - .22) - .11, z - 2 * rr, .22, 2 * rr, '#3a3f52', C.t, .8);
  } else if (M.arb) {
    const h1 = ESP + M.hj, y1 = X(0, M.yFin); if (M.Pz && M.desn) { const P = M.Pz, ex = S.tipoPil == 'dado' ? 0 : S.ePil; M.lad.vistos(c).forEach(({ u, h }) => { if (P.t) g.rc(u - P.B / 2, h1 + M.hMa + h + ex - P.t, P.B, P.t, GRIS, C.t, .8); else if (ex) g.rc(u - P.B / 2, h1 + M.hMa + h, P.B, ex, GRIS, C.g, .7); g.rc(u - P.d / 2, h1 + M.hMa, P.d, h + ex, S.tipoPil == 'madera' ? '#cba66a' : GRIS, C.t, .8) }) } else if (M.Pz) { const P = M.Pz; (lat(c) ? M.yPos.map(y => X(0, y)) : M.xj).forEach(x => { g.rc(x - P.B / 2, z + S.ePil - Math.max(P.t, P.t ? 0 : S.ePil), P.B, P.t || S.ePil, GRIS, C.t, .8); g.rc(x - P.d / 2, h1 + M.hMa, P.d, S.hPil + (S.tipoPil == 'dado' ? 0 : S.ePil), S.tipoPil == 'madera' ? '#cba66a' : GRIS, C.t, .8) }) }
    M.palos.filter(p => p.et == 2 && !/maestra/.test(p.nom)).forEach(p => { if (!lat(c) || /Riostra/.test(p.nom)) barra(g, M, p, X, C.p); else g.rc(X(0, p.p0[1]) - M.b / 2, -p.p0[2] - M.hMa / 2, M.b, M.hMa, C.p2, C.t, .8) });
    if (lat(c)) { const p = X(0, -M.T); g.rc(Math.min(p, y1), h1, Math.abs(y1 - p), M.hMa, C.p2, C.t, .8) } else M.xj.forEach(x => g.rc(x - M.b * M.nMae / 2, h1, M.b * M.nMae, M.hMa, C.p2, C.t, .8));
  } else if (M.losa) g.pl([[x0, 0], [x1, 0], [x1, M.lo!.al], [x1 - M.lo!.an, M.lo!.al], [x1 - M.lo!.an, S.eLosa], [x0 + M.lo!.an, S.eLosa], [x0 + M.lo!.an, M.lo!.al], [x0, M.lo!.al]], GRIS, C.t, 1);
  else if (M.Pz) { const P = M.Pz, h1 = ESP + M.hj, ex = S.tipoPil == 'dado' ? 0 : S.ePil; if (M.desn || M.pal) {
    const lej = (p: { x: number; y: number }) => c == 'F' ? -p.y : c == 'P' ? p.y : c == 'D' ? p.x : -p.x, pos = (p: { x: number; y: number }) => X(p.x, p.y); [...M.hPils].sort((p, q) => lej(p) - lej(q)).forEach(p => { const x = pos(p), zp = h1 + M.hMa + p.h; if (P.t) g.rc(x - P.B / 2, zp + ex - P.t, P.B, P.t, GRIS, C.t, .8); else if (ex) g.rc(x - P.B / 2, zp, P.B, ex, GRIS, C.g, .7); g.rc(x - P.d / 2, h1 + M.hMa, P.d, p.h + ex, S.tipoPil == 'madera' ? '#cba66a' : GRIS, C.t, .8) });
    if (S.arr == 'si') { const m = Math.max(...M.hPils.map(lej)), f1 = M.hPils.filter(p => Math.abs(lej(p) - m) < .01).sort((p, q) => pos(p) - pos(q)); f1.slice(1).forEach((q, i) => { const p = f1[i], t = h1 + M.hMa + .08; g.ln(pos(p), t, pos(q), h1 + M.hMa + q.h - .1, '#5b6172', 1.2); g.ln(pos(q), t, pos(p), h1 + M.hMa + p.h - .1, '#5b6172', 1.2) }) }
    if (!lat(c)) M.xj.forEach(x => g.rc(X(x, 0) - M.b, h1, 2 * M.b, M.hMa, C.p, C.t, .8)); }
  else (lat(c) ? M.yp.map(y => X(0, y)) : M.xj).forEach(x => { if (P.t) g.rc(x - P.B / 2, z + S.ePil - P.t, P.B, P.t, GRIS, C.t, .8); g.rc(x - P.d / 2, h1 + M.hMa, P.d, S.hPil + (S.tipoPil == 'dado' ? 0 : S.ePil), S.tipoPil == 'madera' ? '#cba66a' : GRIS, C.t, .8); if (!lat(c)) g.rc(x - M.b, h1, 2 * M.b, M.hMa, C.p, C.t, .8) }); if (lat(c)) g.rc(x0, h1, x1 - x0, M.hMa, C.p, C.t, .8); }
  if (!M.losa) g.rc(x0, 0, x1 - x0, ESP + M.hj, '#eed6a8', C.t, .8);
}
const hondo = (S: Estado, M: Modelo) => M.rue ? M.zt + .1 : M.lo ? M.lo.al : M.arb && !M.Pz ? M.zD + .15 : M.zD + (S.tipoPil == 'dado' ? .15 : S.ePil);
/** Contorno del techo visto de frente: cara inferior y superior. */
const perfil = (M: Modelo): P2[] => { const xs = M.dos ? [-M.xa, 0, M.xa] : [-M.xa, M.xa]; return [...xs.map(x => [x, -M.bajo(x) - .001] as P2), ...xs.reverse().map(x => [x, -M.alTecho(x) - .05] as P2)] };
const contorno = (S: Estado, M: Modelo, c: Lado): P2[] => { const l = M.muros[c].lar, u = lat(c) || !M.dos ? [0, l] : [0, l / 2, l]; return [[deMuro(S, c, 0), 0], ...u.map(u => [deMuro(S, c, u), -M.muros[c].alt(u)] as P2), [deMuro(S, c, l), 0]] };
const marco = (S: Estado, M: Modelo, c: Lado): [number, number] => { const eN = M.nat?.e ?? 0; if (!lat(c)) { const a = Math.max(M.xa, M.W / 2 + eN, ...M.arboles.map(t => Math.abs(t.x) + t.r)) + .25; return [-a, a] } const q = [-Math.max(M.T, S.af, eN, M.rue ? S.lanza : M.acc ? M.T + M.acc.run : 0) - .2, Math.max(M.L + S.af, M.L + eN, M.arb ? M.yFin : 0) + .2]; return c == 'D' ? [q[0], q[1]] : [-q[1], -q[0]] };

function fachada(S: Estado, M: Modelo, c: Lado, cw: number) {
  const [a, b] = marco(S, M, c), g = hoja(a, b, -M.H - (M.arb ? .3 : 0), hondo(S, M), { l: 5, r: 3, t: 1.5, b: 3 }, cw, S.cotasPl), X = horiz[c], tronco = (del: boolean) => M.arboles.forEach(t => { const d = lat(c) ? (c == 'D' ? t.x : -t.x) > .1 || !t.x && t.y < 0 : c == 'F' ? t.y < 0 : t.y > 0; if (d == del) { const x = X(t.x, t.y); g.pl([[x - t.r, M.fondo(t.x, t.y)], [x + t.r, M.fondo(t.x, t.y)], [x + t.r * .8, -M.H - .3], [x - t.r * .8, -M.H - .3]], '#a98b6d', C.t, .9) } }); tronco(false); bajoPiso(g, S, M, c, a, b);
  if (M.acc) M.palos.filter(p => p.et == 10).forEach(p => { if (lat(c) && /Zanca/.test(p.nom) || c == 'F') barra(g, M, p, X, C.p) });
  g.pl(contorno(S, M, c), MUR, C.t, 1); const l = M.muros[c].lar;
  if (M.troncos) { const X0 = Math.min(deMuro(S, c, 0), deMuro(S, c, l)) - VTRO, d = S.dTro, tri = M.muros[c].alt(l / 2) - S.hm; for (let i = Math.round(S.hm / M.hil) - 1; i >= 0; i--) { g.rc(X0, -(i + 1) * M.hil, l + 2 * VTRO, M.hil, '#dcb87c', '#a47a3c', .7); for (const s of [deMuro(S, c, 0), deMuro(S, c, l)]) { const x = s + (s == X0 + VTRO ? d / 2 : -d / 2), y = -(i + .5) * M.hil; if (M.redondo) { g.ci(x, y, d * .46, '#efd9ae', '#a47a3c', .8); g.ci(x, y, d * .2, 'none', '#c9a468', .6) } else g.rc(x - d / 2, y - M.hil / 2, d, M.hil, '#efd9ae', '#a47a3c', .8) } } if (!lat(c)) for (let z = .2; z < tri; z += .2) { const m = (l / 2) * (1 - z / tri), cx = (deMuro(S, c, 0) + deMuro(S, c, l)) / 2; g.ln(cx - m, -S.hm - z, cx + m, -S.hm - z, '#cdb68a', .6) } }
  else if (S.ext != 'metal' && S.ext != 'colihue') { const z1 = Math.max(M.bajo(-M.W / 2), M.bajo(0)); for (let z = (M.nat?.h ?? 0) + .2; z < z1; z += .2) { let u0 = 0, u1 = l; if (!lat(c)) { const us = Array.from({ length: 60 }, (_, i) => l * i / 59).filter(u => M.muros[c].alt(u) > z); if (!us.length) break; u0 = us[0]; u1 = us[us.length - 1] } else if (M.muros[c].alt(0) < z) break; g.ln(deMuro(S, c, u0), -z, deMuro(S, c, u1), -z, '#cdb68a', .6) } } else for (let u = .25; u < l; u += .25) g.ln(deMuro(S, c, u), 0, deMuro(S, c, u), -M.muros[c].alt(u), '#cdb68a', .6);
  if (M.nat) { const N = M.nat, [r, t, dz] = GRU[N.k], x0 = Math.min(deMuro(S, c, 0), deMuro(S, c, l)) - N.e, a = l + 2 * N.e; g.rc(x0, -N.h, a, N.h, r, C.t, 1); if (dz) for (let z = ZOC + dz; z < N.h - .05; z += dz) g.ln(x0, -z, x0 + a, -z, t, .6); g.rc(x0, -ZOC, a, ZOC, GRIS, C.t, .8) }
  S.vanos.filter(v => v.c == c).forEach(v => { const x = deMuro(S, c, v.x); g.rc(x - v.w / 2 - .05, -v.z - v.h - .05, v.w + .1, v.h + (v.t == 'puerta' ? .05 : .1), '#fff', C.t, .9); g.rc(x - v.w / 2, -v.z - v.h, v.w, v.h, v.t == 'puerta' ? '#c9a06a' : C.v, C.t, 1); if (v.t == 'puerta') g.ci(x + v.w / 2 - .1, -1, .03, C.t); else g.ln(x, -v.z - v.h, x, -v.z, C.t, .7) });
  if (!lat(c)) g.pl(perfil(M).map(([x, y]) => [c == 'P' ? -x : x, y] as P2), TEC, C.t, 1.1);
  else { const q = [X(0, M.y0T), X(0, M.L + S.af)], x0 = Math.min(...q), x1 = Math.max(...q), alto1 = c == 'I' && !M.dos, zb = alto1 ? M.bajo(-M.xa) : M.bajo(M.xa), zt = alto1 ? M.alTecho(-M.xa) + .05 : M.H; g.rc(x0, -zt, x1 - x0, zt - zb, TEC, C.t, 1.1); if (!alto1) { const zf = M.alTecho(M.xa) + .05; g.ln(x0, -zf, x1, -zf, C.t, .8); if (S.cub == 'metal') for (let x = x0 + .3; x < x1; x += .3) g.ln(x, -zt, x, -zf, '#9a948f', .7) } }
  if (M.acc && M.T) { const xs = lat(c) ? [X(0, -M.T), X(0, 0)] : [-M.W / 2, M.W / 2], x0 = Math.min(...xs), x1 = Math.max(...xs); if (c != 'P') { const q = M.acc!, v = c == 'F' ? [[x0, q.x - q.a / 2], [q.x + q.a / 2, x1]] : [[x0, x1]]; v.forEach(([p, r]) => { if (r - p < .05) return; g.ln(p, -BARANDA, r, -BARANDA, C.p2, 3); for (let x = p; x <= r + .01; x += .12) g.ln(x, -BARANDA, x, 0, C.p2, .8) }) } } tronco(true);
  { const z = M.losa ? 0 : piso0(M, c)(M.desn ? a : 0); g.dv(-M.H, z, a, -1, f(M.H + z)) } const hm = M.muros[c].alt(lat(c) ? 0 : c == 'P' ? 0 : l); g.dv(-hm, 0, b, 1); { const z = piso0(M, c)(M.desn ? b : 0); if (z > .25) g.dv(0, z, b, 1); }
  return g.fin();
}
function corte(S: Estado, M: Modelo, cw: number) {
  const { W, em } = M, w = W / 2, b = marco(S, M, 'F')[1], a = -b, g = hoja(a, b, -M.H, hondo(S, M), { l: 5, r: 5, t: 1.5, b: 4 }, cw, S.cotasPl), hT = M.alto(S.secTecho); M.arboles.filter(t => t.y > 0 || S.arb != '2').forEach(t => g.pl([[t.x - t.r, M.fondo(t.x, t.y)], [t.x + t.r, M.fondo(t.x, t.y)], [t.x + t.r * .8, -M.H], [t.x - t.r * .8, -M.H]], '#e3d8cc', C.g, .8)); bajoPiso(g, S, M, 'F', a, b);
  g.pl(perfil(M), '#eee5d3', C.t, 1); const xs = M.dos ? [-M.xa, 0, M.xa] : [-M.xa, M.xa]; g.pl([...xs.map(x => [x, -M.zc(x) - hT / 2 / M.cos] as P2), ...xs.reverse().map(x => [x, -M.zc(x) + hT / 2 / M.cos] as P2)], C.p, C.t, .9);
  for (const s of [-1, 1]) { const x0 = s < 0 ? -w : w - em, h = Math.min(M.bajo(x0), M.bajo(x0 + em)); if (M.troncos) for (let i = 0; i < Math.round(S.hm / M.hil); i++) { if (M.redondo) g.ci(x0 + em / 2, -(i + .5) * M.hil, em / 2, C.p, C.t, 1); else g.rc(x0, -(i + 1) * M.hil, em, M.hil, C.p, C.t, 1) } else g.rc(x0, -h, em, h, C.p, C.t, 1.2) }
  if (M.nat) for (const s of [-1, 1]) { const N = M.nat, x0 = s < 0 ? -w - N.e : w; g.rc(x0, -N.h, N.e, N.h, GRU[N.k][0], C.t, 1); g.rc(x0, -ZOC, N.e, ZOC, GRIS, C.t, .8); if (s > 0) g.dh(x0, x0 + N.e, 0, -.6) }
  if (M.conCum) { g.rc(-M.b * S.capasCum / 2, -M.zCu, M.b * S.capasCum, M.hC, C.p2, C.t, 1); g.ln(-M.b, -M.zCu + M.hC, -M.b, 0, C.g, .8, [5, 4]); g.ln(M.b, -M.zCu + M.hC, M.b, 0, C.g, .8, [5, 4]) }
  if (M.plano) g.rc(-w, -S.hm - M.alto(S.secTir), W, M.alto(S.secTir), C.p, C.t, .9);
  if (M.La) { g.rc(-w + em, -S.hl, M.Wi, ESP, C.p2, C.t, .7); g.rc(-w + em, -S.hl + ESP, M.Wi, M.alto(S.secAlt), C.p, C.t, .9); g.dv(-S.hl + ESP + M.alto(S.secAlt), 0, -w + em, 1, f(M.zAltB)); g.dv(-M.bajo(0), -S.hl, .25, 1, f(M.libre)); }
  persona(g, W * .22, 0); g.dh(-w + em, w - em, 0, -.6, `${f(M.Wi)} libres`); g.dh(-w, w, hondo(S, M), 1); g.dv(-S.hm, 0, b, 1); if (!M.dos) g.dv(-M.bajo(-w), 0, a, -1); else g.dv(-M.H, 0, a, -1); if (M.zt > .2) g.dv(0, piso0(M, 'F')(M.desn ? b : 0), b, 1);
  g.tx(M.dos ? w * .55 : 0, -M.alTecho(M.dos ? w * .55 : 0) - .05, `${f(S.pend, 0)}°`, { c: C.tz, dy: -1 }); return g.fin();
}
/** Un palo visto de lado: su eje con el ancho que muestra. */
function barra(g: Hoja, M: Modelo, p: Palo, X: (x: number, y: number) => number, fill: string) {
  const a: P2 = [X(p.p0[0], p.p0[1]), -p.p0[2]], b: P2 = [X(p.p1[0], p.p1[1]), -p.p1[2]], e = (p.up[2] > .5 ? M.alto(p.s) : esA(p.s) ? .035 : M.b) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n: P2 = [-(b[1] - a[1]) / l * e, (b[0] - a[0]) / l * e]; g.pl([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], fill, C.t, .7);
}
function muro(S: Estado, M: Modelo, c: Lado, cw: number) {
  const l = M.muros[c].lar, x = [deMuro(S, c, 0), deMuro(S, c, l)].sort((a, b) => a - b), zm = Math.max(M.muros[c].alt(0), M.muros[c].alt(l / 2), M.muros[c].alt(l)), g = hoja(x[0], x[1], -zm, 0, { l: 5, r: 5, t: 1.5, b: 5.5 }, cw, S.cotasPl); g.pl(contorno(S, M, c), '#fbf7ee', null);
  M.palos.filter(p => p.s == 'TR' && p.m == c).forEach(p => { const a = horiz[c](p.p0[0], p.p0[1]), q = horiz[c](p.p1[0], p.p1[1]); g.rc(Math.min(a, q), -p.p0[2] - M.hil / 2, Math.abs(q - a), M.hil, '#dcb87c', '#a47a3c', .8) });
  M.palos.filter(p => p.m == c && p.s != 'TR').sort((a, b) => +/Dintel/.test(a.nom) - +/Dintel/.test(b.nom)).forEach(p => barra(g, M, p, horiz[c], /Dintel/.test(p.nom) ? C.p2 : /Jamba|Alf/.test(p.nom) ? '#e8c98e' : C.p));
  const vs = S.vanos.filter(v => v.c == c); vs.forEach(v => { const q = deMuro(S, c, v.x), a = q - v.w / 2, b = q + v.w / 2; g.ln(a, -v.z, b, -v.z - v.h, C.g, .7, [5, 4]); g.ln(a, -v.z - v.h, b, -v.z, C.g, .7, [5, 4]); g.tx(q, -v.z - v.h / 2, `${f(v.w)} × ${f(v.h)}`, { s: .85 }) });
  M.muros[c].trozos.forEach(([p, q]) => { const a = deMuro(S, c, p), b = deMuro(S, c, q); g.ln(a, .06, b, .06, '#23925a', 4) });
  const u = [...new Set([0, l, ...vs.flatMap(v => [+(v.x - v.w / 2).toFixed(3), +(v.x + v.w / 2).toFixed(3)])])].map(u => deMuro(S, c, u)).sort((a, b) => a - b); if (vs.length) u.slice(1).forEach((q, i) => q - u[i] > .2 && g.dh(u[i], q, .1, .7)); g.dh(x[0], x[1], .1, 1.8);
  const izq = c == 'F' || c == 'D' ? 0 : l; g.dv(-M.muros[c].alt(izq), 0, x[0], -1); if (Math.abs(M.muros[c].alt(izq) - M.muros[c].alt(l - izq)) > .02) g.dv(-M.muros[c].alt(l - izq), 0, x[1], 1.2); else if (!lat(c) && M.dos) g.dv(-zm, 0, x[1], 1.2); return g.fin();
}
function techo(S: Estado, M: Modelo, cw: number) {
  const y0 = M.y0T, y1 = M.L + S.af, g = hoja(-M.xa, M.xa, -y1, -y0, { l: 7.5, r: 1, t: 3.5, b: 5 }, Math.min(cw, 460), S.cotasPl); g.rc(-M.xa, -y1, 2 * M.xa, y1 - y0, '#fbf6ea', C.t, 1); M.yc.forEach(y => g.rc(-M.xa, -y - M.b / 2, 2 * M.xa, M.b, C.p, C.t, .5)); if (M.dos) g.rc(-.05, -y1, .1, y1 - y0, C.p2, C.t, .8); else g.tx(0, -M.L / 2, '← alto      bajo →', { b: 1 });
  g.rc(-M.W / 2, -M.L, M.W, M.L, 'none', C.tz, 1.3, [6, 4]); if (M.yc.length > 1) g.dv(-M.yc[1], -M.yc[0], -M.xa, -1, `a ${f(M.sc)}`); g.dv(-y1, -y0, -M.xa, -2.2); g.dh(-M.xa, M.xa, -y0, .8); g.tx(0, -y0, M.amp ? 'Techo que ya está' : 'Frente', { dy: 3.4, c: SUB }); return g.fin();
}
function piso(S: Estado, M: Modelo, cw: number) {
  const w = M.W / 2, ex = Math.max(w, ...M.arboles.map(t => Math.abs(t.x) + t.r + HOLGURA)), g = hoja(-ex, ex, -Math.max(M.L, ...M.arboles.map(t => t.y + t.r + HOLGURA)), M.rue ? S.lanza : M.T + (M.acc?.run ?? 0), { l: 7.5, r: 2, t: 3.5, b: 5 }, Math.min(cw, 460), S.cotasPl);
  if (M.losa) { const e = M.nat?.e ?? 0, an = M.lo!.an, wl = M.W + 2 * e, ll = M.Lp + e + (M.T ? 0 : e); g.rc(-w - e, -M.L - e, wl, ll, '#e6e8ee', C.t, 1.4); g.rc(-w - e + an, -M.L - e + an, wl - 2 * an, ll - 2 * an, 'none', C.g, 1, [5, 4]); g.tx(0, -M.L / 2, `Losa de ${f(S.eLosa * 100, 0)} cm`, { b: 1, s: 1.2 }); g.tx(0, -M.L / 2, `Borde de ${f(M.lo!.an * 100, 0)} × ${f(M.lo!.al * 100, 0)} cm`, { dy: 1.6 }) }
  else {
    if (M.acc) { M.xj.forEach(x => g.rc(x - M.b * M.nMae / 2, -M.yFin, M.b * M.nMae, M.yFin + M.T, C.p2, C.t, .5)); if (M.acc) g.rc(M.acc.x - M.acc.a / 2, M.T, M.acc.a, M.acc.run, '#f3e3c2', C.t, .8) }
    g.rc(-w, -M.L, M.W, M.Lp, '#fbf6ea', C.t, 1.2); (M.arb ? M.palos.filter(p => p.et == 3 && /Viga|Cabezal/.test(p.nom)).forEach(p => { const a = Math.min(p.p0[0], p.p1[0]), c = Math.max(p.p0[0], p.p1[0]); if (/Cab/.test(p.nom)) g.rc(a - M.b / 2, -Math.max(p.p0[1], p.p1[1]), M.b, Math.abs(p.p1[1] - p.p0[1]), C.p, null); else g.rc(a, -p.p0[1] - M.b / 2, c - a, M.b, C.p, null) }) : M.ypi.forEach(y => g.rc(-w, -y - M.b / 2, M.W, M.b, C.p, null)));
    if (M.rue && M.rem) {
      const rr = radio(M);
      for (const s of [-1, 1]) g.ln(s * (w - .2), -M.L, s * (w - .2), 0, '#5b6172', 4); g.pl([[-w + .2, 0], [0, S.lanza], [w - .2, 0]], 'none', '#5b6172', 4); g.ci(0, S.lanza, .07, C.t);
      ejesY(S).forEach(y => { g.ln(-w + .1, -y, w - .1, -y, '#5b6172', 3); for (const s of [-1, 1]) g.rc(s * (w - .13) - .11, -y - rr, .22, 2 * rr, '#3a3f52', C.t, .8) });
      const R = M.rem, r = .16; g.ci(R.x, -R.y, r, '#fff', '#c42822', 2); g.ln(R.x - r, -R.y, R.x + r, -R.y, '#c42822', 1.5); g.ln(R.x, -R.y - r, R.x, -R.y + r, '#c42822', 1.5); g.tx(R.x, -R.y - r, 'Centro de gravedad', { dy: -.9, c: '#a32018', b: 1 }); g.dv(-S.posEje, 0, -w, -1.2); g.dv(-M.L, 0, -w, -2.5); g.dv(0, S.lanza, -w, -1.2);
    } else if (M.arb) {
      M.xj.forEach(x => g.rc(x - M.b * M.nMae / 2, -M.yFin, M.b * M.nMae, M.yFin + M.T, C.p2, C.t, .5)); M.palos.filter(p => /Travesaño/.test(p.nom)).forEach(p => g.rc(p.p0[0], -p.p0[1] - M.b / 2, p.p1[0] - p.p0[0], M.b, '#5b6172', null));
      if (M.Pz) M.xj.forEach(x => M.yPos.forEach(y => { g.ci(x, -y, M.Pz!.B / 2, 'none', C.g, .8, [3, 3]); g.ci(x, -y, M.Pz!.d / 2, '#c9ccd8', C.t, 1) })); M.arboles.forEach(t => { g.ci(t.x, -t.y, t.r, '#a98b6d', C.t, 1.2); g.ci(t.x, -t.y, t.r + HOLGURA, 'none', C.g, .8, [3, 3]); g.tx(t.x, -t.y, `Ø ${f(2 * t.r)}`, { b: 1, s: .85 }) }); if (M.desn) M.hPils.forEach(p => g.tx(p.x, -p.y, f(p.h), { dy: -1.1, s: .85, b: 1 }));
      const q = M.yp; q.slice(1).forEach((y, i) => g.dv(-y, -q[i], -ex, -1)); g.dh(M.xj[0], M.xj[1], M.T + (M.acc?.run ?? 0), .6);
    } else if (M.Pz) { const P = M.Pz; M.xj.forEach(x => { g.rc(x - M.b, -M.L, 2 * M.b, M.Lp, C.p2, C.t, .5); M.yp.forEach(y => { if (P.t) g.rc(x - P.B / 2, -y - P.B / 2, P.B, P.B, 'none', C.g, .8, [3, 3]); g.ci(x, -y, P.d / 2, '#c9ccd8', C.t, 1) }) }); if (M.desn) M.hPils.forEach(p => g.tx(p.x, -p.y, f(p.h), { dy: -1.1, s: .85, b: 1 })); g.dh(M.xj[0], M.xj[1], M.T + (M.acc?.run ?? 0), .8); g.dv(-M.yp[1], -M.yp[0], -w, -1); }
  }
  if (!M.rue) g.dv(-M.L, M.T, -ex, -2.3); g.dh(-w, w, -M.L, -.9); g.tx(0, M.rue ? S.lanza : M.T + (M.acc?.run ?? 0), M.amp ? 'Casa que ya está' : 'Frente', { dy: M.rue ? 1.4 : 3.6, c: SUB }); return g.fin();
}
function camino(S: Estado, M: Modelo, cw: number) {
  const R = M.rem!, a = -S.lanza - .3, b = M.L + S.af + .2, z = M.zt, g = hoja(a, b, -M.H - .3, z + .25, { l: 4, r: 4, t: 3, b: 7 }, cw, S.cotasPl), rojo = '#c42822', flecha = (x: number, t: string) => { g.ln(x, z + .1, x, z + 1.6 * g.em + .1, rojo, 2.4); g.pl([[x, z + .04], [x - .07, z + .2], [x + .07, z + .2]], rojo, null); g.tx(x, z + 1.6 * g.em + .1, t, { dy: .9, c: '#a32018', b: 1 }) };
  bajoPiso(g, S, M, 'D', a, b); g.rc(0, -M.muros.D.alt(0), M.L, M.muros.D.alt(0), '#f4ead4', C.t, .8); g.rc(-S.af, -M.H, M.L + 2 * S.af, M.H - M.bajo(M.xa), '#dcd9d6', C.t, .8);
  g.ci(R.y, z - R.z, .14, '#fff', rojo, 2); g.ln(R.y - .14, z - R.z, R.y + .14, z - R.z, rojo, 1.5); g.ln(R.y, z - R.z - .14, R.y, z - R.z + .14, rojo, 1.5); g.tx(R.y, z - R.z, `${fp(R.tot)} kg`, { dy: -1.6, b: 1, c: '#a32018' });
  flecha(-S.lanza, `${fp(R.lanza)} kg`); flecha(S.posEje, `${fp(R.enEjes)} kg`); g.ln(a, z - RUTA.alto, b, z - RUTA.alto, rojo, 1, [7, 5]); g.tx((a + b) / 2, z - RUTA.alto, `Alto máximo para circular ${f(RUTA.alto)} m`, { c: '#a32018', dy: -.8, s: .9 });
  g.dv(-M.H, z, b, 1, f(R.alto)); g.dv(z - R.z, z, R.y, 1.6, f(R.z)); g.dh(-S.lanza, M.L + S.af, z + .25, 2.2); return g.fin();
}
export function laminas(S: Estado, M: Modelo): Lamina[] {
  const v = (c: Lado) => S.vanos.filter(v => v.c == c).length;
  return [
    { t: 'Planta', nota: `${f(M.aPiso, 1)} m² interiores. ${M.bod ? `Piso para ${f(S.qPiso, 1)} kPa` : DIST[S.dist]}.`, d: w => planta(S, M, w) },
    { t: 'Corte transversal', nota: `La figura mide 1,70 m. Techo de ${f(S.pend, 0)}°.`, d: w => corte(S, M, w) },
    ...(['F', 'D', 'P', 'I'] as Lado[]).filter(c => !M.amp || c != 'F').map(c => ({ t: `Fachada ${{ F: 'frontal', D: 'derecha', P: 'de atrás', I: 'izquierda' }[c]}`, nota: `${v(c) ? `${v(c)} ${v(c) == 1 ? 'abertura' : 'aberturas'}` : 'Sin aberturas'}. Alturas desde el ${M.losa ? 'piso' : 'terreno'}.`, d: (w: number) => fachada(S, M, c, w) })),
    ...(['F', 'P', 'I', 'D'] as Lado[]).filter(c => muroCom(S, c) != 'usa').map(c => ({ t: `${M.troncos ? 'Troncos' : 'Entramado'}, ${LADO[c].toLowerCase()}`, nota: `${M.troncos ? `${Math.round(S.hm / M.hil)} hiladas de ${f(M.hil * 100, 1)} cm` : `${NOM(S.secMuro)} cada ${f(S.sepM)} m como máximo`}, visto desde afuera. En verde, los tramos que frenan viento y sismo.`, d: (w: number) => muro(S, M, c, w) })),
    { t: 'Estructura de techo', nota: `${M.yc.length} líneas de cabios ${NOM(S.secTecho)}. La línea azul es el muro.`, d: w => techo(S, M, w) },
    { t: M.rue ? 'Remolque y piso' : M.losa ? 'Losa' : M.arb ? 'Árbol, apoyos y piso' : 'Fundación y piso', nota: M.rue ? `${S.ejes} ${S.ejes == 1 ? 'eje' : 'ejes'}. La cota de los ejes es al centro del grupo.` : M.losa ? '' : M.arb ? `Deja ${f(HOLGURA * 100, 0)} cm libres alrededor del tronco. En gris, los travesaños que lo abrazan.` : `${M.desn ? `El número junto a cada pilote es su altura sobre el terreno. Baja ${f(M.desn)} m ${{ F: 'hacia el frente', P: 'hacia atrás', I: 'hacia la izquierda', D: 'hacia la derecha' }[S.bajaA]}. ` : ''}${M.npil} pilotes. ${APOYO[S.apoyo]} con vigas ${NOM(S.secMae)} dobles y vigas de piso ${NOM(S.secPiso)} cada ${f(M.sj)} m.`, d: w => piso(S, M, w) },
    ...(M.rem ? [{ t: 'Pesos en el camino', nota: `La lanza lleva ${f(M.rem.pct * 100, 0)} % del peso.`, d: (w: number) => camino(S, M, w) }] : [])
  ];
}
