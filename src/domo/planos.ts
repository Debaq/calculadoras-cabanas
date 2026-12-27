import { f, suma } from '../comun/util';
import { C, Hoja, hoja, lineaSuelo } from '../comun/hoja';
import { esquinas } from '../comun/muebles';
import { dibujaTab } from '../comun/redonda';
import { CORTO } from '../comun/calor3d';
import { muebles } from './muebles';
import type { Lado } from '../comun/ladera';
import { planchasTri } from '../comun/cortes';
import { ESP_PISO, Estado, Modelo, NOM, SOBRE, STD, CUB, esT } from './modelo';
import { Malla, V3, seccion } from './geometria';

export const TINTES = ['#1b57c4', '#d1495b', '#23925a', '#d9820a', '#7b4bb7', '#10898f', '#8c564b', '#c2408f', '#5f6b7a', '#8a9114', '#3b3f99', '#b0672c'];
export const tinte = (i: number) => TINTES[i % TINTES.length];
type P2 = [number, number];
/** Desarrollo visto desde arriba: distancia al centro proporcional al ángulo desde la cima. El frente queda abajo. */
export const mapa = (m: Malla) => (p: V3): P2 => { const z = p[2] - m.zc, h = Math.hypot(p[0], p[1]), t = Math.atan2(h, z); return h < 1e-9 ? [0, 0] : [p[0] / h * t, -p[1] / h * t] };
export const alturaPiso = (S: Estado) => S.fund == 'plat' ? S.hPil + ESP_PISO + STD[S.std].h[S.secPiso] / 1000 + STD[S.std].h[S.secMae] / 1000 : S.fund == 'losa' ? S.eLosa : .15;

function persona(g: Hoja, x: number, y: number) { const c = '#a9aec4'; g.ci(x, y - 1.58, .115, c, null); g.pl([[x - .2, y - 1.4], [x + .2, y - 1.4], [x + .15, y - .8], [x + .12, y], [x + .02, y], [x, y - .7], [x - .02, y], [x - .12, y], [x - .15, y - .8]], c, null) }

function planta(S: Estado, M: Modelo, cw: number) {
  const m = M.g, r = Math.max(S.D / 2, S.D / 2 + S.borde), P = m.base.map(i => [m.nodos[i].p[0], -m.nodos[i].p[1]] as P2), g = hoja(-r, r, -r, r + .1, { l: 3, r: 1, t: 1.5, b: 5 }, cw, S.cotasPl);
  if (S.fund != 'dados') g.ci(0, 0, r, '#f2e9d6', C.g, .8);
  g.pl(P, '#fff', C.t, S.muro > 0 ? 4 : 2.4);
  if (S.hm > S.muro && S.hm < m.H) { seccion(m, S.hm + 1e-7).seg.forEach(([a, b]) => g.ln(a[0], -a[1], b[0], -b[1], C.g, 1, [5, 4])); g.tx(0, S.D * (M.dis.tab.length ? .12 : -.2), `${f(M.aUtil, 1)} m² con ${f(S.hm)} m o más`, { c: '#54597a' }) }
  if (S.fund != 'dados') muebles(S, M).forEach(q => { const e = esquinas(q); g.pl(e.map(([x, y]) => [x, -y] as P2), '#f7f8fb', '#b9bdcf', .8); if (q.s) g.tx((e[0][0] + e[2][0]) / 2, -(e[0][1] + e[2][1]) / 2, CORTO[q.s], { s: .75, c: '#8a4a2c' }) }); dibujaTab(M.dis, g, C.t, C.g);
  g.tx(0, 0, `${f(m.aBase, 1)} m²`, { b: 1, s: 1.5 });
  const y = m.apotema, w = S.pw; g.rc(-w / 2, y - .06, w, .12, '#fff', '#fff', 3); g.ln(-w / 2, y, -w / 2, y - w, C.t, 1.6);
  g.pl(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI / 2; return [-w / 2 + w * Math.sin(a), y - w * Math.cos(a)] as P2 }).concat([[-w / 2, y]]), 'none', C.g, .7, [3, 3]);
  g.tx(0, y, 'Frente', { dy: 1.1, c: '#54597a' });
  const l = P.map((p, i) => { const q = P[(i + 1) % P.length]; return { p, q, l: Math.hypot(p[0] - q[0], p[1] - q[1]) } });
  if (S.cotasPl) l.forEach(({ p, q, l }) => { const cx = (p[0] + q[0]) / 2, cy = (p[1] + q[1]) / 2, k = 1 - 1.1 * g.em / Math.hypot(cx, cy) * 1; if (Math.abs(cx) > w / 2 + .1 || cy < 0) g.tx(cx * k, cy * k, f(l), { c: C.tz, s: .85 }) });
  g.dh(-S.D / 2, S.D / 2, r + .1, 1, `Ø ${f(S.D)}`); if (S.borde > 0 && S.fund != 'dados') g.dh(-r, r, r + .1, 2, `Ø ${f(2 * r)}`);
  return g.fin();
}
function terreno(g: Hoja, a: number, b: number, z: number) { g.ln(a, z, b, z, C.t, 1.4); for (let x = a; x < b; x += .35)g.ln(x, z + .12, x + .12, z, C.g, .6) }
function bajoPiso(S: Estado, M: Modelo, g: Hoja, c?: Lado) {
  const z = alturaPiso(S), r = S.D / 2 + S.borde, st = STD[S.std].h, la = M.lad?.desn ? M.lad : null, pf = !la ? () => 0 : c ? la.perfil(c) : (x: number) => la.baja(x, 0);
  if (la) lineaSuelo(g, -r - .5, r + .5, u => z + pf(u)); else terreno(g, -r - .5, r + .5, z);
  if (M.plat && M.pil) {
    const h1 = ESP_PISO + st[S.secPiso] / 1000, P = M.pil, xs = [...new Set(M.plat.pil.filter(p => Math.abs(p[1] - M.plat!.ym[Math.floor(M.plat!.ym.length / 2)]) < .01).map(p => +p[0].toFixed(3)))];
    if (la && c) la.vistos(c).forEach(({ u, h }) => g.rc(u - P.d / 2, z - S.hPil, P.d, h, '#d9dbe3', C.t, .8));
    else xs.forEach(x => { const b = pf(x); if (P.t) g.rc(x - P.B / 2, z + b + S.ePil - P.t, P.B, P.t, '#d9dbe3', C.t, .8); g.rc(x - P.d / 2, z - S.hPil, P.d, la ? S.hPil + b + S.ePil - P.t : P.largo, '#d9dbe3', C.t, .8) });
    g.rc(-r, h1, 2 * r, st[S.secMae] / 1000, C.p, C.t, .8); g.rc(-r, 0, 2 * r, h1, '#eed6a8', C.t, .8);
  } else if (M.losa) { const L = M.losa; g.pl([[-r, 0], [r, 0], [r, L.al], [r - L.an, L.al], [r - L.an, S.eLosa], [-r + L.an, S.eLosa], [-r + L.an, L.al], [-r, L.al]], '#d9dbe3', C.t, 1) }
  else for (const s of [-1, 1]) g.rc(s * S.D / 2 - S.base / 2, 0, S.base, .4, '#d9dbe3', C.t, .8);
}
const hondo = (S: Estado, M: Modelo) => M.plat ? alturaPiso(S) + M.lad!.desn + S.ePil : M.losa ? M.losa.al : .5;
function corte(S: Estado, M: Modelo, cw: number) {
  const m = M.g, r = S.D / 2 + S.borde, ab = Math.max(r, m.R) + .3, g = hoja(-ab, ab, -m.H - .1, hondo(S, M), { l: 5, r: 3, t: 2.5, b: 2 }, cw, S.cotasPl);
  bajoPiso(S, M, g);
  // perfil: corte por el plano x-z
  const seg: [P2, P2][] = []; m.caras.forEach(c => { const q: P2[] = []; for (let i = 0; i < 3; i++) { const a = m.nodos[c.v[i]].p, b = m.nodos[c.v[(i + 1) % 3]].p; if ((a[1] > 1e-7) != (b[1] > 1e-7)) { const t = (1e-7 - a[1]) / (b[1] - a[1]); q.push([a[0] + t * (b[0] - a[0]), -(a[2] + t * (b[2] - a[2]))]) } } if (q.length == 2) seg.push([q[0], q[1]]) });
  const x0 = Math.min(...seg.flat().map(p => Math.abs(p[1] + S.muro) < .01 ? p[0] : 0)), x1 = Math.max(...seg.flat().map(p => Math.abs(p[1] + S.muro) < .01 ? p[0] : 0));
  seg.forEach(([a, b]) => g.ln(a[0], a[1], b[0], b[1], C.t, 3)); if (S.muro > 0) for (const x of [x0, x1]) g.ln(x, 0, x, -S.muro, C.p2, 5);
  if (S.hm < m.H) { const e = S.hm <= S.muro ? [x0, x1] : (() => { const v = seg.flatMap(([a, b]) => (a[1] > -S.hm) != (b[1] > -S.hm) ? [a[0] + (-S.hm - a[1]) / (b[1] - a[1]) * (b[0] - a[0])] : []); return [Math.min(...v), Math.max(...v)] })(); g.ln(e[0], -S.hm, e[1], -S.hm, C.g, 1, [5, 4]); g.tx((e[0] + e[1]) / 2, -S.hm, `${f(e[1] - e[0])} m de ancho a ${f(S.hm)} m de altura`, { dy: -.8, c: '#54597a' }) }
  persona(g, -S.D * .14, 0);
  g.dv(-m.H, 0, -ab, -1); if (S.muro > 0) g.dv(-S.muro, 0, ab, .8); g.dv(0, alturaPiso(S) + (M.lad?.baja(r, 0) ?? 0), ab, .8);
  if (m.zc > .1) { g.ln(-.1, -m.zc, .1, -m.zc, C.tz, 1); g.ln(0, -m.zc - .1, 0, -m.zc + .1, C.tz, 1) }
  const an = -Math.PI / 4; g.ln(0, -m.zc, m.R * Math.cos(an), -m.zc + m.R * Math.sin(an), C.tz, .8, [6, 3]); g.tx(m.R * .78 * Math.cos(an), -m.zc + m.R * .78 * Math.sin(an), `Radio ${f(m.R)}`, { c: C.tz, r: -45, dy: -.7 });
  g.dh(x0, x1, -m.H - .1, -.5, f(x1 - x0));
  return g.fin();
}
function fachada(S: Estado, M: Modelo, cw: number, lado = false) {
  const m = M.g, r = S.D / 2 + S.borde, ab = Math.max(r, m.R) + .3, g = hoja(-ab, ab, -m.H - .1, hondo(S, M), { l: 5, r: 1.5, t: 1, b: 2 }, cw, S.cotasPl), X = (p: V3): P2 => lado ? [p[1], -p[2]] : [p[0], -p[2]], cub = { membrana: '#f3f1ea', poli: '#dcebf0', teja: '#b9b4b0', tejuela: '#d9b98a' }[S.cub]!;
  bajoPiso(S, M, g, lado ? 'D' : 'F');
  if (S.muro > 0) m.base.forEach((i, k) => { const a = m.nodos[i].p, b = m.nodos[m.base[(k + 1) % m.base.length]].p; if (lado ? a[0] + b[0] > 0 : a[1] + b[1] < 0) { const p = X(a), q = X(b); g.pl([[p[0], 0], [q[0], 0], q, p], '#e6d3ae', C.t, .8) } });
  const ver = (c: { n: V3 }) => lado ? c.n[0] > 1e-6 : c.n[1] < -1e-6;
  m.caras.forEach((c, i) => { if (ver(c)) g.pl(c.v.map(j => X(m.nodos[j].p)), M.vent.has(i) ? '#a9cfe2' : cub, C.t, .9) });
  if (!lado) { g.rc(-S.pw / 2, -S.ph, S.pw, S.ph, '#e6d3ae', C.t, 2); g.ci(S.pw / 2 - .12, -1, .03, C.t); g.dh(-S.pw / 2, S.pw / 2, -S.ph, -.4) }
  else if (M.prof > .05) { const y = m.apotema, d = M.prof; g.pl([[-y, 0], [-y, -S.ph], [-y + d, -S.ph], [-y, -S.muro]], '#e6d3ae', C.t, 1.4) }
  g.dv(-m.H, 0, -ab, -1); if (!lado) g.dv(-S.ph, 0, -ab, -.2 - .25); return g.fin();
}
function armado(S: Estado, M: Modelo, cw: number) {
  const m = M.g, q = mapa(m), P = m.nodos.map(n => q(n.p)), r = Math.max(...P.map(p => Math.hypot(...p))), g = hoja(-r, r, -r, r, { l: 1.5, r: 1.5, t: 1.5, b: 2.5 }, cw, S.cotasPl), chico = m.barras.length > 130 ? .72 : .9;
  m.caras.forEach((c, i) => g.pl(c.v.map(j => P[j]), M.vent.has(i) ? '#d5e9f3' : c.puerta ? '#f4e3c3' : '#fff', null));
  m.barras.forEach(b => g.ln(...P[b.a], ...P[b.b], tinte(b.tipo), 2.6, b.corta ? [5, 4] : undefined));
  m.barras.forEach(b => g.tx((P[b.a][0] + P[b.b][0]) / 2, (P[b.a][1] + P[b.b][1]) / 2, m.tb[b.tipo].id, { b: 1, s: chico, c: tinte(b.tipo) }));
  m.nodos.forEach((n, i) => g.ci(P[i][0], P[i][1], .3 * g.em, n.base ? C.t : '#fff', C.t, 1.3)); g.tx(0, r, 'Frente', { dy: 1.6, c: '#54597a' }); return g.fin();
}
function plantBarra(S: Estado, M: Modelo, cw: number) {
  const m = M.g, tubo = esT(S.sec), n = m.tb.length, Lm = Math.max(...M.corte), paso = Lm * .19, h = paso * .2, g = hoja(0, Lm, 0, n * paso, { l: 2.5, r: 2, t: 1.5, b: 0 }, cw, S.cotasPl);
  m.tb.forEach((t, i) => {
    const y = i * paso + paso * .3, l = M.corte[i], c = tinte(i), e = SOBRE * 1.6, ap = Lm * .045; g.tx(0, y + h / 2, t.id, { a: 'end', b: 1, s: 1.4, c, dy: 0, r: 0 });
    const x = .8 * g.em; // separa la letra de la pieza
    if (tubo) { g.pl([[x, y + h * .35], [x + ap, y + h * .35], [x + ap * 1.5, y], [x + l - ap * 1.5, y], [x + l - ap, y + h * .35], [x + l, y + h * .35], [x + l, y + h * .65], [x + l - ap, y + h * .65], [x + l - ap * 1.5, y + h], [x + ap * 1.5, y + h], [x + ap, y + h * .65], [x, y + h * .65]], '#dfe2ec', c, 1.4); for (const z of [x + e, x + l - e]) g.ci(z, y + h / 2, h * .1, '#fff', C.t, 1); g.dh(x + SOBRE, x + l - SOBRE, y, -.35, `${f(t.l * 1000, 0)} mm entre agujeros, tubo de ${f(l * 1000, 0)} mm`) }
    else { const d = h * Math.tan(t.ang * Math.PI / 180); g.pl([[x, y], [x + l, y], [x + l - d, y + h], [x + d, y + h]], '#eed6a8', c, 1.4); g.dh(x, x + l, y, -.35, `${f(l * 1000, 0)} mm por la cara exterior, bisel ${f(t.ang, 1)}°`) }
    g.tx(x + l / 2, y + h / 2, `${t.n} un`, { b: 1, s: .9 });
  });
  return g.fin();
}
function plantCaras(S: Estado, M: Modelo, cw: number) {
  const m = M.g, n = m.tc.length, col = Math.min(n, cw < 480 ? 2 : 3), Lm = Math.max(...m.tb.map(t => t.l)), an = Lm * 1.25, al = Lm * 1.22, fil = Math.ceil(n / col), g = hoja(0, col * an, 0, fil * al, { l: .5, r: .5, t: .5, b: .5 }, cw, S.cotasPl);
  m.tc.forEach((t, i) => {
    const [a, b, c] = t.lados, x = (c * c + b * b - a * a) / (2 * c), h = Math.sqrt(b * b - x * x), X = (i % col) * an + (an - c) / 2, Y = Math.floor(i / col) * al + al * .9, p: P2[] = [[X, Y], [X + c, Y], [X + x, Y - h]], ids = t.barras.split('');
    const s = planchasTri(a, b, c); g.pl(p, '#f4f5fa', null); ([[0, 1, 2, c], [0, 2, 1, b], [1, 2, 0, a]] as [number, number, number, number][]).forEach(([u, v, k, l]) => { const id = ids[k], j = m.tb.findIndex(q => q.id == id), ce = [X + (c + x) / 3, Y - h / 3], mx = (p[u][0] + p[v][0]) / 2, my = (p[u][1] + p[v][1]) / 2; g.ln(...p[u], ...p[v], tinte(j), 2.4); g.tx(mx + (ce[0] - mx) * .3, my + (ce[1] - my) * .3, `${id} ${f(l * 1000, 0)}`, { c: tinte(j), s: .85, b: 1 }) });
    if (s.partes == 2) g.ln(X + x, Y, X + x, Y - h, C.g, 1, [4, 3]);
    g.tx(X + c / 2, Y, `${t.id}: ${t.n} un, altura ${f(h * 1000, 0)}`, { dy: 1, s: .9 });
  });
  return g.fin();
}
function fundacion(S: Estado, M: Modelo, cw: number) {
  const m = M.g, r = S.D / 2 + S.borde, g = hoja(-r, r, -r, r, { l: 4.5, r: 1, t: 1, b: 5 }, cw, S.cotasPl);
  if (M.plat && M.pil) {
    const P = M.plat, xs = P.pil.filter(p => p[1] == P.ym[Math.floor(P.ym.length / 2)]).map(p => p[0]); g.ci(0, 0, r, '#fbf6ea', C.t, 1.2); P.xv.forEach((x, i) => g.ln(x, -P.cv[i] / 2, x, P.cv[i] / 2, C.p, 2)); P.ym.forEach((y, i) => g.rc(-P.cm[i] / 2, -y - .045, P.cm[i], .09, C.p2, C.t, .5));
    P.pil.forEach(([x, y]) => { if (M.pil!.t) g.rc(x - S.base / 2, -y - S.base / 2, S.base, S.base, 'none', C.g, .8, [3, 3]); else g.ci(x, -y, S.base / 2, 'none', C.g, .8, [3, 3]); g.ci(x, -y, M.pil!.d / 2, '#c9ccd8', C.t, 1) });
    if (M.lad?.desn) M.lad.p.forEach(p => g.tx(p.x, -p.y, f(p.h), { dy: -1.1, s: .85, b: 1 }));
    if (P.ym.length > 1) g.dv(-P.ym[1], -P.ym[0], -r, -1); g.dh(xs[0], xs[1], r, .7);
  } else if (M.losa) { g.ci(0, 0, r, '#e6e8ee', C.t, 1.4); g.ci(0, 0, r - M.losa.an, 'none', C.g, 1, [5, 4]); g.tx(0, 0, `Losa de ${f(S.eLosa * 100, 0)} cm`, { b: 1, s: 1.2 }); g.tx(0, 0, `Borde de ${f(M.losa.an * 100, 0)} × ${f(M.losa.al * 100, 0)} cm`, { dy: 1.6 }) }
  else m.base.forEach(i => { const p = m.nodos[i].p; g.rc(p[0] - S.base / 2, -p[1] - S.base / 2, S.base, S.base, '#e0e2ea', C.t, 1) });
  g.pl(m.base.map(i => [m.nodos[i].p[0], -m.nodos[i].p[1]]), 'none', C.tz, 1.2, [6, 4]); m.base.forEach(i => g.ci(m.nodos[i].p[0], -m.nodos[i].p[1], .3 * g.em, C.tz, null));
  g.dh(-r, r, r, 2, `Ø ${f(2 * r)}`); return g.fin();
}
export function laminas(S: Estado, M: Modelo): { t: string; nota: string; d: (cw: number) => string }[] {
  const m = M.g, lad = m.base.map((i, k) => { const p = m.nodos[i].p, q = m.nodos[m.base[(k + 1) % m.base.length]].p; return Math.hypot(p[0] - q[0], p[1] - q[1]) }), tabl = CUB[S.cub].kg > 10 || S.cub == 'poli';
  return [
    { t: 'Planta', nota: `Polígono de ${m.base.length} lados, de ${f(Math.min(...lad))} a ${f(Math.max(...lad))} m. El frente está abajo.`, d: w => planta(S, M, w) },
    { t: 'Corte', nota: `La figura mide 1,70 m. El domo mide ${f(m.H)} m de alto sobre el piso.`, d: w => corte(S, M, w) },
    { t: 'Fachada frontal', nota: 'Los triángulos celestes son ventanas.', d: w => fachada(S, M, w) }, { t: 'Vista lateral derecha', nota: M.prof > .05 ? `El portal cubre ${f(M.prof)} m a la altura del dintel.` : '', d: w => fachada(S, M, w, true) },
    { t: 'Mapa de armado', nota: 'El domo abierto y visto desde arriba. Cada letra es un tipo de barra; las discontinuas las corta la puerta.', d: w => armado(S, M, w) },
    { t: 'Plantilla de barras', nota: `${m.barras.length} barras de ${NOM(S.sec)}. ${esT(S.sec) ? `Deja ${SOBRE * 1000} mm del agujero al extremo.` : `Ya descuentan ${f(S.hub * 1000, 0)} mm por conector en cada extremo.`}`, d: w => plantBarra(S, M, w) },
    { t: 'Plantillas de triángulos', nota: `Medidas en milímetros entre centros de nodos.${tabl && m.tc.some(t => planchasTri(t.lados[0], t.lados[1], t.lados[2]).partes > 1) ? ' La línea punteada marca dónde se unen dos partes.' : ''}`, d: w => plantCaras(S, M, w) },
    { t: 'Fundación', nota: M.plat ? `${M.napoyo} pilotes con base de ${f(S.base)} m. La línea azul es el borde del domo.${M.lad?.desn ? ' El número junto a cada pilote es cuánto sobresale del suelo, en metros.' : ''}` : `${m.base.length} anclajes en los nodos de la base.`, d: w => fundacion(S, M, w) }
  ];
}
export const sumaBarras = (m: Malla) => suma(m.barras, b => b.l);
