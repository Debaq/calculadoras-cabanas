import { f } from '../comun/util';
import { Cara, Cota3, V3, pinta } from '../comun/tres';
import type { Caja, Estado, Modelo } from './modelo';
type RGB = [number, number, number];
export const camara = { yaw: .55, pitch: .32 };
const MAD: RGB = [226, 190, 124], OSC: RGB = [196, 152, 92], TAB: RGB = [236, 214, 170], NAR: RGB = [240, 158, 46];
type Con = Cara & { cj?: number; b?: Caja };
/** `modo`: `terminada`, `estructura`, `despiece` o la etapa de la guía (0 muestra todo). */
export function escena(S: Estado, M: Modelo, modo: string | number): Cara[] {
  const num = typeof modo == 'number' && modo > 0, out: Con[] = [], abre = modo == 'despiece' ? .45 : 0; let l = M.cj.filter(c => num ? c.et <= +modo : modo != 'estructura' || c.s[0] != 'T' && !/Listón|baranda|Barrote|Pasamanos/.test(c.nom)); const cz = M.H / 2;
  if (modo == 'terminada' && (S.que == 'cama' || S.que == 'litera')) { const X = S.que == 'cama' ? S.cA / 2 : S.cL / 2, y1 = S.que == 'cama' ? -(M.b + (S.cab == 'si' ? M.eT : 0) + .01) : -.1; l = [...l, ...M.zs.map(z => ({ nom: 'Colchón', s: '', x0: -X, x1: X, y0: y1 - (S.que == 'cama' ? S.cL : S.cA), y1, z0: z, z1: z + S.cH, et: 9 }))] }
  l.forEach((c0, i) => {
    const d = abre ? [(c0.x0 + c0.x1) / 2 * abre, ((c0.y0 + c0.y1) / 2 + M.F / 2) * abre * 1.6, (c0.z0 + c0.z1 - 2 * cz) / 2 * abre + cz * abre] : [0, 0, 0], c = { ...c0, x0: c0.x0 + d[0], x1: c0.x1 + d[0], y0: c0.y0 + d[1], y1: c0.y1 + d[1], z0: c0.z0 + d[2], z1: c0.z1 + d[2] };
    const col: RGB = num && c.et == modo ? NAR : !c.s ? [244, 245, 248] : c.s[0] == 'T' ? TAB : /Pata|Poste|Larguero de escala/.test(c.nom) ? OSC : MAD, P: V3[] = [[c.x0, c.y0, c.z0], [c.x1, c.y1, c.z1]];
    for (let e = 0; e < 3; e++) for (const q of [0, 1]) { const u = (e + 1) % 3, w = (e + 2) % 3, p = (q ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]]).map(([a, b]) => { const v: V3 = [0, 0, 0]; v[e] = P[q][e]; v[u] = P[a][u]; v[w] = P[b][w]; return v }), n: V3 = [0, 0, 0]; n[e] = q ? 1 : -1; out.push({ p, col, n, ni: i, cj: i, b: c }) }
  });
  return out;
}
/** Orden exacto para la cámara: una caja va detrás de otra si un plano las separa y queda más lejos. Con eso ninguna pieza tapa a la que tiene adelante. */
export function ordena(l: Caja[], yaw: number, pitch: number): number[] {
  const sx = Math.sin(yaw), sy = Math.cos(yaw), sz = -Math.sin(pitch), n = l.length, G = 1e-6; // sentido en que la caja se aleja
  const lejos = (a: Caja, b: Caja) => (sx > 0 ? a.x0 >= b.x1 - G : a.x1 <= b.x0 + G) || (sy > 0 ? a.y0 >= b.y1 - G : a.y1 <= b.y0 + G) || (sz > 0 ? a.z0 >= b.z1 - G : a.z1 <= b.z0 + G);
  const sale: number[][] = l.map(() => []), gr = l.map(() => 0), h = l.map(c => (c.x0 + c.x1) * sx + (c.y0 + c.y1) * sy + (c.z0 + c.z1) * sz); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = lejos(l[i], l[j]), b = lejos(l[j], l[i]); if (a && !b) { sale[i].push(j); gr[j]++ } else if (b && !a) { sale[j].push(i); gr[i]++ } }
  const pos = Array(n).fill(0), hecho = Array(n).fill(false); for (let k = 0; k < n; k++) { let m = -1; for (let i = 0; i < n; i++) if (!hecho[i] && (m < 0 || (gr[i] > 0 ? 1 : 0) < (gr[m] > 0 ? 1 : 0) || (gr[i] > 0) == (gr[m] > 0) && h[i] > h[m])) m = i; hecho[m] = true; pos[m] = k; for (const j of sale[m]) gr[j]-- } return pos;
}
export function dibuja(cv: HTMLCanvasElement, _S: Estado, M: Modelo, caras: Cara[], conCotas: boolean) {
  const cs = caras as Con[], bs: Caja[] = []; for (const c of cs) if (c.cj !== undefined && !bs[c.cj]) bs[c.cj] = c.b!; const o = ordena(bs, camara.yaw, camara.pitch); cs.forEach(c => { if (c.cj !== undefined) c.ni = o[c.cj] });
  const { W, F, H } = M, m = (g: (b: Caja) => number, k: 'min' | 'max', d: number) => bs.length ? Math[k](...bs.map(g)) : d, x0 = m(b => b.x0, 'min', -W / 2), x1 = m(b => b.x1, 'max', W / 2), y0 = m(b => b.y0, 'min', -F), y1 = m(b => b.y1, 'max', 0), z1 = m(b => b.z1, 'max', H), pts: V3[] = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [0, z1]) pts.push([x, y, z]);
  const e = Math.max(.14, W * .1), cot: Cota3[] = [], abierto = x1 - x0 > W + .06; if (conCotas && !abierto) cot.push({ a: [x0, y0 - e, 0], b: [x1, y0 - e, 0], t: f(W), ref: [[[x0, y0, 0], [x0, y0 - e, 0]], [[x1, y0, 0], [x1, y0 - e, 0]]] }, { a: [x1 + e, y0, 0], b: [x1 + e, y1, 0], t: f(F), ref: [[[x1, y0, 0], [x1 + e, y0, 0]], [[x1, y1, 0], [x1 + e, y1, 0]]] }, { a: [x0 - e, y0, 0], b: [x0 - e, y0, H], t: f(H), ref: [[[x0, y0, H], [x0 - e, y0, H]]] });
  pinta(cv, caras, camara, { cen: [(x0 + x1) / 2, (y0 + y1) / 2, z1 / 2], D: Math.hypot(x1 - x0, y1 - y0, z1) * 3.4, pts, sombra: [[x0 - .1, y0 - .1, 0], [x1 + .1, y0 - .1, 0], [x1 + .1, y1 + .1, 0], [x0 - .1, y1 + .1, 0]], piso: '#d3d6e2', cot, margen: conCotas ? [28, 16] : [14, 14], luz: [.74, .32], borde: 'rgba(37,41,74,.4)', grueso: .7, radio: Math.max(1, W) });
}
