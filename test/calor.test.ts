import { expect, it } from 'vitest';
import { AJUSTE, Amb, BATCH, DEF, EST, Est, NOM, OTR, PUCON, SPF, SOL, Sis, alero, alSol, anual, balance, calcula, circuito, enPlano, noCabe, pared, retardo, suelo } from '../src/calor/calculo';
import { corte } from '../src/calor/dibujos';
import { ficha, materiales } from '../src/calor/fichas';
import { BASE, perdidas } from '../src/confort/base';
import { transmitancia } from '../src/confort/calculo';
import { manual } from '../src/confort/casas';
const K = manual(8, 6, 2.5, [3, 3, 2, 1]), S = (x: Partial<Est> = {}): Est => ({ ...structuredClone(DEF), casa: 'M', ...x }), U = (t: 'muro' | 'techo' | 'piso') => transmitancia(BASE.A[t], t), H = perdidas(K, { muro: U('muro'), techo: U('techo'), piso: U('piso') }, 2.8, 100).reduce((a, x) => a + x[1], 0), A = (x: Partial<Amb> = {}): Amb => ({ K, H, Umuro: U('muro').U, Uven: 2.8, gven: .75, Te: 0, lat: -39.28, ...x }), TODOS = Object.keys(NOM) as Sis[];
it('sol sobre un plano', () => {
  for (const m of [0, 5, 9]) expect(enPlano(-39.28, m, PUCON.H[m], 0, 0)).toBeCloseTo(PUCON.H[m], 1); // plano horizontal: devuelve lo medido
  const n = enPlano(-39.28, 5, 1.3, 0, 90), s = enPlano(-39.28, 5, 1.3, 180, 90), o = enPlano(-39.28, 5, 1.3, 90, 90); expect(n).toBeGreaterThan(1.3); expect(n).toBeLessThan(2.6); expect(s).toBeLessThan(o); expect(o).toBeLessThan(n); expect(enPlano(-39.28, 5, 1.3, 270, 90)).toBeCloseTo(o, 3);
  expect(enPlano(39.28, 11, 1.3, 180, 90)).toBeCloseTo(n, 0); expect(enPlano(-39.28, 5, 1.3, 0, 90, { tapa: () => 90 })).toBeLessThan(n * .7); expect(enPlano(-70, 5, 0, 0, 90)).toBe(0);
});
it('alero', () => { const a = alero(-39.28, 0, 2.4)!; expect(a.p).toBeCloseTo(.75, 2); expect(a.inv).toBeLessThan(.12); expect(alero(-39.28, 90, 2.4)).toBeNull(); expect(alero(39.28, 180, 2.4)!.p).toBeCloseTo(a.p, 1); const v = enPlano(-39.28, 11, 7.6, 0, 90), c = enPlano(-39.28, 11, 7.6, 0, 90, { alero: a }); expect(c).toBeLessThan(v); expect(enPlano(-39.28, 5, 1.3, 0, 90, { alero: a })).toBeGreaterThan(enPlano(-39.28, 5, 1.3, 0, 90) * .85) });
it('Trombe: repite lo medido en Zion', () => { // 5.470 kWh en 151 días y 68,7 m² con 13 % de rendimiento son 4,05 kWh/m² al día; 12 °C de diferencia es supuesto
  const p = pared(.4, false, true), q = 5470 / .13 / 151 / 68.7; expect(q).toBeCloseTo(4.05, 1); expect((p.g * q - p.U * 24 * 12 / 1000) / q).toBeCloseTo(.13, 1); expect(AJUSTE).toBe(.6); expect(retardo('hormigon', 20)).toBe(9); expect(retardo('adobe', 20)).toBeGreaterThan(9);
  expect(pared(.15, true, false).U).toBeLessThan(pared(.15, false, false).U);
});
it('balance a mano', () => {
  const B = { H: 100, sol: Array(12).fill(0), int: 0, cm: 1000, Ti: 19, c: { ...PUCON, T: Array(12).fill(9) } }, b = balance(B); expect(b[0].falta).toBeCloseTo(100 * 24 * 31 * 10 / 1000, 6); // sin ganancias falta todo
  const g = balance({ ...B, sol: Array(12).fill(12), int: 4 }); for (const m of g) expect(m.sol + m.int + m.sis + m.falta).toBeCloseTo(m.pierde, 6); expect(g[5].falta).toBeLessThan(b[5].falta); expect(anual(balance({ ...B, sol: Array(12).fill(12) }, [{ dH: 0, g: Array(12).fill(0), cm: 3000 }]))).toBeLessThan(anual(balance({ ...B, sol: Array(12).fill(12) }))); expect(balance({ ...B, Ti: 9 })[0].falta).toBe(0);
});
it('Pucón: en junio el Trombe rinde menos que la ventana y el colector nunca resta', () => { const r = calcula(S(), A()); expect(r.peor).toBeGreaterThan(4); expect(r.peor).toBeLessThan(8); expect(r.aho.trombe.peor).toBeLessThan(r.ahoV.peor); expect(r.aho.aire.peor).toBeGreaterThan(0); expect(r.aho.aire.ano).toBeGreaterThan(0); expect(calcula(S({ vid: 'simple' }), A()).aho.trombe.ano).toBeLessThan(r.aho.trombe.ano); expect(r.muro!.az).toBe(0); expect(calcula(S({ frente: 90 }), A()).muro!.az).toBe(0); expect(calcula(S({ hace: ['aire'] }), A()).bS[5].falta).toBeCloseTo(r.b[5].falta - (r.b[5].falta - balance(r.B, [r.ef.aire])[5].falta), 6) });
it('medidas', () => {
  const d = calcula(S({ e: 30 }), A()).dim; expect(d.trombe.pm2).toBeCloseTo(720); expect(d.trombe.l * d.trombe.h).toBeCloseTo(6); expect(d.aire.p).toBeCloseTo(.14, 2); expect(d.aire.rej * 2).toBeCloseTo(d.aire.w * d.aire.p); expect(d.agua.kg).toBe(d.agua.n * 217);
  const c = d.campana, q = BATCH.find(x => x[0] / 1000 == c.D)!, w = c.w - .23, p = c.p - .23, h = c.h - .12; expect(2 * (w + p) * h + w * p).toBeGreaterThan(q[3] - .1); expect(2 * (w + p) * h + w * p).toBeLessThan(q[3] + .15); expect(c.an / c.D).toBeCloseTo(1.447, 2); expect(c.to).toBeLessThan(c.h + .2); // la torre cabe
});
it('la torre cabe bajo la tapa de la campana en todas las potencias', () => { for (const x of [.5, 1, 2, 3, 4.5]) { const r = calcula(S(), A({ H: H * x })); expect(r.dim.campana.h - .12 - r.dim.campana.to, String(x)).toBeGreaterThan(.15) } });
it('dónde se puede', () => { expect(noCabe('trombe', { tipo: 'Yurta', apoyo: 'ventilado' })).toMatch(/recto/); expect(noCabe('agua', { tipo: 'Yurta', apoyo: 'ventilado' })).toBe(''); expect(noCabe('rusa', { tipo: 'Casa en el árbol', apoyo: 'ventilado' })).toMatch(/peso/); expect(noCabe('aire', { tipo: 'Tiny house con ruedas', apoyo: 'ventilado' })).toBe(''); expect(noCabe('trombe', { tipo: 'Container', apoyo: 'terreno' })).toMatch(/acero/) });
it('fichas, dibujos y compras completos', () => {
  for (const mat of ['hormigon', 'ladrillo', 'adobe', 'piedra']) for (const H1 of [40, H, H * 6]) { const s = S({ mat, hace: TODOS }), r = calcula(s, A({ H: H1, K: { ...K, apoyo: 'terreno' } })); for (const k of TODOS) { const t = JSON.stringify(ficha(k, s, r)) + corte(k, r, 300); expect(t, k).not.toMatch(/NaN|undefined|Infinity/); expect(ficha(k, s, r).ojo.length).toBeLessThanOrEqual(4) } const M = materiales(s, r); expect(M).toHaveLength(Object.keys(SOL).length + Object.keys(EST).length + Object.keys(OTR).length); const ids = M.flatMap(g => g.i.map(x => x.id)); expect(new Set(ids).size).toBe(ids.length); for (const x of M.flatMap(g => g.i)) expect(x.c, x.nom).toBeGreaterThan(0) }
  expect(materiales(S(), calcula(S(), A()))).toHaveLength(0);
});
it('los números del dibujo son los de su leyenda', () => { const s = S(), r = calcula(s, A()); for (const k of TODOS) { const v = [...corte(k, r, 300).matchAll(/font-weight="700"[^>]*>(\d+)</g)].map(x => +x[1]).sort((a, b) => a - b); expect(v, k).toEqual(ficha(k, s, r).ley.map((_, i) => i + 1)) } });
it('suelo: más hondo, más parejo y más atrasado', () => {
  const T = PUCON.T, M = T.reduce((a, x) => a + x, 0) / 12, am = (z: number) => { const v = T.map((_, m) => suelo(T, z, m)); return Math.max(...v) - Math.min(...v) }; expect(am(0)).toBeCloseTo(Math.max(...T) - Math.min(...T), -.5); expect(am(2)).toBeLessThan(am(1)); expect(am(20)).toBeLessThan(.01); expect(suelo(T, 20, 3)).toBeCloseTo(M, 2); expect(suelo(T, 2, 6)).toBeGreaterThan(T[6]);
});
it('agua, aire y tierra', () => {
  const r = calcula(S({ hace: ['tubos'] }), A()), d = r.dim; expect(r.bS[r.peor].falta).toBeLessThan(r.b[r.peor].falta); expect(r.aho.tubos.peor / r.b[r.peor].falta).toBeLessThan(.12); // ayuda poco, y se dice
  expect(d.tubos.sale).toBeGreaterThan(d.tubos.ta); expect(d.tubos.sale).toBeLessThan(d.tubos.tg); expect(calcula(S({ tl: 60 }), A()).dim.tubos.ef).toBeGreaterThan(d.tubos.ef); // medido en Vermont: 27 m, de -20 a 4 °C
  expect(d.serp.E).toBeCloseTo(80 * 1.163 * (55 - d.serp.Tf) / 1000, 6); expect(d.serp.est).toBeGreaterThanOrEqual(300);
  expect(8.92 * (d.losa.ts - 19) ** 1.1).toBeCloseTo(d.losa.q, 4); expect(d.losa.tubo / d.losa.n).toBeLessThanOrEqual(circuito(d.losa.q)); expect(calcula(S(), A({ H: H * 4 })).dim.losa.ok).toBe(0); expect(calcula(S({ hace: ['losa'] }), A({ H: H * 4 })).sis).toEqual(['losa']);
  expect(d.geo.area * 25).toBeCloseTo(r.kWp * 1000 * (1 - 1 / SPF.geo), 4); expect(calcula(S({ tie: 'seca' }), A()).dim.geo.area).toBeCloseTo(d.geo.area * 2.5, 4); expect(d.geo.ano).toBeLessThan(d.bomba.ano);
  expect(noCabe('geo', { tipo: 'Tiny house con ruedas', apoyo: 'ventilado' })).toMatch(/mueve/); expect(noCabe('serp', { tipo: 'Casa en el árbol', apoyo: 'ventilado' })).toMatch(/pesa/); expect(noCabe('bomba', { tipo: 'Tiny house con ruedas', apoyo: 'ventilado' })).toBe('');
});
it('casa redonda y hemisferio norte', () => { const D = { ...K, tipo: 'Domo', sup: K.sup.map(x => ({ ...x, inc: 75 })) }; expect(alSol(D, -39, 0)).toBeNull(); expect(anual(calcula(S(), A({ K: D })).b)).toBeGreaterThan(0); expect([0, 11]).toContain(calcula(S(), A({ lat: 42 })).peor) });
