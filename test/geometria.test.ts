import { describe, expect, it } from 'vitest';
import { malla, seccion } from '../src/domo/geometria';
import { resuelve, usoBarra } from '../src/domo/estructura';
import { planchasTri, porPlancha, repartir, tramos } from '../src/comun/cortes';

const cuenta = (v: number, K: number) => { const m = malla(v, K, 6, 0, .01, .01); return [m.nodos.length, m.barras.length, m.caras.length, m.base.length] };
describe('malla geodésica', () => {
  it('cantidades conocidas de nodos, barras y triángulos', () => {
    expect(cuenta(2, 3)).toEqual([26, 65, 40, 10]);
    expect(cuenta(3, 4)).toEqual([46, 120, 75, 15]);
    expect(cuenta(3, 5)).toEqual([61, 165, 105, 15]);
    expect(cuenta(4, 6)).toEqual([91, 250, 160, 20]);
  });
  it('factores de cuerda publicados', () => {
    const fac = (v: number, K: number) => { const m = malla(v, K, 2, 0, .01, .01); return m.barras.filter(b => !m.nodos[b.a].base && !m.nodos[b.b].base).map(b => b.l / m.R) };
    const tiene = (a: number[], x: number) => expect(Math.min(...a.map(y => Math.abs(y - x)))).toBeLessThan(2e-5);
    [.54653, .61803].forEach(x => tiene(fac(2, 3), x));
    [.34862, .40355, .41241].forEach(x => tiene(fac(3, 5), x));
    [.25318, .29453, .29524, .29859, .31287, .32492].forEach(x => tiene(fac(4, 6), x));
    const m = malla(2, 3, 6, 0, .01, .01); expect(m.tb.map(t => t.n)).toEqual([30, 35]);
  });
  it('base plana, diámetro pedido y volumen bajo la semiesfera', () => {
    for (const [v, K] of [[2, 3], [3, 4], [3, 5], [4, 5], [4, 6], [4, 7]]) {
      const m = malla(v, K, 7, 1, .9, 2);
      m.base.forEach(i => { expect(m.nodos[i].p[2]).toBeCloseTo(1, 9); expect(Math.hypot(m.nodos[i].p[0], m.nodos[i].p[1])).toBeCloseTo(3.5, 9) });
      m.nodos.forEach(n => expect(Math.hypot(n.p[0], n.p[1], n.p[2] - m.zc)).toBeCloseTo(m.R, 9));
      const h = m.H - 1, casq = Math.PI * h * h * (3 * m.R - h) / 3; expect(m.vol / casq).toBeGreaterThan(.8); expect(m.vol).toBeLessThan(casq);
      expect(seccion(m, 1.0001).area).toBeCloseTo(m.aBase, 1);
      expect(m.nodos.length - m.barras.length + m.caras.length).toBe(1); // Euler, superficie abierta
    }
  });
});
describe('estructura', () => {
  it('las reacciones equilibran la carga y cada nudo queda en equilibrio', () => {
    for (const [v, K] of [[2, 3], [3, 4], [3, 5], [4, 7]]) {
      const m = malla(v, K, 6, 0, .9, 2), F = new Float64Array(m.nodos.length * 3); m.nodos.forEach((_, i) => { F[3 * i] = .3 * Math.sin(i); F[3 * i + 2] = -1 - .2 * Math.cos(i) });
      const [r] = resuelve(m, [F]); for (const x of [0, 1, 2]) { let t = 0; m.nodos.forEach((n, i) => { t += F[3 * i + x]; if (n.base) t += r.reac[i][x]; else expect(Math.abs(r.reac[i][x])).toBeLessThan(1e-9) }); expect(Math.abs(t)).toBeLessThan(1e-9) }
    }
  });
  it('capacidad de un tubo: pandeo de Euler en barra esbelta', () => {
    const s = { tubo: true, d: 25.4, e: 1.5, b: 0, h: 0, Fy: 230, E: 200000, fb: 0, fc: 0, arriostra: false };
    const I = Math.PI / 64 * (25.4 ** 4 - 22.4 ** 4), P = .877 * Math.PI ** 2 * 200000 * I / 2000 ** 2 / 1.67 / 1000;
    expect(usoBarra(s, 2, -P, 0)).toBeCloseTo(1, 6); expect(usoBarra(s, 2, P, 0)).toBeLessThan(.5);
  });
});
describe('cortes', () => {
  it('triángulos por plancha', () => {
    expect(porPlancha(1.22, Math.hypot(1.22, 2.44), 2.44)).toBe(2); // media plancha
    expect(porPlancha(1.22, 1.22, 1.22)).toBe(3);
    expect(planchasTri(1.22, 1.22, 1.22).partes).toBe(1);
    const g = planchasTri(1.85, 1.64, 1.64); expect(g.partes).toBe(2); expect(g.planchas).toBeGreaterThan(.5 * 1.85 * 1.35 / 2.977);
  });
  it('reparte sin perder piezas ni pasarse del largo', () => {
    const ps = Array.from({ length: 30 }, (_, i) => ({ l: .8 + (i % 5) * .2, nom: '' })), c = repartir(ps, [3.2, 4]);
    expect(c.bs.flatMap(b => b.ps).length).toBe(30); c.bs.forEach(b => expect(b.uso).toBeLessThanOrEqual(b.cap + 1e-6));
    expect(tramos(7, 3.2, 1.75).reduce((a, b) => a + b)).toBeCloseTo(7);
  });
});
