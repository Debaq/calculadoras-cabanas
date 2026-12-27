/** Distribución de una planta redonda: baño y dormitorios al fondo, con tabiques de 2x4. El frente está en y = -R. Sin DOM. */
import { f, suma } from './util';
import type { V3 } from './tres';
import { anota, calorEn, sinEstufa } from './calor3d';
import { Fijo, Mueble, Rect, TipoM, amuebla, redondo } from './muebles';
export const DISTR: Record<string, string> = { libre: 'Un solo ambiente', bano: 'Baño al fondo', dorm: 'Baño y dormitorio al fondo', dorm2: 'Baño entre dos dormitorios' };
export interface Dis { dist: string; /** fondo de la zona de atrás */ Dz: number; /** ancho del baño */ wb: number }
/** Tabique recto; `p`: centro de cada puerta, medido desde (x0, y0). */
export interface TabR { x0: number; y0: number; x1: number; y1: number; l: number; p: number[]; /** estaciones: distancia y alto */ u: [number, number][] }
export interface Zona { t: 'bano' | 'dorm'; x0: number; x1: number; area: number; /** puerta */ p: number }
export interface Reparto { tab: TabR[]; zonas: Zona[]; y1: number; hT: number; hP: number; area: number; nPI: number; av: string[] }
export const EP = .045, PI2 = .8;
/** Muebles de un ambiente del fondo, en el rectángulo más grande que cabe entre los tabiques y el muro curvo. */
function amuebla1(z: Zona, y1: number, R: number, techo?: (x: number, y: number) => number): Mueble[] {
  let m: Rect | null = null, best = 0; const a0 = z.x0 + EP, b0 = z.x1 - EP; for (let i = 0; i < 24; i++) for (let j = 0; j < 24 - i; j++) { const x0 = a0 + (b0 - a0) * i / 24, x1 = b0 - (b0 - a0) * j / 24, yf = Math.sqrt(Math.max(0, R * R - Math.max(x0 * x0, x1 * x1))), ar = (x1 - x0) * (yf - y1 - EP), corta = Math.min(x1 - x0, yf - y1 - EP), v = ar * Math.min(1, corta / (z.t == 'bano' ? 1.2 : 2)); if (x0 < z.p && x1 > z.p && v > best) { best = v; m = { x0, x1, y0: y1 + EP, y1: yf } } }
  return m ? amuebla(m, z.t == 'bano' ? ['inodoro', 'ducha', 'lavamanos'] : ['cama', 'ropero', 'velador'], { pasos: [{ x0: z.p - .42, x1: z.p + .42, y0: y1, y1: y1 + (z.t == 'bano' ? .6 : .75) }], puerta: [z.p, y1], techo }) : [];
}
/** `alt`: alto libre en un punto; `hT`: alto del tabique donde el techo lo deja. */
export function reparte(S: Dis, R: number, alt: (x: number, y: number) => number, hT: number, ven: { a: number; w: number }[] = []): Reparto {
  const hP = Math.min(2, hT - .08), o: Reparto = { tab: [], zonas: [], y1: R, hT, hP, area: 0, nPI: 0, av: [] }; if (!(S.dist in DISTR) || S.dist == 'libre') return o;
  const y1 = o.y1 = R - S.Dz, c = Math.sqrt(Math.max(0, R * R - y1 * y1)), wb = Math.min(S.wb, 2 * c), fin = (x: number) => Math.sqrt(Math.max(0, R * R - x * x)), xb = -c + wb, b2 = S.dist == 'dorm2';
  const pon = (x0: number, y0: number, x1: number, y1: number, p: number[] = []) => { const l = Math.hypot(x1 - x0, y1 - y0); if (l < .1) return; const n = Math.max(1, Math.ceil(l / .6 - 1e-6)); o.tab.push({ x0, y0, x1, y1, l, p, u: Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [l * k, Math.max(.05, Math.min(hT, alt(x0 + (x1 - x0) * k * .995, y0 + (y1 - y0) * k * .995)))] }) }) };
  const zona = (t: Zona['t'], x0: number, x1: number, p: number) => { let area = 0; for (let i = 0; i < 60; i++) area += Math.max(0, fin(x0 + (x1 - x0) * (i + .5) / 60) - y1) * (x1 - x0) / 60; o.zonas.push({ t, x0, x1, area, p }) }, dP = PI2 / 2 + .15;
  if (S.dist == 'bano') { zona('bano', -c, xb, xb - dP); pon(-c, y1, xb, y1, [xb - dP + c]); pon(xb, y1, xb, fin(xb)) }
  else if (S.dist == 'dorm') { zona('bano', -c, xb, xb - dP); zona('dorm', xb, c, xb + dP); pon(-c, y1, c, y1, [xb - dP + c, xb + dP + c]); pon(xb, y1, xb, fin(xb)) }
  else { const w = wb / 2; zona('dorm', -c, -w, -w - dP); zona('bano', -w, w, 0); zona('dorm', w, c, w + dP); pon(-c, y1, c, y1, [c - w - dP, c, c + w + dP]); pon(-w, y1, -w, fin(w)); pon(w, y1, w, fin(w)) }
  o.nPI = o.zonas.length; o.area = Math.max(0, suma(o.tab, t => t.u.slice(1).reduce((s, q, i) => s + (q[0] - t.u[i][0]) * (q[1] + t.u[i][1]) / 2, 0)) - o.nPI * PI2 * hP);
  if (y1 < -R + 2.4) o.av.push('La zona del fondo casi no deja lugar junto a la entrada. Hazla más corta.');
  for (const z of o.zonas) { const ba = z.t == 'bano'; const h = Math.min(alt(z.p - PI2 / 2, y1), alt(z.p + PI2 / 2, y1)); if (h < hP + .05) o.av.push(`En la puerta ${ba ? 'del baño' : 'del dormitorio'} el techo queda a ${f(Math.max(0, h))} m. Acorta la zona del fondo o mueve el baño.`) }
  const pi = Math.PI, dif = (a: number) => Math.abs(((a + pi) % (2 * pi) + 2 * pi) % (2 * pi) - pi); if (ven.some(v => o.tab.some(t => [[t.x0, t.y0], [t.x1, t.y1]].some(([x, y]) => Math.hypot(x, y) > R - .05 && dif(Math.atan2(x, -y) - v.a) * R < v.w / 2 + .06)))) o.av.push('Un tabique llega justo a una ventana. Cambia un poco la zona del fondo o el ancho del baño.');
  if (!o.av.length) for (const z of o.zonas) { const ba = z.t == 'bano', hay = amuebla1(z, y1, R - .04, alt).map(m => m.t); if (ba ? !['inodoro', 'ducha', 'lavamanos'].every(t => hay.includes(t as TipoM)) : !hay.includes('cama')) o.av.push(`${ba ? 'En el baño no caben ducha, inodoro y lavamanos' : 'En el dormitorio no cabe una cama con su paso'} (${f(z.area, 1)} m²). ${ba ? 'Agranda el baño o la zona del fondo' : b2 ? 'Alarga la zona del fondo, angosta el baño o deja un solo dormitorio' : 'Alarga la zona del fondo o angosta el baño'}.`); }
  return o;
}
/** Prueba medidas cercanas hasta que la distribución quede sin avisos. Devuelve si cambió algo. */
export function ajustaDis(S: Dis, R: number, prueba: (S: Dis) => string[]): boolean {
  if (S.dist == 'libre' || !prueba(S).length) return false; const ini = { Dz: S.Dz, wb: S.wb, dist: S.dist }; let mej: Dis | null = null;
  for (const dist of S.dist == 'dorm2' ? ['dorm2', 'dorm', 'bano'] : S.dist == 'dorm' ? ['dorm', 'bano'] : ['bano']) { const l: Dis[] = []; for (let i = 12; i <= Math.min(50, (2 * R - 2.4) * 10); i++) for (let j = 12; j <= 30; j++) l.push({ dist, Dz: i / 10, wb: j / 10 }); const k = (d: Dis) => Math.abs(d.Dz - ini.Dz) + Math.abs(d.wb - ini.wb); mej = l.sort((a, b) => k(a) - k(b)).find(d => !prueba(d).length) ?? null; if (mej) break }
  if (!mej) mej = { ...ini, dist: 'libre' }; if (mej.dist == ini.dist && Math.abs(mej.Dz - ini.Dz) < 1e-6 && Math.abs(mej.wb - ini.wb) < 1e-6) return false; Object.assign(S, mej); return true;
}
/** Piezas de 2x4 de los tabiques: nombre, cantidad, largo, corte y, para dibujar, sus dos puntas. */
export function piezasTab(D: Reparto, b: number): { nom: string; l: number; corte: string; p0: V3; p1: V3 }[] {
  const o: ReturnType<typeof piezasTab> = [], pon = (nom: string, p0: V3, p1: V3, corte = 'Recto') => { const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); if (l > .08) o.push({ nom, l, corte, p0, p1 }) };
  for (const t of D.tab) {
    const P = (u: number, z: number): V3 => [t.x0 + (t.x1 - t.x0) * u / t.l, t.y0 + (t.y1 - t.y0) * u / t.l, z]; pon('Solera de tabique', P(0, b / 2), P(t.l, b / 2)); let i = 0; // arriba: tramos rectos juntos, y cortos donde baja el techo
    for (let k = 1; k <= t.u.length; k++) { const pl = (a: number) => t.u[a][1] > D.hT - .005; if (k < t.u.length && pl(i) && pl(k)) continue; if (k - 1 > i) { pon('Solera de tabique', P(t.u[i][0], D.hT - b / 2), P(t.u[k - 1][0], D.hT - b / 2)); i = k - 1 } if (k < t.u.length) { pon('Solera de tabique', P(t.u[i][0], t.u[i][1] - b / 2), P(t.u[k][0], t.u[k][1] - b / 2), 'Extremos según la curva del techo'); i = k } }
    t.u.forEach(([u, h]) => pon('Pie derecho de tabique', P(Math.min(t.l - b / 2, Math.max(b / 2, u)), b), P(Math.min(t.l - b / 2, Math.max(b / 2, u)), h - b), h < D.hT - .005 ? 'Un extremo según la curva del techo' : 'Recto')); t.p.forEach(() => { const h = D.hP; pon('Cabezal de puerta interior', P(0, h), P(PI2 + 2 * b, h)); for (const _ of [0, 1]) pon('Pie derecho de tabique', P(0, b), P(0, h)) });
  } return o;
}
const barra = (x0: number, x1: number, y0: number, y1: number): Mueble => ({ t: 'velador', o: [x0, y0], d: [1, 0], n: [0, 1], w: x1 - x0, p: y1 - y0, h: 0, z: 0 });
const conBano: [TipoM, number][] = [['cama', Math.PI * .84], ['cama', Math.PI * .62], ['meson', Math.PI * .46], ['meson', Math.PI * 1.7], ['estufa', Math.PI * .24], ['sofa', Math.PI * 1.7], ['refri', Math.PI * .64]];
/** Muebles de ejemplo: `libre` para un solo ambiente y `estar` cuando todo el fondo está dividido. */
export function mueblesR(k: string, D: Reparto, R: number, pw: number, libre: [TipoM, number][], estar: [TipoM, number][], techo?: (x: number, y: number) => number): Mueble[] {
  const cal = calorEn(k), con = (l: [TipoM, number][]): [TipoM | Fijo, number][] => [...cal.p.flatMap(p => [.3, 1.7, .5, 1.5, .7, 1.3, 1].map((a): [Fijo, number] => [p, a * Math.PI])), ...l.filter(x => x[0] != 'estufa' || !sinEstufa(cal))];
  if (!D.tab.length) { const o = redondo(R, con(libre), pw, { techo }); anota(cal, o); return o } const { y1 } = D, solo = D.zonas.length == 1, tapa = [barra(-R, solo ? D.zonas[0].x1 + EP : R, y1 - EP, R), ...D.zonas.map(z => barra(z.p - .45, z.p + .45, y1 - .8, y1))], out = redondo(R, con(solo ? conBano : estar), pw, { techo, tapa });
  D.zonas.forEach(z => out.push(...amuebla1(z, y1, R, techo))); anota(cal, out); return out;
}
type RGB = [number, number, number];
/** Caras de los tabiques, en tramos cortos para que se ordenen bien con los muebles. */
export function carasTab(D: Reparto, col: RGB = [228, 216, 196], pta: RGB = [176, 128, 82]): { p: V3[]; col: RGB; n: V3; enc?: number }[] {
  const o: ReturnType<typeof carasTab> = []; for (const t of D.tab) {
    const dx = (t.x1 - t.x0) / t.l, dy = (t.y1 - t.y0) / t.l, h = (u: number) => { const i = Math.max(1, t.u.findIndex(q => q[0] >= u - 1e-9)), a = t.u[i - 1], b = t.u[i]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]) }, P = (u: number, v: number, z: number): V3 => [t.x0 + dx * u - dy * v, t.y0 + dy * u + dx * v, z];
    for (const q of t.u.slice(1).map((q, i) => [t.u[i][0], q[0]])) { const [a, b] = q; for (const s of [-1, 1]) o.push({ p: [P(a, s * EP, 0), P(b, s * EP, 0), P(b, s * EP, h(b)), P(a, s * EP, h(a))], col, n: [-dy * s, dx * s, 0] }); o.push({ p: [P(a, -EP, h(a)), P(b, -EP, h(b)), P(b, EP, h(b)), P(a, EP, h(a))], col, n: [0, 0, 1] }) }
    for (const u of [0, t.l]) { const s = u ? 1 : -1; o.push({ p: [P(u, -EP, 0), P(u, EP, 0), P(u, EP, h(u)), P(u, -EP, h(u))], col, n: [dx * s, dy * s, 0] }) }
    for (const c of t.p) for (const s of [-1, 1]) o.push({ p: [P(c - PI2 / 2, s * (EP + .01), 0), P(c + PI2 / 2, s * (EP + .01), 0), P(c + PI2 / 2, s * (EP + .01), D.hP), P(c - PI2 / 2, s * (EP + .01), D.hP)], col: pta, n: [-dy * s, dx * s, 0], enc: .5 });
  } return o;
}
/** Tabiques, puertas y nombres en la planta (frente abajo). */
export function dibujaTab(D: Reparto, g: { ln(...a: any[]): void; pa(...a: any[]): void; tx(...a: any[]): void }, tinta: string, gris: string) {
  for (const t of D.tab) { const dx = (t.x1 - t.x0) / t.l, dy = (t.y1 - t.y0) / t.l, L = (a: number, b: number) => { if (b > a) g.ln(t.x0 + dx * a, -t.y0 - dy * a, t.x0 + dx * b, -t.y0 - dy * b, tinta, 3) }; let a = 0; for (const c of [...t.p].sort((x, y) => x - y)) { L(a, c - PI2 / 2); a = c + PI2 / 2; const x = t.x0 + c - PI2 / 2, y = -t.y0; g.ln(x, y, x, y - PI2, tinta, 1.4); g.pa(`M${x} ${y - PI2}Q${x + PI2} ${y - PI2} ${x + PI2} ${y}`, 'none', gris, .7, [3, 3]) } L(a, t.l) }
  for (const z of D.zonas) { const x = (Math.max(z.x0, -1e9) + z.x1) / 2; g.tx(z.t == 'bano' && D.zonas.length < 3 ? z.p - .1 : x, -D.y1, `${z.t == 'bano' ? 'Baño' : 'Dormitorio'} ${f(z.area, 1)} m²`, { dy: 1.2, s: .85 }) }
}
/** Etapa de la guía. */
export const guiaTab = (D: Reparto) => ({ p: [`Marca los ${D.tab.length} tabiques en el piso y comprueba la puerta con la hoja puesta en el suelo.`, 'Fija la solera de abajo, después los pies derechos cada 60 cm y al final la de arriba.', 'Pasa agua, desagüe y electricidad antes de cerrar.', 'Usa plancha resistente a la humedad en el baño y séllala contra el piso.', 'Cuelga las puertas interiores.'], m: ['tab', 'pint', 'ptab'] });
/** Compras de los tabiques, aparte de la madera. */
export function compraTab(a: (id: string, nom: string, c: number, u: string, det?: string) => void, D: Reparto, k: number) { a('tab', 'Revestimiento de tabiques, dos caras', D.area * 2 * k, 'm²', 'En el baño, de tipo resistente a la humedad'); a('pint', 'Puerta interior de 0,80 × 2,00 m', D.nPI, 'un', D.hP < 1.99 ? `Recórtala a ${f(D.hP)} m de alto` : ''); a('ptab', 'Tornillo para revestir tabiques', D.area * 2 * 15, 'un') }
/** Revestimiento de las dos caras, 8 kg por m² y cara, y puertas de 20 kg. */
export const kgTab = (D: Reparto) => D.area * 2 * 8 + D.nPI * 20;
