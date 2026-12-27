import { describe, expect, it } from 'vitest';
import { aparta, conPropias, propias, sanaOtros, sanaStock } from '../src/comun/tengo';
import { suma } from '../src/comun/util';
import { CASAS9, K, arma } from '../src/elige/casas';
import { ALCANZA, Est, busca, calza, casas, madera, sana, una } from '../src/tengo/calculo';
import * as R from '../src/recta/modelo';
const E = (x: Partial<Est>): Est => sana({ ...x }), MONTON = E({ mad: [{ s: '2x4', l: 3.2, n: 150 }, { s: '2x6', l: 4, n: 70 }, { s: '2x8', l: 4.8, n: 40 }], otros: [{ k: 'ventana', w: 1.4, h: 1, n: 2 }, { k: 'puerta', w: .8, h: 2, n: 1 }, { k: 't11', w: 1, h: 1, n: 12 }] });
const usadas = (M: any) => suma(Object.values(M.compra) as any[], c => c.bs.filter((b: any) => b.own).length);
describe('piezas propias', () => {
  it('aparta la más corta que alcanza, o ninguna', () => { const a = propias([{ s: '2x4', l: 4, n: 2 }, { s: '2x4', l: 3, n: 1 }])['2x4']; expect(a).toEqual([3, 4, 4]); expect(aparta(a, 3.5, 3)).toBe(false); expect(aparta(a, 3.5, 1)).toBe(true); expect(a).toEqual([3, 4]) });
  it('limpia lo que viene dañado', () => { expect(sanaStock([{ s: '2x4', l: 99, n: -3 }, { s: 'constructor', l: 1, n: 1 }, null], s => s == '2x4')).toEqual([{ s: '2x4', l: 15, n: 0 }]); expect(sanaOtros([{ k: 'toString' }, { k: 't11', n: 2.4 }])).toEqual([{ k: 't11', w: 1, h: 1, n: 2 }]); expect(sana('x').mad).toEqual([]) });
  it('aberturas y tableros: lo comprado más lo propio suma lo de antes', () => { const g = [{ t: 'a', i: [{ id: 'ventana-1.4-1', nom: 'Ventana', c: 3, u: 'un', det: '' }, { id: 'osbt', nom: 'Tablero estructural 11 mm, techo', c: 5, u: 'un', det: '' }] }], r = conPropias(g, null, [{ k: 'ventana', w: 1.4, h: 1, n: 2 }, { k: 't11', w: 1, h: 1, n: 9 }]); expect(r[0].i).toMatchObject([{ id: 'ventana-1.4-1', c: 1 }]); expect(r[1].i.map(x => x.c)).toEqual([2, 5]); expect(r[1].i.every(x => x.own)).toBe(true) });
});
describe('cada casa', () => {
  for (const k of ['R', 'T', 'A', 'Y', 'D', 'K'] as K[]) it(`${k}: descuenta, no usa más de lo que hay y no cambia la casa`, () => {
    const s = CASAS9[k].mods[0].s, st = [{ s: '2x4', l: 3.2, n: 20 }, { s: '2x6', l: 4, n: 5 }, { s: 'T38.1-1.5', l: 6, n: 4 }], a = arma(k, s), b = arma(k, { ...a.S, stock: st }, false); expect(arma(k, a.S, false).M.piezas.length).toBe(b.M.piezas.length); const n = usadas(b.M); expect(n).toBeGreaterThan(0); expect(n).toBeLessThanOrEqual(29);
    for (const c in b.M.compra) expect(b.M.compra[c].util).toBeCloseTo(a.M.compra[c].util, 6); const ya = b.mat.find(g => g.t == 'Ya lo tienes')?.i ?? b.mat.flatMap(g => g.i).filter(x => x.own); expect(suma(ya, x => x.c)).toBe(n); const id = b.mat.flatMap(g => g.i.map(i => i.id)); expect(new Set(id).size).toBe(id.length);
    for (const q of Object.values(b.M.compra) as any[]) for (const t of q.bs) expect(t.uso).toBeLessThanOrEqual(t.cap + 1e-6);
  });
  it('una viga larga propia evita el aviso de largo', () => { const s = R.completa({ ...R.DEF, techo: 'una', pend: 10, W: 5, secTecho: '2x8' }), av = (q: any) => R.modelo(q).av.some(a => /largo máximo/.test(a.t)); expect(av(s)).toBe(true); expect(av({ ...s, stock: [{ s: '2x8', l: 6, n: 40 }] })).toBe(false); expect(av({ ...s, stock: [{ s: '2x8', l: 6, n: 2 }] })).toBe(true) });
  it('un proyecto sin inventario sigue igual', () => { for (const k of ['R', 'A', 'Y', 'D'] as K[]) { const a = arma(k, CASAS9[k].mods[0].s); expect(usadas(a.M)).toBe(0); expect(a.mat.some(g => g.t == 'Ya lo tienes')).toBe(false) } });
});
describe('propuestas', () => {
  it('calza cada abertura una sola vez y respeta el borde de arriba', () => { const v = [{ t: 'ventana', w: 1.5, h: 1.2, z: .9 }, { t: 'ventana', w: .5, h: .5, z: 1.5 }, { t: 'puerta', w: .9, h: 2.05, z: 0 }]; calza(v, MONTON.otros); expect(v[0]).toEqual({ t: 'ventana', w: 1.4, h: 1, z: 1.1 }); expect(v[1].w).toBe(.5); expect(v[2]).toEqual({ t: 'puerta', w: .8, h: 2, z: 0 }) });
  for (const k of ['R', 'A', 'T', 'Y', 'D'] as K[]) it(`${k}: propone algo sano`, () => {
    const p = busca(k, MONTON)!; expect(p).not.toBeNull(); expect(arma(k, p.S, false).mal).toBe(0); expect(p.mlP).toBeLessThanOrEqual(p.ml + 1e-6); expect(p.parte).toBeGreaterThan(0); expect(p.parte).toBeLessThan(1); for (const x of p.sobra) expect(x.n).toBeLessThanOrEqual(MONTON.mad.find(m => m.s == x.s)!.n);
    const t = una(k, MONTON, p.piso), base = una(k, { ...MONTON, mad: [], otros: [] }, p.piso)!; expect(t!.falta).toBeLessThan(base.falta);
  });
  it('con más madera la casa no se achica, y con poca lo dice', () => { const x = (n: number) => busca('R', { ...MONTON, mad: MONTON.mad.map(m => ({ ...m, n: m.n * n })) })!; expect(x(4).piso).toBeGreaterThanOrEqual(x(1).piso); expect(madera(x(4))).toBeGreaterThanOrEqual(ALCANZA); expect(madera(busca('R', E({ mad: [{ s: '2x4', l: 2.4, n: 3 }] }))!)).toBeLessThan(.1) });
  it('troncos solo si hay', () => { expect(casas(MONTON)).not.toContain('K'); expect(casas(E({ mad: [{ s: 'TR', l: 6, n: 20 }] }))).toContain('K') });
});
