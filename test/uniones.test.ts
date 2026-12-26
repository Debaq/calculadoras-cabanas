import { describe, expect, it } from 'vitest';
import { CASAS9, K, arma } from '../src/elige/casas';
import * as E from '../src/escala/modelo';
import { base, deCasa } from '../src/obra/datos';
import { Datos as Obra, tareas } from '../src/obra/calculo';
import { Datos, deEtapa, lleva, uniones } from '../src/uniones/fichas';
import { dibujo, numeros } from '../src/uniones/dibujos';
const ESC: Obra = { k: 'E', n: 'x', tipo: 'Escalera o terraza', piso: 0, muro: 0, techo: 0, vanos: 0, banos: 0, dorm: 0, apoyos: 4, losa: 0, kg: 100, kgF: 100, ter: 10, pel: 5, bar: 6 };
const todas = [...(Object.keys(CASAS9) as K[]).flatMap(k => CASAS9[k].mods.map(m => { const a = arma(k, m.s); return { n: `${k} ${m.id}`, D: { mat: a.mat, pz: a.M.piezas ?? [], clavosT: a.M.clavosT } as Datos, ids: tareas(deCasa(k, a.K, base(k, a.S))).map(t => t.id) } })), ...E.MODELOS.map(m => { const s = E.completa(m.s), M = E.modelo(s); return { n: `E ${m.id}`, D: { mat: E.materiales(s, M), pz: M.piezas } as Datos, ids: tareas(ESC).map(t => t.id) } })];
for (const [n, k, x] of [['tirantes', 'R', { techo: 'dos', pend: 30, cielo: 'plano', La: 0 }], ['tubos', 'D', { sec: 'T38.1-1.5' }], ['acero', 'R', { secM: 'A4' }]] as [string, K, object][]) { const a = arma(k, { ...CASAS9[k].mods[0].s, ...x }, false); todas.push({ n, D: { mat: a.mat, pz: a.M.piezas, clavosT: a.M.clavosT }, ids: tareas(deCasa(k, a.K, base(k, a.S))).map(t => t.id) }) }
const por = (n: string) => uniones(todas.find(x => x.n.startsWith(n))!.D).map(u => u.id);
describe('uniones', () => {
  it('toda casa trae uniones y cada una cae en una sola etapa de su obra', () => { for (const { n, D, ids } of todas) { const U = uniones(D); expect(U.length, n).toBeGreaterThan(1); expect(new Set(U.map(u => u.id)).size, n).toBe(U.length); for (const u of U) expect(ids.filter(i => deEtapa(U, i, ids).includes(u)).length, `${n} ${u.id}`).toBe(1) } });
  it('cada ficha está completa y su dibujo señala lo que dice la leyenda', () => { const v = new Set<string>(); for (const { D } of todas) for (const u of uniones(D)) { v.add(u.id); expect(u.f.length, u.id).toBeGreaterThan(0); expect(u.p.length, u.id).toBeGreaterThan(1); expect(u.mal.length, u.id).toBeGreaterThan(10); const s = dibujo(u.id, 340); expect(s, u.id).not.toMatch(/NaN|Infinity|undefined/); expect(numeros(s).sort(), u.id).toEqual(u.ley.map((_, i) => i + 1)); const l = lleva(u, D); expect(l.m.length + l.p.length, u.id).toBeGreaterThan(0) } expect(v.size).toBe(40) });
  it('las propias de cada casa', () => { expect(por('Y')).toEqual(expect.arrayContaining(['rej', 'cor', 'cbl', 'flj'])); expect(por('K')).toEqual(expect.arrayContaining(['tro', 'tre'])); expect(por('A')).toEqual(expect.arrayContaining(['par', 'pcu', 'tip'])); expect(por('C')).toEqual(expect.arrayContaining(['esc', 'mar', 'acr'])); expect(por('C')).not.toContain('pie'); expect(por('T')).toContain('rem'); expect(por('B')).toContain('arb'); expect(por('tirantes')).toContain('tir'); expect(por('tubos')).toContain('nod'); expect(por('tubos')).not.toContain('hub'); expect(por('E')).toEqual(expect.arrayContaining(['lar', 'bar'])); expect(por('Y')).not.toContain('pie') });
  it('los clavos del tablero son los del cálculo', () => { const a = arma('R', { ...CASAS9.R.mods[0].s, clav: '100' }), u = uniones({ mat: a.mat, pz: a.M.piezas }).find(x => x.id == 'tab')!; expect(u.f[0][0]).toMatch(/cada 10 cm/) });
});
