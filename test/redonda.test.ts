import { expect, it } from 'vitest';
import * as D from '../src/domo/modelo';
import * as Y from '../src/yurta/modelo';
import { muebles as mD } from '../src/domo/muebles';
import { muebles as mY } from '../src/yurta/muebles';
import { esquinas } from '../src/comun/muebles';
import { reparte } from '../src/comun/redonda';
const pisa = (a: number[][], b: number[][]) => [a, b].every(l => l.every((p, i) => { const q = l[(i + 1) % 4], n = [q[1] - p[1], p[0] - q[0]], f = (r: number[][]) => r.map(x => x[0] * n[0] + x[1] * n[1]), u = f(a), v = f(b), k = Math.hypot(...n) * .025; return Math.min(...u) < Math.max(...v) - k && Math.min(...v) < Math.max(...u) - k }));
const revisa = (t: string, dis: ReturnType<typeof reparte>, l: ReturnType<typeof mD>, R: number, alt: (x: number, y: number) => number) => {
  const cajas = dis.tab.map(b => { const nx = -(b.y1 - b.y0) / b.l * .04, ny = (b.x1 - b.x0) / b.l * .04; return [[b.x0 + nx, b.y0 + ny], [b.x1 + nx, b.y1 + ny], [b.x1 - nx, b.y1 - ny], [b.x0 - nx, b.y0 - ny]] }), ptas = dis.zonas.map(z => [[z.p - .38, dis.y1 - .5], [z.p + .38, dis.y1 - .5], [z.p + .38, dis.y1 + .4], [z.p - .38, dis.y1 + .4]]);
  l.forEach((m, i) => { const q = esquinas(m); q.forEach(p => { expect(Math.hypot(...p), t + m.t).toBeLessThanOrEqual(R + .01); expect(alt(p[0], p[1]), `${t} ${m.t} alto`).toBeGreaterThan(m.h) }); cajas.forEach(c => expect(pisa(q, c), `${t} ${m.t} y tabique`).toBe(false)); ptas.forEach(c => expect(pisa(q, c), `${t} ${m.t} y puerta`).toBe(false)); l.slice(i + 1).forEach(n => expect(pisa(q, esquinas(n)), `${t} ${m.t} y ${n.t}`).toBe(false)) });
};
it('reparto: áreas del segmento de círculo y largo de los tabiques', () => {
  const r = reparte({ dist: 'dorm', Dz: 3, wb: 2.4 }, 4, () => 2.4, 2.4), c = Math.sqrt(16 - 1), seg = 16 * Math.acos(1 / 4) - c; expect(r.zonas.reduce((a, z) => a + z.area, 0)).toBeCloseTo(seg, 1); expect(r.tab[0].l).toBeCloseTo(2 * c, 9); expect(r.area).toBeCloseTo((r.tab[0].l + r.tab[1].l) * 2.4 - 2 * .8 * 2, 6);
  expect(reparte({ dist: 'libre', Dz: 3, wb: 2 }, 4, () => 2, 2).tab).toEqual([]); expect(reparte({ dist: 'bano', Dz: 1.2, wb: 1.2 }, 3, () => 2.2, 2.2).av[0]).toMatch(/En el baño no caben/);
});
it('un proyecto viejo sigue igual, sin tabiques', () => { for (const M of [Y, D]) for (const m of M.MODELOS) if (m.id != 'dorm') { const s = (M as any).completa(m.s), v = { ...s }; delete v.dist; delete v.Dz; delete v.wb; const a = (M as any).modelo((M as any).completa(v)); expect(a.dis.tab.length).toBe(0); expect(a.piezas.some((p: any) => /tabique/.test(p.nom))).toBe(false) } });
it('yurtas divididas: corregir deja sin avisos y con muebles en su lugar', () => { for (const DD of [5, 6, 7, 8, 10]) for (const dist of ['bano', 'dorm', 'dorm2']) for (const nVen of [2, 3]) {
  const s = Y.corrige(Y.completa({ ...Y.MODELOS[2].s, D: DD, dist, nVen })), M = Y.modelo(s), t = `Y ${DD} ${dist} ${nVen} -> ${s.dist} `; expect(M.dis.av, t).toEqual([]); const l = mY(s, M); if (s.dist != 'libre') { expect(l.some(m => m.t == 'inodoro') && l.some(m => m.t == 'cama') && l.some(m => m.t == 'meson'), t + l.map(m => m.t)).toBe(true); expect(Y.materiales(s, M).some(g => g.t == 'Tabiques')).toBe(true) } if (DD >= 8 && dist != 'dorm2') expect(s.dist).toBe(dist); revisa(t, M.dis, l, M.R, () => s.hm + .2);
} });
it('domos divididos: tabiques bajo la cúpula', () => { for (const DD of [6, 8, 10]) for (const muro of [0, 1.2]) for (const dist of ['bano', 'dorm', 'dorm2']) {
  const s = D.corrige(D.completa({ ...D.MODELOS.find(m => m.id == 'casa')!.s, D: DD, muro, V: 3, K: muro ? 4 : 5, dist })), M = D.modelo(s), alt = D.altoEn(M.g), t = `D ${DD} ${muro} ${dist} -> ${s.dist} `; expect(M.dis.av, t).toEqual([]); M.dis.tab.forEach(b => b.u.forEach(([u, h]) => { const k = u / b.l * .99; expect(h, t).toBeLessThanOrEqual(alt(b.x0 + (b.x1 - b.x0) * k, b.y0 + (b.y1 - b.y0) * k) + .06) })); if (DD >= 8 && dist == 'dorm') expect(s.dist, t).toBe('dorm'); const l = mD(s, M); revisa(t, M.dis, l, M.g.apotema, alt); if (s.dist != 'libre') expect(l.some(m => m.t == 'inodoro') && l.some(m => m.t == 'cama'), t + l.map(m => m.t)).toBe(true);
  const kg = M.pesos.find(p => /Tabiques/.test(p[0])); expect(!!kg).toBe(s.dist != 'libre');
} });
it('altura exacta bajo la cúpula', () => { const M = D.modelo(D.completa(D.MODELOS[0].s)), a = D.altoEn(M.g); expect(a(0, 0)).toBeCloseTo(M.H, 1); M.g.caras.filter(c => c.n[2] > .3).forEach(c => expect(a(c.c[0], c.c[1])).toBeCloseTo(c.c[2], 2)) });
