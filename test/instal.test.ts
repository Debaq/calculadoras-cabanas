import { expect, it } from 'vitest';
import { DEF, Est, Obra, PERM, cableTur, calcula, circuito, eolica, hidro, materiales, qmp, roce, vel } from '../src/instal/calculo';
const K: Obra = { piso: 36, alto: 4, dorm: 1, banos: 1, inc: 35, redondo: false, calor: 3200, ano: 5000, lat: -39.3 }, c = (o: Partial<Est> = {}, k: Partial<Obra> = {}) => calcula({ ...structuredClone(DEF), ...o }, { ...K, ...k });
it('gasto máximo probable del RIDAA', () => { expect(qmp(100)).toBeCloseTo(41.55, 1); expect(qmp(0)).toBe(0); const D = c(); expect(D.QI).toBe(10 + 8 + 10 + 12 + 15 + 20); expect(D.ueh).toBe(3 + 1 + 2 + 3 + 3) });
it('velocidad y roce a mano', () => { expect(vel(30, 20.4)).toBeCloseTo(.0005 / (Math.PI * .0102 ** 2), 6); expect(roce(30, 20.4)).toBeCloseTo(.1319, 2) });
it('tubos: respetan velocidad y presión, o avisan', () => { for (const ab of ['red', 'bomba', 'altura']) for (const lext of [5, 60, 300]) for (const pres of [8, 14, 30]) { const D = c({ ab, lext, pres, cae: pres }); expect(vel(D.Q, D.dExt[1])).toBeLessThanOrEqual(2.5); expect(vel(D.Q, D.dInt[1])).toBeLessThanOrEqual(2); expect(D.final >= D.min - 1e-9 || D.av.some(a => /presión/.test(a.t))).toBe(true) } });
it('desagüe del DS 236', () => {
  const D = c({ pers: 4 }); expect(D.fosa).toBe(2000); expect(D.fosa).toBeGreaterThanOrEqual(4 * 150 + 400); PERM.forEach(p => { const m = c({ pers: 4, perm: p[0] }).dren / 4; expect(m).toBeGreaterThanOrEqual(5); expect(m).toBeLessThanOrEqual(25) });
  const p = c({ pers: 10, des: 'pozo', perm: '0', dPozo: .8 }); expect(p.aAbs).toBeCloseTo(3); expect(p.hAbs).toBeGreaterThanOrEqual(1.5); expect(Math.PI * .8 * p.hAbs).toBeGreaterThanOrEqual(3 - 1e-9); expect(c({ des: 'pozo', perm: '3' }).av.length).toBe(1); expect(c({ pozo: 15 }).av[0].n).toBe('error'); expect(c({ pozo: 25 }).av.length).toBe(0);
  const s = c({ des: 'seco' }); expect(s.fosa).toBe(0); expect(s.arts.some(a => a.k == 'ino')).toBe(false);
});
it('circuitos del RIC 10 y demanda del RIC 03', () => {
  for (const piso of [15, 36, 90]) for (const ac of ['calefon', 'termo']) for (const enci of [0, 1]) { const S = { ...structuredClone(DEF), ac }; S.eq.enci[0] = enci; const D = calcula(S, { ...K, piso }); expect(D.circ.length).toBeGreaterThanOrEqual(piso < 30 ? 2 : 3); D.circ.forEach(x => { expect(x.aut).toBeGreaterThanOrEqual(x.i); expect(({ 1.5: 14, 2.5: 18, 4: 28, 6: 36, 10: 50, 16: 68 } as any)[x.s]).toBeGreaterThanOrEqual(x.aut) }); expect(D.gen).toBeGreaterThanOrEqual(25); expect(D.sA).toBeGreaterThanOrEqual(4); expect(D.cai).toBeLessThanOrEqual(.03); expect(D.circ.find(x => /^Cocina/.test(x.n))!.aut).toBeGreaterThanOrEqual(16) }
  const x = circuito('a', 3000); expect(2 * .018 * x.lmax * x.aut / x.s / 220).toBeCloseTo(.02);
});
it('solar cubre el consumo del peor mes', () => { for (const lat of [-20, -33, -45]) for (const nub of [30, 60]) { const D = c({ src: 'solar', nub }, { lat }); expect(D.wp * D.hsp * .7).toBeGreaterThanOrEqual(D.Wh); expect(D.bat * 1000 * .8 * .92).toBeGreaterThanOrEqual(D.Wh * 2 - 1e-6) } });
it('cañón: 60 cm sobre lo más alto, 4 m de tiro y avisos', () => {
  for (const alto of [2.6, 4, 6]) for (const dcum of [0, 1]) { const D = c({ dcum }, { alto }); expect(D.gorro).toBeGreaterThanOrEqual(alto + .6 - 1e-9); expect(D.largo).toBeGreaterThanOrEqual(4 - 1e-9); expect(D.sobre).toBeGreaterThanOrEqual(.6 - 1e-9) }
  expect(c({ dlat: .2 }).av[0].n).toBe('error'); expect(c({ kwe: 3 }).av.some(a => /más grande/.test(a.t))).toBe(true); expect(c({ kwe: 12 }).av.some(a => /ahogada/.test(a.t))).toBe(true); expect(c().av).toEqual([]);
});
it('compras: cantidades válidas y sin identificadores repetidos', () => { for (const ab of ['red', 'bomba', 'altura']) for (const des of ['red', 'dren', 'pozo', 'seco']) for (const src of ['red', 'solar']) for (const est of ['lena', 'pellet', 'no']) for (const ac of ['calefon', 'termo', 'no']) { const S = { ...structuredClone(DEF), ab, des, src, est, ac, perm: '0' }, D = calcula(S, K), i = materiales(S, K, D).flatMap(g => g.i); expect(new Set(i.map(x => x.id)).size).toBe(i.length); expect(new Set(i.map(x => x.nom + x.u)).size).toBe(i.length); i.forEach(x => { expect(x.c > 0 && isFinite(x.c)).toBe(true); expect(x.nom + x.det).not.toMatch(/NaN|undefined/) }) } });
it('turbina de agua y de viento a mano', () => {
  const h = hidro(3, 12, 80); expect(h.w).toBeCloseTo(9.81 * 3 * (12 - 80 * roce(180, h.t[1])) * .5, 6); expect(h.hf).toBeLessThanOrEqual(1.2); const w = eolica(5, 10, 2); expect(w.w).toBeCloseTo(.5 * 1.225 * Math.PI * 1.91 * 125 * .2, 6); expect(eolica(12, 30, 2).w).toBeLessThanOrEqual(.4 * w.nom + 1e-9);
  const k = cableTur(300, 20, 24); expect(2 * .018 * 20 * 300 / k.v / k.s / k.v).toBeLessThanOrEqual(.05); expect(cableTur(1500, 300, 48).v).toBe(220);
});
it('fuentes propias combinadas', () => {
  for (const fsol of ['si', 'no']) for (const fhid of ['si', 'no']) for (const feol of ['si', 'no']) for (const fgen of ['si', 'no']) { const o = { src: 'solar', fsol, fhid, feol, fgen }, D = c(o), i = materiales({ ...structuredClone(DEF), ...o }, K, D).flatMap(g => g.i), id = i.map(x => x.id);
    expect(D.ePan + D.eHid + D.eEol + D.falta).toBeGreaterThanOrEqual(D.Wh - 1e-6); if (fsol == 'si') expect(D.falta).toBe(0); else if (D.falta > 1) expect(D.av.some(a => a.p == 'luz')).toBe(true); expect(new Set(id).size).toBe(id.length); i.forEach(x => { expect(Number.isFinite(x.c)).toBe(true); expect(x.nom + x.det).not.toMatch(/undefined|NaN|Infinity/) });
    expect(id.includes('in-tur')).toBe(fhid == 'si'); expect(id.includes('in-aer')).toBe(feol == 'si'); expect(id.includes('in-gru')).toBe(fgen == 'si') }
  expect(c({ src: 'solar', feol: 'si' }).npan).toBeLessThanOrEqual(c({ src: 'solar' }).npan); expect(c({ src: 'red', fhid: 'si' }).hid).toBeNull();
});
it('fosa y energía compartidas con otras casas', () => {
  const j = c({ pers: 2, pmas: 4 }), sola = c({ pers: 6 }); expect(j.fosa).toBe(sola.fosa); expect(j.dren).toBe(sola.dren); expect(j.Qd).toBe(c({ pers: 2 }).Qd); expect(j.dExt).toEqual(c({ pers: 2 }).dExt);
  const s = c({ src: 'solar' }), d = c({ src: 'solar', wmas: s.Wh, dmas: s.dem }); expect(d.Wh).toBe(s.Wh); expect(d.wp * d.hsp * .7).toBeGreaterThanOrEqual(2 * s.Wh); expect(d.bat).toBeCloseTo(2 * s.bat, 0); expect(d.inv).toBeGreaterThan(s.inv); expect(d.gen).toBe(s.gen);
  const o = { src: 'solar', pmas: 2, wmas: 3000, cfos: 'no', cene: 'no' }, id = materiales({ ...structuredClone(DEF), ...o }, K, c(o)).flatMap(g => g.i).map(x => x.id); for (const x of ['in-fos', 'in-dre', 'in-gra', 'in-geo', 'in-pan', 'in-bat', 'in-inv']) expect(id).not.toContain(x); expect(id).toContain('in-ali'); expect(id).toContain('in-col');
});
it('estanque y bomba compartidos con otras casas', () => {
  const s = c({ ab: 'bomba' }), j = c({ ab: 'bomba', amas: s.Qd, qmas: s.QI, hmas: s.Hb }); expect(j.QdT).toBe(2 * s.Qd); expect(j.est).toBeGreaterThanOrEqual(2 * s.Qd * DEF.dias); expect(j.QB).toBeCloseTo(qmp(2 * s.QI)); expect(j.Hb).toBeCloseTo(s.Hb); expect(j.wb).toBeGreaterThanOrEqual(s.wb); expect(j.Q).toBe(s.Q); expect(j.dExt).toEqual(s.dExt);
  expect(c({ ab: 'bomba', hmas: 60 }).Hb).toBe(60); expect(c({ ab: 'altura', cae: 30, amas: 3000 }).est).toBeGreaterThanOrEqual((s.Qd + 3000) * DEF.dias); expect(c({ ab: 'red', amas: 3000, qmas: 90, hmas: 40 })).toEqual(c({ ab: 'red' }));
  const o = { ab: 'bomba', amas: 300, qmas: 60, hmas: 20, cagu: 'no' }, D = c(o), id = materiales({ ...structuredClone(DEF), ...o }, K, D).flatMap(g => g.i).map(x => x.id); for (const x of ['in-est', 'in-bom', 'in-fil']) expect(id).not.toContain(x); expect(id).toContain('in-pe'); expect(D.eq.some(x => x.k == 'bomba')).toBe(false); expect(s.eq.some(x => x.k == 'bomba')).toBe(true);
});
