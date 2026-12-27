import { describe, expect, it } from 'vitest';
import { DEF, Estado, IGUAL, MODELOS, ampliar, comparte, completa, entera, largoAnt, materiales, modelo, pasoNuevo } from '../src/recta/modelo';
import { escena } from '../src/recta/vista3d';
import { laminas } from '../src/recta/planos';
import { casaR } from '../src/confort/casas';
const S = (x: Partial<Estado> = {}) => completa({ ...DEF, ...x }), item = (s: Estado, id: string) => materiales(s, modelo(s)).flatMap(g => g.i).find(i => i.id == id)?.c ?? 0;
const fijas = [...MODELOS.cabana, ...MODELOS.tiny].filter(m => comparte(S(m.s)));
describe('ampliar cada modelo', () => { for (const m of fijas) it(m.id, () => {
  const A = S(m.s), copia = JSON.stringify(A), N = ampliar(A), M = modelo(N), mt = materiales(N, M); expect(JSON.stringify(A)).toBe(copia);
  expect(M.av.map(a => a.t)).toEqual([]); expect(M.amp).toBe(true); expect(M.T).toBe(0); for (const k of IGUAL) expect(N[k]).toBe(A[k]);
  expect(N.vanos.filter(v => v.c == 'F' && v.t == 'puerta')).toHaveLength(1);
  // el muro común no se arma ni se compra; todo lo demás queda detrás de él
  expect(M.palos.filter(p => p.m == 'F')).toEqual([]); for (const p of M.palos) if (!/del paso/.test(p.nom)) expect(Math.min(p.p0[1], p.p1[1])).toBeGreaterThan(-.001);
  mt.forEach(g => g.i.forEach(i => { expect(Number.isFinite(i.c)).toBe(true); expect(i.nom + i.det).not.toMatch(/undefined|NaN|Infinity/) }));
  expect(mt.some(g => g.t == 'Unión con la casa que ya está')).toBe(true); expect(mt.flatMap(g => g.i).some(i => /^puerta-/.test(i.id))).toBe(false);
  for (const modo of ['terminada', 'estructura', 'dentro', 1, 5, 9] as const) for (const c of escena(N, M, modo)) for (const p of 'p' in c ? c.p : [c.a, c.b]) expect(p.every(Number.isFinite)).toBe(true);
  for (const l of laminas(N, M)) expect(l.d(400)).not.toMatch(/NaN|undefined/); expect(laminas(N, M).some(l => l.t == 'Fachada frontal')).toBe(false);
}) });
it('una casa sin ampliación no cambia', () => { const M = modelo(S()); expect(M.amp).toBe(false); expect(M.y0T).toBe(-DEF.af); expect(M.palos.some(p => p.m == 'F')).toBe(true) });
it('las dos partes suman la casa entera, sin repetir el muro común', () => {
  const A = S({ La: 0 }), N = ampliar(A), E = entera(N), a = modelo(A), n = modelo(N), e = modelo(E); expect(E.L).toBeCloseTo(A.L + N.L); expect(E.ant).toBe(null);
  expect(a.aTecho + n.aTecho).toBeCloseTo(e.aTecho); expect(a.muros.I.area + n.muros.I.area).toBeCloseTo(e.muros.I.area);
  expect(a.aPiso + n.aPiso).toBeCloseTo(e.aPiso - a.Wi * a.em); // el muro común ocupa piso
  const K = casaR(N), k = casaR(N, true), k0 = casaR(A), sup = (c: typeof K) => c.sup.reduce((s, x) => s + x.area, 0); expect(K.piso).toBeCloseTo(k0.piso + k.piso); expect(k.tipo).toBe('Ampliación'); expect(sup(K)).toBeCloseTo(sup(casaR(E))); expect([K.banos, K.dorm]).toEqual([k0.banos, k0.dorm]);
});
it('aprovecha la ventana de atrás como paso y la reutiliza en el muro nuevo', () => {
  const v = { c: 'P' as const, t: 'ventana' as const, w: 1.2, h: 1.1, z: .95, x: 3.4 }, A = S({ vanos: [...DEF.vanos, v] }), N = ampliar(A), paso = N.vanos.find(q => q.c == 'F')!; expect(paso).toMatchObject({ w: 1.2, h: 2.05, z: 0, x: 3.4, t: 'puerta' });
  expect(pasoNuevo(N, paso)).toBe(false); expect(modelo(N).palos.some(p => /del paso/.test(p.nom))).toBe(false); expect(N.otros).toEqual([{ k: 'ventana', w: 1.2, h: 1.1, n: 1 }]); expect(N.vanos.filter(q => q.c == 'P')).toEqual([v]);
  const B = ampliar(S()), M = modelo(B); expect(pasoNuevo(B, B.vanos.find(q => q.c == 'F')!)).toBe(true); expect(M.palos.filter(p => p.nom == 'Jamba del paso')).toHaveLength(2); expect(M.palos.filter(p => p.nom == 'Dintel del paso (doble)')).toHaveLength(1);
});
it('los pilotes nuevos dejan libre la base de los que ya están', () => { const N = ampliar(S()), M = modelo(N); expect(M.yp[0] - N.base / 2).toBeGreaterThanOrEqual(-.1 + DEF.base / 2 + .099) });
it('en pendiente sigue el terreno de la casa', () => { const A = S({ desn: .72, bajaA: 'P', L: 7.2, T: 1.8 }), N = ampliar(A); expect(N.hPil).toBeCloseTo(A.hPil + .72); expect(N.desn / N.L).toBeCloseTo(.08); expect(entera(N).desn).toBeCloseTo(.72 + N.desn) });
it('avisa si falta el paso, la puerta hacia afuera o si la otra parte queda corta', () => {
  const N = ampliar(S()), t = (s: Estado) => modelo(s).av.map(a => a.t).join(); expect(t({ ...N, vanos: N.vanos.filter(v => v.c != 'F') })).toMatch(/Falta el paso/);
  const B = ampliar(S({ vanos: [{ c: 'P', t: 'puerta', w: .9, h: 2.05, z: 0, x: 3.6 }, ...DEF.vanos.filter(v => v.t == 'ventana')] })); expect(t(B)).toMatch(/sin puerta hacia afuera/);
  expect(t({ ...N, vanos: N.vanos.map(v => v.c == 'F' ? { ...v, w: 3.6, x: 2.4 } : v) })).toMatch(/La casa que ya está: con el paso abierto/);
});
it('se puede ampliar otra vez', () => { const A = S(), N = ampliar(ampliar(A)), M = modelo(N); expect(N.nombre).toBe('Mi cabaña, ampliación 2'); expect(largoAnt(N)).toBeCloseTo(A.L + 3.6); expect(M.av).toEqual([]); expect(entera(N).L).toBeCloseTo(A.L + 7.2); expect(escena(N, M, 'terminada').some(c => c.ant == 2)).toBe(true); console.log(JSON.stringify(N).length, item(N, 'hd')) });
