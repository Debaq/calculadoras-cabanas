import { f } from '../comun/util';
import { C, hoja } from '../comun/hoja';
import type { Lamina } from '../comun/app';
import type { Caja, Estado, Modelo } from './modelo';
import { PL } from './planchas';
const TONO = ['#f3e3c2', '#e6d0a4', '#f8efdc'], PAD = { l: 5, r: 4, t: 2, b: 5 };
const tinte = (c: Caja) => c.s[0] == 'T' ? TONO[2] : /Pata|Poste/.test(c.nom) ? TONO[1] : TONO[0], marcas = (v: number[], d: number) => [...new Set(v.map(x => +x.toFixed(3)))].sort((a, b) => a - b).filter((x, i, a) => !i || x - a[i - 1] >= d);
function vista(S: Estado, M: Modelo, cw: number, q: 'frente' | 'costado' | 'planta') {
  const { W, F, H } = M, x1 = q == 'costado' ? F : W, y1 = q == 'planta' ? F : H, g = hoja(0, x1, 0, y1, PAD, cw, S.cotasPl), k = (c: Caja): [number, number, number, number] => q == 'frente' ? [c.x0 + W / 2, H - c.z1, c.x1 - c.x0, c.z1 - c.z0] : q == 'costado' ? [c.y0 + F, H - c.z1, c.y1 - c.y0, c.z1 - c.z0] : [c.x0 + W / 2, -c.y1, c.x1 - c.x0, c.y1 - c.y0];
  const prof = (c: Caja) => q == 'frente' ? -c.y0 : q == 'costado' ? c.x1 : c.z1; [...M.cj].sort((a, b) => prof(a) - prof(b)).forEach(c => { const [x, y, w, h] = k(c); g.rc(x, y, w, h, tinte(c), C.t, .8) });
  if (q != 'planta') g.ln(-.04, H, x1 + .04, H, C.t, 1.6); g.dh(0, x1, y1, 1); g.dv(0, y1, 0, -1.6); if (q == 'frente') { const z = marcas([...M.zs], .12).filter(z => z > .05 && z < H - .05); if (z.length) { const s = [0, ...z, H]; for (let i = 1; i < s.length; i++) g.dv(H - s[i], H - s[i - 1], 0, -.5) } } return g.fin();
}
function corte(S: Estado, M: Modelo, cw: number, t: string, i: number) { const g = hoja(0, PL[0], 0, PL[1], PAD, cw, S.cotasPl); g.rc(0, 0, PL[0], PL[1], '#eceef5', C.t, 1.4); M.corta[t][i].ps.forEach(p => { g.rc(p.x, p.y, p.w, p.h, TONO[0], C.t, 1); const v = p.w < p.h * .7, an = v ? p.h : p.w, al = v ? p.w : p.h, txt = `${p.nom} ${f(p.w)} × ${f(p.h)}`, s = Math.min(1, an / (txt.length * .5 * g.em), al / (1.1 * g.em)); if (s > .45) g.tx(p.x + p.w / 2, p.y + p.h / 2, txt, { r: v ? -90 : 0, s }) }); g.dh(0, PL[0], PL[1], 1); g.dv(0, PL[1], 0, -1); return g.fin() }
export const laminas = (S: Estado, M: Modelo): Lamina[] => [
  { t: 'Frente', nota: M.zs.length ? 'Las cotas de adentro marcan cada nivel de apoyo' : undefined, d: w => vista(S, M, w, 'frente') }, { t: 'Costado', nota: 'El frente queda a la izquierda', d: w => vista(S, M, w, 'costado') }, { t: 'Desde arriba', nota: 'El frente queda abajo', d: w => vista(S, M, w, 'planta') },
  ...Object.keys(M.corta).sort().flatMap(t => M.corta[t].map((h, i) => ({ t: `Cortes del terciado de ${t.slice(1)} mm${M.corta[t].length > 1 ? `, plancha ${i + 1}` : ''}`, nota: `Se usa el ${f(h.uso * 100, 0)} %. Descuenta 4 mm de sierra por corte`, d: (w: number) => corte(S, M, w, t, i) })))
];
