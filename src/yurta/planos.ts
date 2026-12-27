import { f } from '../comun/util';
import { esquinas } from '../comun/muebles';
import { CORTO } from '../comun/calor3d';
import { muebles } from './muebles';
import { dibujaTab } from '../comun/redonda';
import { C, Hoja, hoja, lineaSuelo } from '../comun/hoja';
import type { Lamina } from '../comun/app';
import { ESP, Estado, Modelo, VEN, VUELO, pol } from './modelo';
type P2 = [number, number];
const SUB = '#54597a', TELA = '#efe9da';
const persona = (g: Hoja, x: number, y: number) => { const c = '#a9aec4'; g.ci(x, y - 1.58, .115, c, null); g.pl([[x - .2, y - 1.4], [x + .2, y - 1.4], [x + .15, y - .8], [x + .12, y], [x + .02, y], [x, y - .7], [x - .02, y], [x - .12, y], [x - .15, y - .8]], c, null) };
/** Arco como polilínea, en planta (frente abajo). */
const arco = (r: number, a: number, b: number, n = 40): P2[] => Array.from({ length: n + 1 }, (_, i) => { const p = pol(r, a + (b - a) * i / n, 0); return [p[0], -p[1]] });
function planta(S: Estado, M: Modelo, cw: number) {
  const R = M.R, g = hoja(-R - .1, R + .1, -R - .1, R + .1, { l: 5, r: 2, t: 2, b: 6 }, Math.min(cw, 460), S.cotasPl); g.ci(0, 0, M.Rp, '#f2e9d6', C.g, .8); g.ci(0, 0, R, '#fff', null);
  const trozo = (a: number, b: number, col: string, w: number) => { const p = arco(R - .03, a, b, 24); p.slice(1).forEach((q, i) => g.ln(p[i][0], p[i][1], q[0], q[1], col, w)) };
  const cor = [0, ...M.ven].map((a, i) => ({ a, h: (i ? VEN.w : S.pw) / 2 / R })), orden = [...cor].sort((p, q) => p.a - q.a); orden.forEach((c, i) => { const n = orden[(i + 1) % orden.length], fin = n.a + (i == orden.length - 1 ? 2 * Math.PI : 0) - n.h; trozo(c.a + c.h, fin, C.t, 4) }); M.ven.forEach(a => trozo(a - VEN.w / 2 / R, a + VEN.w / 2 / R, '#3b7fa3', 3));
  const pu: P2 = [-S.pw / 2, R * Math.cos(M.aP)]; g.ln(pu[0], pu[1], pu[0], pu[1] - S.pw, C.t, 1.6); g.pa(`M${pu[0]} ${pu[1] - S.pw}Q${pu[0] + S.pw} ${pu[1] - S.pw} ${pu[0] + S.pw} ${pu[1]}`, 'none', C.g, .7, [3, 3]);
  g.ci(0, 0, M.r0, 'none', C.g, 1, [6, 4]); g.tx(0, 0, `Corona arriba, Ø ${f(S.dAro)}`, { c: SUB, dy: -.8 }); g.tx(0, 0, `${f(M.aPiso, 1)} m²`, { b: 1, s: 1.2, dy: .8 }); M.cols.forEach(a => { const p = pol(M.r0, a, 0); g.rc(p[0] - .06, -p[1] - .06, .12, .12, C.t, null) });
  muebles(S, M).forEach(m => { const q = esquinas(m); g.pl(q.map(([x, y]) => [x, -y] as P2), '#f7f8fb', '#b9bdcf', .8); if (m.t == 'estufa' || m.s) g.tx((q[0][0] + q[2][0]) / 2, -(q[0][1] + q[2][1]) / 2, m.s ? CORTO[m.s] : 'Estufa', { s: .8 }) }); dibujaTab(M.dis, g, C.t, C.g); g.dh(-R, R, R + .1, 1.4, `Ø ${f(S.D)}`); g.tx(0, R + .1, 'Frente', { dy: 4.6, c: SUB }); return g.fin();
}
function alzado(S: Estado, M: Modelo, cw: number, corte: boolean) {
  const R = M.R, w = R + VUELO + .3, pf = corte ? (x: number) => M.lad.baja(x, 0) : M.lad.perfil('F'), hondo = M.zt + M.lad.desn + (S.tipoPil == 'dado' ? .15 : S.ePil), g = hoja(-w, w, -M.H, hondo, { l: 5, r: 5, t: 1.5, b: 3.5 }, cw, S.cotasPl), z = M.zt, ex = S.tipoPil == 'dado' ? 0 : S.ePil, h1 = ESP + M.hj;
  if (M.lad.desn) lineaSuelo(g, -w, w, u => z + pf(u)); else { g.ln(-w, z, w, z, C.t, 1.4); for (let x = -w; x < w; x += .35) g.ln(x, z + .12, x + .12, z, C.g, .6) }
  if (!corte && M.lad.desn) M.lad.vistos('F').forEach(({ u, h }) => g.rc(u - M.Pz.d / 2, h1 + M.hMa, M.Pz.d, h, S.tipoPil == 'madera' ? '#cba66a' : '#d9dbe3', C.t, .8));
  M.xj.forEach(x => { const P = M.Pz, b = pf(x); if (P.t) g.rc(x - P.B / 2, z + b + ex - P.t, P.B, P.t, '#d9dbe3', C.t, .8); g.rc(x - P.d / 2, h1 + M.hMa, P.d, S.hPil + b + ex, S.tipoPil == 'madera' ? '#cba66a' : '#d9dbe3', C.t, .8); g.rc(x - M.b, h1, 2 * M.b, M.hMa, C.p2, C.t, .8) }); g.rc(-M.Rp, 0, 2 * M.Rp, h1, '#eed6a8', C.t, .8);
  const eR = R + VUELO * M.cos, eZ = S.hm - VUELO * M.sin, r0 = M.r0, zA = M.zAro, hA = S.hAro / 1000;
  if (corte) {
    g.rc(-R, -S.hm, .04, S.hm, '#c48e54', C.t, .8); g.rc(R - .04, -S.hm, .04, S.hm, '#c48e54', C.t, .8); const t = M.alto(S.secCab) / 2 / M.cos; for (const s of [-1, 1]) g.pl([[s * eR, -eZ - t], [s * r0, -zA - t], [s * r0, -zA + t], [s * eR, -eZ + t]], C.p, C.t, .9);
    g.rc(-r0, -zA - hA / 2, 2 * r0, hA, 'none', C.t, .8); for (const s of [-1, 1]) g.rc(s * r0 - S.bAro / 2000, -zA - hA / 2, S.bAro / 1000, hA, C.p2, C.t, .9); g.pa(`M${-r0} ${-zA - hA / 2}Q0 ${-zA - hA / 2 - .3} ${r0} ${-zA - hA / 2}`, 'none', '#3b7fa3', 1.6);
    if (S.col) for (const s of [-1, 1]) g.rc(s * r0 * .72 - .045, -zA + hA / 2, .09, zA - hA / 2, '#e8c98e', C.t, .8); for (const s of [-1, 1]) g.ci(s * (R + .02), -S.hm + .03, .03, '#3b4058', null); g.tx(R * .62, -S.hm, `Cable de ${S.cable} mm`, { dy: .3, s: .9, c: SUB }); persona(g, -R * .45, 0); g.dh(-R, R, hondo, .8, `Ø ${f(S.D)}`); g.dv(-zA, 0, R * .12, 1, `${f(zA)} libres`);
  } else {
    g.rc(-R, -S.hm, 2 * R, S.hm, TELA, C.t, 1); for (let i = 1; i < 8; i++) { const x = -R * Math.cos(i / 8 * Math.PI); g.ln(x, -S.hm, x, 0, '#d8cfba', .6) } for (const k of [.3, .6]) g.ln(-R, -S.hm * k, R, -S.hm * k, '#b9a987', .9);
    g.pl([[-eR, -eZ], [-r0, -zA], [r0, -zA], [eR, -eZ]], '#e2dcc9', C.t, 1.1); for (let i = 1; i < 8; i++) { const c = Math.cos(i / 8 * Math.PI); g.ln(-eR * c, -eZ, -r0 * c, -zA, '#cabf9f', .6) } g.pa(`M${-r0} ${-zA}Q0 ${-zA - .42} ${r0} ${-zA}Z`, '#cfe3ee', C.t, 1);
    g.rc(-S.pw / 2 - .06, -S.ph - .06, S.pw + .12, S.ph + .06, '#fff', C.t, .9); g.rc(-S.pw / 2, -S.ph, S.pw, S.ph, '#c9a06a', C.t, 1); g.ci(S.pw / 2 - .1, -1, .03, C.t); M.ven.filter(a => Math.cos(a) > .1).forEach(a => { const x = R * Math.sin(a), k = VEN.w / 2 * Math.cos(a); g.rc(x - k, -VEN.z - VEN.h, 2 * k, VEN.h, '#cfe3ee', C.t, .9) });
  }
  g.dv(-M.H, z + pf(-w), -w, -1, f(M.H + z + pf(-w))); g.dv(-S.hm, 0, w, 1); if (z > .2) g.dv(0, z + pf(w), w, 1); g.tx((eR + r0) / 2, -(S.hm + zA) / 2, `${f(S.pend, 0)}°`, { dy: -1.6, c: C.tz }); return g.fin();
}
/** Un tramo de la reja abierta, tal como queda en el muro. */
function reja(S: Estado, M: Modelo, cw: number) {
  const n = Math.min(6, M.n), w = n * M.s, g = hoja(0, w, -S.hm, 0, { l: 5, r: 5, t: 3, b: 4 }, cw, S.cotasPl), dx = S.hm / Math.tan(M.ang), lis = (x: number, d: number, c: string) => { let a = x, b = x + d * dx, za = 0, zb = S.hm; const corta = (l: number) => { for (const _ of [0, 1]) { if ((a - l) * (b - l) < 0) { const k = (l - a) / (b - a), z = za + (zb - za) * k; if (l == 0 ? a < l : a > l) { a = l; za = z } else { b = l; zb = z } } } }; corta(0); corta(w); if (Math.min(a, b) < -1e-6 || Math.max(a, b) > w + 1e-6) return; g.ln(a, -za, b, -zb, c, 5) };
  const k = Math.ceil(dx / M.s) + 1; for (let i = -k; i <= n + k; i++) lis((i + .5) * M.s, 1, '#d6b06a'); for (let i = -k; i <= n + k; i++) lis((i + .5) * M.s, -1, '#b98d4b');
  g.dh(0, M.s, 0, .8); g.dh(0, w, 0, 2.2, `${n} cabios, ${f(w)} m de muro`); g.dv(-S.hm, 0, 0, -1); g.dv(-M.lk * Math.sin(M.ang), 0, w, 1, f(M.lk)); g.tx(w / 2, -S.hm, `Listones a ${f(S.ang, 0)}° del piso`, { dy: -1.2, c: SUB }); return g.fin();
}
/** Cabio de costado con sus cortes. */
function cabio(S: Estado, M: Modelo, cw: number) {
  const l = M.lc, h = M.alto(S.secCab), g = hoja(0, l, -h * 1.6, h * 1.6, { l: 3, r: 3, t: 3, b: 4 }, cw, S.cotasPl), d = h * M.tan; g.pl([[0, -h / 2], [l, -h / 2], [l - d * .999, h / 2], [0, h / 2]], C.p, C.t, 1); const x = VUELO; g.pl([[x - .02, h / 2], [x + .02, h / 2], [x + .01, h / 2 - .025], [x - .01, h / 2 - .025]], '#fff', C.t, .9); g.tx(x, h / 2, 'Muesca para el cable', { a: 'start', dy: 1.1, s: .9, c: SUB }); g.tx(l, -h / 2, `Corte a ${f(90 - S.pend, 0)}°, contra la corona`, { a: 'end', dy: -1, s: .9, c: SUB }); g.dh(0, l, h * 1.1, 1.2, f(l, 3)); g.dh(0, VUELO, -h / 2, -.6); return g.fin();
}
function corona(S: Estado, M: Modelo, cw: number) {
  const r = M.r0, t = S.bAro / 1000, g = hoja(-r - .08, r + .08, -r - .08, r + .08, { l: 4, r: 4, t: 2, b: 4 }, Math.min(cw, 420), S.cotasPl); g.ci(0, 0, r, C.p, C.t, 1); g.ci(0, 0, r - t, '#fff', C.t, 1); for (let i = 0; i < M.n; i++) { const a = (i + .5) * M.a1, p = pol(r, a, 0), q = pol(r - t * .6, a, 0); g.ln(p[0], -p[1], q[0], -q[1], C.p2, 3.4) } for (let i = 0; i < 4; i++) { const p = pol(r - t, i * Math.PI / 4, 0); g.ln(p[0], -p[1], -p[0], p[1], C.g, 1.6) }
  g.dh(-r, r, r + .08, .8, `Ø ${f(S.dAro)}`); g.tx(0, 0, `${M.n} cajas`, { b: 1, dy: -.7 }); g.tx(0, 0, `cada ${f(M.a1 * 180 / Math.PI, 1)}°, a ${f(M.a1 * r * 100, 1)} cm`, { dy: .7 }); return g.fin();
}
function plataforma(S: Estado, M: Modelo, cw: number) {
  const r = M.Rp, g = hoja(-r, r, -r, r, { l: 6, r: 2, t: 3.5, b: 4.5 }, Math.min(cw, 460), S.cotasPl); g.ci(0, 0, r, '#fbf6ea', C.t, 1.2); M.ypi.forEach(y => { const c = M.cuerda(y); if (c > .15) g.rc(-c, -y - M.b / 2, 2 * c, M.b, C.p, null) }); M.xj.forEach(x => { const c = M.cuerda(x); g.rc(x - M.b, -c, 2 * M.b, 2 * c, C.p2, C.t, .5) }); M.pil.forEach(p => { g.rc(p.x - M.Pz.B / 2, -p.y - M.Pz.B / 2, M.Pz.B, M.Pz.B, 'none', C.g, .8, [3, 3]); g.ci(p.x, -p.y, M.Pz.d / 2, '#c9ccd8', C.t, 1) }); if (M.lad.desn) M.lad.p.forEach(p => g.tx(p.x, -p.y, f(p.h), { dy: -1.1, s: .85, b: 1 }));
  g.dh(M.xj[0], M.xj[1], r, .8); g.dh(-r, r, -r, -.9, `Ø ${f(2 * r)}`); const c = M.pil.filter(p => p.x == M.xj[Math.floor(S.nb / 2)]).map(p => -p.y).sort((a, b) => a - b); c.slice(1).forEach((y, i) => g.dv(c[i], y, -r, -1)); g.tx(0, r, 'Frente', { dy: 3.4, c: SUB }); return g.fin();
}
/** Techo desarrollado: el cono cortado y puesto en plano. */
function lona(S: Estado, M: Modelo, cw: number) {
  const ra = M.R / M.cos + VUELO, rb = M.r0 / M.cos, an = 2 * Math.PI * M.cos, h = an / 2, ro = 3, pa = ro - .1, gajos = Math.ceil(an * ra / pa), x1 = h >= Math.PI / 2 ? ra : ra * Math.sin(h), y1 = Math.max(rb, -ra * Math.cos(h)), g = hoja(-x1, x1, -ra, y1, { l: 3, r: 3, t: 2, b: 4 }, Math.min(cw, 520), S.cotasPl), P = (r: number, a: number): P2 => [r * Math.sin(a), -r * Math.cos(a)];
  g.pl([...Array.from({ length: 61 }, (_, i) => P(ra, -h + an * i / 60)), ...Array.from({ length: 31 }, (_, i) => P(rb, h - an * i / 30))], TELA, C.t, 1.2); for (let i = 1; i < gajos; i++) { const a = -h + an * i / gajos, p = P(rb, a), q = P(ra, a); g.ln(p[0], p[1], q[0], q[1], C.g, .8, [5, 4]) }
  const p = P(rb, 0), q = P(ra, 0); g.ln(0, 0, q[0], q[1], C.tz, 1); g.tx(0, (p[1] + q[1]) / 2, `Radio ${f(ra)}`, { c: C.tz, r: -90, dy: 0 }); g.tx(0, 0, `Radio ${f(rb)}`, { c: C.tz, dy: 1 }); g.tx(0, y1, `Abertura total de ${f(an * 180 / Math.PI, 0)}°, en ${gajos} gajos de hasta ${f(an * ra / gajos)} m`, { dy: 2.4, c: SUB }); return g.fin();
}
export const laminas = (S: Estado, M: Modelo): Lamina[] => [
  { t: 'Planta', nota: `${f(M.aPiso, 1)} m² interiores`, d: w => planta(S, M, w) }, { t: 'Corte', nota: 'La figura mide 1,70 m', d: w => alzado(S, M, w, true) }, { t: 'Fachada frontal', nota: 'Alturas desde el terreno', d: w => alzado(S, M, w, false) },
  { t: 'Reja del muro', nota: `${M.nLis} ${S.rej == 'colihue' ? `varas de colihue de ${S.dCan} mm` : `listones de ${S.eList} × ${S.bList} mm`} y ${f(M.lLis + .08)} m, perforados cada ${f(M.lk * 100, 1)} cm`, d: w => reja(S, M, w) }, { t: 'Cabio', nota: `${M.n} iguales, de ${S.secCab}`, d: w => cabio(S, M, w) }, { t: 'Corona', nota: `Anillo laminado de ${S.bAro} × ${S.hAro} mm`, d: w => corona(S, M, w) },
  { t: 'Plataforma', nota: `${M.npil} pilotes, vigas maestras ${S.secMae} dobles y vigas de piso ${S.secPiso} cada ${f(M.sj)} m${M.lad.desn ? '. El número junto a cada pilote es cuánto sobresale del suelo, en metros' : ''}`, d: w => plataforma(S, M, w) }, { t: 'Lona del techo, extendida', nota: 'Suma 3 cm por lado en cada costura y 10 cm de dobladillo', d: w => lona(S, M, w) }
];
