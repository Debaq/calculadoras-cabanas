import { f } from '../comun/util';
import { ESP_PISO, Estado, Modelo, STD, TUBOS, esT } from './modelo';
import { V3, cruz, norma, resta } from './geometria';
import { alturaPiso, tinte } from './planos';
import { COLOR_INT } from '../comun/interior';
import { Cara, Cota3, pinta } from '../comun/tres';

type RGB = [number, number, number];
export type Modo = 'tipos' | 'esfuerzo' | 'terminada' | 'dentro' | number;
export const camara = { yaw: -.55, pitch: .28 };
const hex = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB;
/** Verde, amarillo y rojo según el uso de cada barra. */
export const calor = (u: number): RGB => { const a: RGB = [38, 146, 92], b: RGB = [228, 170, 30], c: RGB = [196, 40, 34], t = Math.min(1, Math.max(0, u)), m = (p: RGB, q: RGB, k: number) => p.map((x, i) => x + (q[i] - x) * k) as RGB; return t < .6 ? m(a, b, t / .6) : m(b, c, (t - .6) / .4) };

/** `modo` numérico: etapa de la guía (1 fundación, 2 piso, 3 muro, 4… filas, luego puerta, cubierta y ventanas). */
export function escena(S: Estado, M: Modelo, modo: Modo): Cara[] {
  const m = M.g, out: Cara[] = [], num = typeof modo == 'number', et = num ? modo as number : 99, zt = alturaPiso(S), r = S.D / 2 + S.borde, st = STD[S.std].h, k0 = 3 + (S.muro > 0 ? 1 : 0), filas = m.niveles, cerrada = modo == 'terminada' || num && et >= k0 + filas + 1, verVent = modo == 'terminada' || num && et >= k0 + filas + 2;
  const cara = (p: V3[], col: RGB, ni: number, hacia?: V3, x: object = {}) => { let n = cruz(resta(p[1], p[0]), resta(p[2], p[0])); const k = norma(n) || 1; n = n.map(v => v / k) as V3; if (hacia && n[0] * hacia[0] + n[1] * hacia[1] + n[2] * hacia[2] < 0) { p = [...p].reverse(); n = n.map(v => -v) as V3 } out.push({ p, col, n, ni, ...x }) };
  const caja = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, col: RGB, ni: number, x = {}) => { const q = (a: number, b: number, c: number): V3 => [a ? x1 : x0, b ? y1 : y0, c ? z1 : z0]; ([[[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], [0, -1, 0]], [[1, 1, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1], [-1, 0, 0]], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]]] as V3[][]).forEach(c => cara(c.slice(0, 4).map(v => q(...v)), col, ni, c[4], x)) };
  const disco = (r: number, z0: number, z1: number, col: RGB, ni: number) => { const n = 40, P = (i: number, z: number): V3 => [r * Math.cos(i / n * 2 * Math.PI), r * Math.sin(i / n * 2 * Math.PI), z]; for (let i = 0; i < n; i++)cara([P(i, z0), P(i + 1, z0), P(i + 1, z1), P(i, z1)], col, ni, P(i + .5, 0)); cara(Array.from({ length: n }, (_, i) => P(i, z1)), col, ni, [0, 0, 1]) };
  const MAD: RGB = [226, 190, 124], CON: RGB = [178, 182, 194];
  if (M.plat && M.pil) {
    const z1 = -ESP_PISO, z2 = z1 - st[S.secPiso] / 1000, z3 = z2 - st[S.secMae] / 1000, d = Math.max(.07, M.pil.d / 2);
    M.plat.pil.forEach(([x, y]) => caja(x - d, x + d, y - d, y + d, -zt - M.lad!.baja(x, y), z3, S.tipoPil == 'madera' ? [158, 124, 78] : CON, 0));
    if (et >= 2) { M.plat.ym.forEach((y, i) => caja(-M.plat!.cm[i] / 2, M.plat!.cm[i] / 2, y - .05, y + .05, z3, z2, [186, 144, 82], .3)); if (et == 2) M.plat.xv.forEach((x, i) => caja(x - .025, x + .025, -M.plat!.cv[i] / 2, M.plat!.cv[i] / 2, z2, z1, MAD, .5)); else disco(r, z2, 0, modo == 'dentro' ? [222, 196, 150] : MAD, .6) }
  } else if (M.losa) disco(r, -zt, 0, CON, .5); else m.base.forEach(i => { const p = m.nodos[i].p, b = S.base / 2; caja(p[0] - b, p[0] + b, p[1] - b, p[1] + b, -.15, 0, CON, .5) });
  if (modo == 'dentro') { // solo las caras interiores que miran a la cámara
    const VID: RGB = [120, 174, 200], cI: RGB = S.forro == 2 ? COLOR_INT.quila as RGB : S.forro ? COLOR_INT.tabla as RGB : S.cub == 'poli' ? [196, 220, 228] : [226, 222, 212], R = S.D / 2, y = -m.apotema + Math.max(.06, M.prof * .3), w = S.pw / 2;
    if (S.muro > 0) m.base.forEach((i, k) => { const a = m.nodos[i].p, b = m.nodos[m.base[(k + 1) % m.base.length]].p; cara([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], S.muro], [a[0], a[1], S.muro]], cI, .8, [-a[0] - b[0], -a[1] - b[1], 0]) });
    m.caras.forEach((c, i) => cara(c.v.map(j => m.nodos[j].p), M.vent.has(i) ? VID : cI, .8, [-c.c[0], -c.c[1], m.zc - c.c[2]]));
    cara([[-w, y, 0], [w, y, 0], [w, y, S.ph], [-w, y, S.ph]], [142, 92, 52], .9, [0, 1, 0]); cara([[-w + .12, y + .01, 1], [w - .12, y + .01, 1], [w - .12, y + .01, S.ph - .15], [-w + .12, y + .01, S.ph - .15]], VID, .91, [0, 1, 0]);
    // muebles de ejemplo: entran solo si caben a su altura
    const cabe = (x: number, yy: number, z: number) => { const h = Math.max(0, z - S.muro), k = Math.max(0, 1 - (h / Math.max(.1, M.H - S.muro)) ** 2); return Math.hypot(x, yy) < (Math.min(R, m.apotema) - .15) * Math.sqrt(k) };
    const mu = (x: number, yy: number, a: number, b: number, l: [number, number, number, number, number, number, RGB][]) => { if ([[x, yy], [x + a, yy], [x, yy + b], [x + a, yy + b]].every(p => cabe(p[0], p[1], .6))) l.forEach(([p, q, c, d, z, h, col]) => caja(x + p, x + p + c, yy + q, yy + q + d, z, h, col, 2)) };
    const q = Math.min(R, m.apotema), BL: RGB = [236, 236, 232], AZ: RGB = [110, 132, 140], TA: RGB = [186, 150, 104];
    mu(-.7, q * .9 - 2.1, 1.4, 1.9, [[0, 0, 1.4, 1.9, 0, .42, BL], [.1, 1.5, 1.2, .3, .42, .52, [250, 250, 250]]]);
    mu(q * .78 - .6, -.9, .6, 1.8, [[0, 0, .6, 1.8, 0, .88, [206, 198, 184]], [0, 0, .6, 1.8, .88, .92, [60, 66, 70]]]);
    if (R > 1.9) mu(-q * .78, -.9, .75, 1.7, [[0, 0, .22, 1.7, 0, .8, [94, 116, 124]], [.22, 0, .53, 1.7, 0, .42, AZ]]);
    if (R > 2.6) mu(-.45, -.9, .9, .9, [[0, 0, .9, .9, .7, .74, TA], [.4, .4, .1, .1, 0, .7, TA]]);
    return out;
  }
  const cu: Record<string, RGB> = { membrana: [240, 238, 230], poli: [196, 220, 228], teja: [112, 106, 112], tejuela: [196, 150, 96] };
  if (S.muro > 0 && et >= 3) m.base.forEach((i, k) => { const a = m.nodos[i].p, b = m.nodos[m.base[(k + 1) % m.base.length]].p, q: V3[] = [[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], S.muro], [a[0], a[1], S.muro]]; if (cerrada) cara(q, [222, 200, 158], 2, [a[0] + b[0], a[1] + b[1], 0]); else { out.push({ a: q[0], b: q[1], col: [170, 128, 70], w: .06, ni: 2 }, { a: q[2], b: q[3], col: [170, 128, 70], w: .06, ni: 2 }); for (let j = 0; j < 3; j++) { const t = j / 3, x = a[0] + t * (b[0] - a[0]), y = a[1] + t * (b[1] - a[1]); out.push({ a: [x, y, 0], b: [x, y, S.muro], col: MAD, w: .045, ni: 2 }) } } });
  if (cerrada) m.caras.forEach((c, i) => { const v = M.vent.has(i); if (v && !verVent) return; cara(c.v.map(j => m.nodos[j].p), v ? [120, 174, 200] : cu[S.cub], 2, [c.c[0], c.c[1], c.c[2] - m.zc]) });
  if (!cerrada || num && !verVent) {
    const w = esT(S.sec) ? TUBOS.find(t => t.k == S.sec)!.d / 1000 : .05;
    m.barras.forEach((b, i) => { const fila = b.nivel, llega = k0 + filas - fila; // se arma desde la base hacia arriba
      if (num && et < (b.base ? k0 : llega)) return; if (cerrada && !b.caras.some(c => M.vent.has(c))) return;
      const nueva = num && et == (b.base ? k0 : llega);
      out.push({ a: m.nodos[b.a].p, b: m.nodos[b.b].p, col: modo == 'esfuerzo' ? calor(M.uso[i]) : hex(tinte(b.tipo)), w: Math.max(w, .035), ni: cerrada ? 1.9 : 2, tenue: num && !nueva && !cerrada, corta: b.corta }) });
  }
  if (modo == 'terminada' || num && et >= k0 + filas) {
    const y = -m.apotema - .02, w = S.pw / 2, d = Math.max(.05, M.prof), h = S.ph, col: RGB = [206, 170, 110];
    if (d > .06) { for (const s of [-1, 1]) cara([[s * w, y, S.muro], [s * w, y, h], [s * w, y + d, h]], col, 3, [s, 0, 0], { frente: true }); cara([[-w, y, h], [w, y, h], [w, y + d, h], [-w, y + d, h]], col, 3, [0, 0, 1], { frente: true }) }
    cara([[-w, y, 0], [w, y, 0], [w, y, h], [-w, y, h]], [142, 92, 52], 3.1, [0, -1, 0], { frente: true }); cara([[-w + .12, y - .01, 1], [w - .12, y - .01, 1], [w - .12, y - .01, h - .15], [-w + .12, y - .01, h - .15]], [150, 194, 212], 3.2, [0, -1, 0], { frente: true });
  }
  return out;
}
/** Encuadre del domo. Las cotas giran con la cámara para quedar siempre de frente. */
export function dibuja(cv: HTMLCanvasElement, S: Estado, M: Modelo, caras: Cara[], conCotas: boolean) {
  const { yaw } = camara, zt = alturaPiso(S), H = M.H, r = S.D / 2 + S.borde, rm = Math.max(r, M.g.R), giro = (a: number, x: number, z: number): V3 => { const ca = Math.cos(-yaw), sa = Math.sin(-yaw); return [a * ca - x * sa, a * sa + x * ca, z] };
  const cot: Cota3[] = conCotas ? [{ a: giro(-S.D / 2, -r - .5, -zt), b: giro(S.D / 2, -r - .5, -zt), t: `Ø ${f(S.D)}`, ref: [[giro(-S.D / 2, 0, -zt), giro(-S.D / 2, -r - .5, -zt)], [giro(S.D / 2, 0, -zt), giro(S.D / 2, -r - .5, -zt)]] }, { a: giro(-rm - .5, 0, 0), b: giro(-rm - .5, 0, H), t: f(H), ref: [[giro(0, 0, H), giro(-rm - .5, 0, H)], [giro(-S.D / 2, 0, 0), giro(-rm - .5, 0, 0)]] }, ...(S.muro > 0 ? [{ a: giro(rm + .4, 0, 0), b: giro(rm + .4, 0, S.muro), t: f(S.muro), ref: [[giro(S.D / 2, 0, S.muro), giro(rm + .4, 0, S.muro)]] as [V3, V3][] }] : [])] : [];
  const anillo = (R: number, n: number) => Array.from({ length: n }, (_, i): V3 => [R * Math.cos(i / n * 2 * Math.PI), R * Math.sin(i / n * 2 * Math.PI), -zt]).map(([x, y, z]): V3 => [x, y, z - (M.lad?.baja(x, y) ?? 0)]);
  pinta(cv, caras, camara, { cen: [0, 0, (H - zt) / 2], D: Math.hypot(rm, H) * 4, pts: [...anillo(r, 24), ...M.g.nodos.map(n => n.p)], sombra: anillo(r + .4, 48), piso: '#d3d6e2', cot, margen: conCotas ? [26, 12] : [10, 12], luz: [.74, .32], borde: 'rgba(37,41,74,.32)', grueso: .7, radio: M.g.R, redondo: true });
}
