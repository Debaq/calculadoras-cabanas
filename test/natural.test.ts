import { describe, expect, it } from 'vitest';
import { NAT, VUELA, ZOC, natural } from '../src/comun/natural';
import { uLat } from '../src/comun/lateral';
import { DEF, Estado, MODELOS, VIVO, completa, corrige, materiales, modelo } from '../src/recta/modelo';
import { escena } from '../src/recta/vista3d';
import { laminas } from '../src/recta/planos';
import { capasDe } from '../src/confort/base';
import { casaR } from '../src/confort/casas';
import { DEF as OB, base, deCasa } from '../src/obra/datos';
import { programa, tareas } from '../src/obra/calculo';
import { refe } from '../src/elige/precios';
import { ficha, MATER } from '../src/faena/pasos';
import { cuidados, DEF as RAS } from '../src/cuidado/calculo';
const S = (x: Partial<Estado>) => completa({ ...DEF, ...x }), arma = (k: string, x: Partial<Estado> = {}) => corrige(S({ ext: k, eNat: NAT[k].e[0], ...x })), errs = (s: Estado) => modelo(s).av.filter(a => a.n == 'error');
it('volumen y caras cierran con una cuenta a mano', () => {
  const N = natural('adobe', .3, 4, 6, 2.3, [{ w: 1, h: 2, z: 0 }, { w: 1, h: 1, z: 1 }]); // línea media 21,2 m
  expect(N.vol).toBeCloseTo((21.2 * 2 - 1.7 - 1) * .3, 6); expect(N.zoc).toBeCloseTo((21.2 - 1) * .3 * ZOC, 6); expect(N.tapa).toBeCloseTo(20 * 2.3 - 3, 6); expect(N.kg).toBeCloseTo(N.vol * 1700 + N.ext * .02 * 1700, 6);
});
describe('corregir', () => {
  for (const k in NAT) for (const techo of ['una', 'dos']) for (const apoyo of ['pilotes', 'losa']) it(`${k} ${techo} ${apoyo}`, () => {
    const s = arma(k, techo == 'una' ? { ...MODELOS.cabana[0].s, apoyo, disp: { ...DEF.disp, '2x8': [3.2, 4, 4.8, 5.4] } } : { techo, apoyo, pend: 25 }), M = modelo(s); expect(errs(s)).toEqual([]); expect(s.apoyo).toBe('losa'); expect(M.nat!.k).toBe(k); expect(Math.min(s.al, s.af)).toBeGreaterThanOrEqual(M.nat!.e + VUELA - 1e-6);
    expect(Math.max(...M.rev.map(r => r.u), uLat(M.lat))).toBeLessThanOrEqual(1); expect(M.av.map(a => a.t)).toEqual([]); expect(M.nat!.h).toBeLessThanOrEqual(M.bajo(s.W / 2 + M.nat!.e) + 1e-9);
  });
  it('en ruedas, troncos y árbol vuelve a tabla', () => { for (const m of [MODELOS.tiny[0], MODELOS.troncos[0], MODELOS.arbol[0], MODELOS.palafito[0]]) { const s = S({ ...m.s, ext: 'adobe' }); expect(errs(s).length).toBeGreaterThan(0); expect(modelo(s).nat).toBe(null); const c = corrige(s); expect(c.ext).toBe('madera'); expect(errs(c)).toEqual([]) } });
  it('el techo vivo queda con poca pendiente y su peso entra en las vigas', () => { const s = S({ cub: 'vivo', pend: 40 }), c = corrige(s), M = modelo(c); expect(c.pend).toBeLessThanOrEqual(VIVO); expect(M.av.map(a => a.t)).toEqual([]); expect(modelo(S({ cub: 'vivo', pend: 15 })).gT).toBeGreaterThan(modelo(S({ cub: 'metal', pend: 15 })).gT + 1) });
});
it('la tierra pesa en el sismo y ensancha el borde de la losa', () => {
  const a = modelo(S({ apoyo: 'losa', al: .75, af: .75 })), b = modelo(S({ apoyo: 'losa', al: .75, af: .75, ext: 'adobe', eNat: .3 })); expect(uLat(b.lat, /^Muros/)).toBeGreaterThan(uLat(a.lat, /^Muros/) * 1.5); expect(uLat(b.lat, /^Muro grueso/)).toBeGreaterThan(0); expect(uLat(a.lat, /^Muro grueso/)).toBe(0); expect(b.res.casa - a.res.casa).toBeCloseTo(b.nat!.kg, -1); expect(b.lo!.an).toBeGreaterThanOrEqual(.6); expect(b.lo!.vol).toBeGreaterThan(a.lo!.vol + b.nat!.zoc);
});
it('compras, dibujos y pasos sin huecos', () => {
  for (const k in NAT) { const s = arma(k, { cub: 'vivo', pend: 15 }), M = modelo(s), mt = materiales(s, M), it = mt.flatMap(g => g.i); expect(it.filter(i => !refe(i)).map(i => i.nom)).toEqual([]); expect(it.every(i => i.c > 0 && Number.isFinite(i.c))).toBe(true); expect(new Set(it.map(i => i.id)).size).toBe(it.length); expect(new Set(it.map(i => i.nom + i.u)).size).toBe(it.length);
    expect(mt.find(g => g.t == 'Muro grueso')!.i.length).toBeGreaterThan(3); expect(it.find(i => i.id == 'sid')!.c).toBeLessThan(M.aMuros * .5); const gr = laminas(s, M).map(l => l.d(500)).join(''); expect(gr).not.toMatch(/NaN|undefined|Infinity/); expect(escena(s, M, 'terminada').flatMap((c: any) => (c.p ?? [c.a, c.b]).flat()).every(Number.isFinite)).toBe(true) }
});
it('las aberturas quedan a la vista en el muro grueso', () => { // ninguna cara de afuera tapa el centro de una ventana
  const s = arma('fardo'), M = modelo(s), y = -M.nat!.e, cs = escena(s, M, 'terminada').filter((c: any) => c.ni == 2.1 && c.p?.every((p: number[]) => Math.abs(p[1] - y) < 1e-6)) as any[]; expect(cs.length).toBeGreaterThan(4);
  expect(escena(s, M, 'terminada').filter((c: any) => c.ni == 2.08).every((c: any) => c.fuera?.length == 2)).toBe(true);
  s.vanos.filter(v => v.c == 'F').forEach(v => { const x = v.x - s.W / 2, z = Math.min(v.z + v.h / 2, M.nat!.h - .1); expect(cs.some(c => { const X = c.p.map((p: number[]) => p[0]), Z = c.p.map((p: number[]) => p[2]); return x > Math.min(...X) && x < Math.max(...X) && z > Math.min(...Z) && z < Math.max(...Z) })).toBe(false) });
});
it('llega a confort, obra, faena y cuidado', () => {
  const s = arma('fardo', { cub: 'vivo', pend: 15 }), K = casaR(s), C = capasDe('R', K); expect(C.muro.capas.slice(-2)).toMatchObject([{ m: 'paja', e: 450 }, { m: 'barro', e: 35 }]); expect(C.muro.capas.some(c => c.m == 'ventil')).toBe(false); expect(C.techo.capas.at(-1)!.m).toBe('sustrato'); expect(capasDe('R', casaR(S({}))).techo.capas.at(-1)!.m).toBe('acero');
  const D = deCasa('R', K, base('R', s)), T = tareas(D), P = programa(OB, D).T, fin = (i: string) => P.find(t => t.id == i)!; expect(fin('nat').a).toBeGreaterThanOrEqual(fin('van').b); expect(fin('ext').a).toBeGreaterThanOrEqual(fin('nat').b); const n = T.find(t => t.id == 'nat')!; expect(n.q).toBeCloseTo(modelo(s).nat!.ext, 6); expect(T.find(t => t.id == 'ext')!.q).toBeLessThan(D.muro * .5); expect(T.find(t => t.id == 'pint')!.dep).toContain('nat'); expect(ficha('nat', D).p.length).toBeGreaterThan(3); expect(MATER.nat.test('Muro grueso|Adobe')).toBe(true);
  const ad = arma('adobe'); expect(base('R', ad).kg!).toBeCloseTo(modelo(ad).res.casa - modelo(ad).nat!.kg, 6); expect(tareas(deCasa('R', casaR(S({})), base('R', S({})))).some(t => t.id == 'nat')).toBe(false);
  const q = cuidados({ ...RAS, techo: 'vivo', ext: 'tierra' }).map(c => c.id); expect(q).toEqual(expect.arrayContaining(['vde', 'vsa', 'vri', 'tie', 'tib'])); expect(new Set(q).size).toBe(q.length);
});
it('una casa guardada antes sigue igual', () => { const v: any = { ...DEF }; delete v.eNat; expect(completa(v).eNat).toBe(.3); expect(modelo(completa(v)).nat).toBe(null) });
